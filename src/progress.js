import { occurrences, validDate, workload } from "./schedule.js";
import { first, last, shift, bounds, rowsFor, revise } from "./tracking.js";

export function periodRange(view, date) {
  if (view === "Daily") return [date, date];
  if (view === "Weekly") return bounds(date);
  if (view === "Yearly") return [first, last];
  const start = date.slice(0, 7) + "-01";
  return [
    start,
    new Date(Date.UTC(2027, Number(date.slice(5, 7)), 0))
      .toISOString()
      .slice(0, 10),
  ];
}
export function validReviews(notes) {
  return (
    notes &&
    typeof notes === "object" &&
    !Array.isArray(notes) &&
    Object.entries(notes).every(([key, value]) => {
      const [period, date, ...extra] = key.split("/");
      return (
        !extra.length &&
        ["Weekly", "Monthly", "Yearly"].includes(period) &&
        validDate(date) &&
        periodRange(period, date)[0] === date &&
        typeof value === "string" &&
        value.trim() &&
        value.length <= 300
      );
    })
  );
}
function counts() {
  return { due: 0, done: 0, skipped: 0, missed: 0 };
}
function totals() {
  return { actions: counts(), outcomes: counts() };
}
export function report(tracking, view, date, now) {
  const [start, end] = periodRange(view, date);
  const overall = totals(),
    pillars = {},
    flex = {};
  function add(id, x, day, status, n = 1) {
    if (day < start || day > end || day > now) return;
    const group = x.kind === "Outcome" ? "outcomes" : "actions";
    const pillar = (pillars[id[0]] ??= totals());
    for (const stats of [overall[group], pillar[group]]) {
      stats.due += n;
      if (status === "Done") stats.done += n;
      if (status === "Skipped") stats.skipped += n;
      if (status === "Missed") stats.missed += n;
    }
  }
  for (const [id, versions] of Object.entries(tracking)) {
    for (const v of versions) {
      const x = v.item;
      if (x.period === "Weekly" && !x.days.length) {
        flex[id] = versions;
        continue;
      }
      for (const { date: day } of occurrences(x, v.start)) {
        if (day > v.end || day > end || day > now) break;
        if (day < start) continue;
        const mark = v.marks[(Date.parse(day) - Date.parse(first)) / 86400000];
        add(
          id,
          x,
          day,
          mark === "D"
            ? "Done"
            : mark === "S"
              ? "Skipped"
              : day < now
                ? "Missed"
                : "Due",
        );
      }
    }
  }
  // Quota completions belong to their actual dates. Unfilled slots expire on the closing day.
  if (Object.keys(flex).length) {
    for (
      let cursor = start;
      cursor <= end && cursor <= now;
      cursor = shift(bounds(cursor)[1], 1)
    ) {
      for (const row of rowsFor(flex, "Weekly", cursor, now)) {
        if (row.item.period !== "Weekly" || row.item.days.length) continue;
        if (row.remaining && row.status !== "Missed") continue;
        add(
          row.id,
          row.item,
          row.remaining ? row.deadline : row.day,
          row.status,
          row.remaining,
        );
      }
    }
  }
  return { overall, pillars, start, end };
}
export function effectiveDate(draft, id, now) {
  if (now < first) return first;
  const tomorrow = shift(now, 1);
  // Do not schedule a second monthly obligation in an already counted month.
  if (draft.schedule.items[id].period === "Monthly" && now <= last) {
    const [from, end] = periodRange("Monthly", now);
    for (const v of draft.tracking[id] || []) {
      if (
        v.item.period === "Monthly" &&
        occurrences(v.item, v.start).some(
          (d) => d.date >= from && d.date <= now && d.date <= v.end,
        )
      )
        return shift(end, 1);
    }
  }
  return tomorrow;
}
export function previewChange(draft, id, item, now) {
  const start = effectiveDate(draft, id, now);
  if (start > last) throw Error("No future dates remain in 2027.");
  const items = {
    ...draft.schedule.items,
    [id]: { ...item, start, approved: true },
  };
  const estimate = workload(items, start);
  const next = revise(
    draft,
    { ...draft, schedule: { ...draft.schedule, items, finished: false } },
    start,
  );
  return { next, start, estimate };
}
