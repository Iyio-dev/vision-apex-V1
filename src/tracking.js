import {
  occurrences,
  validDate,
  validSchedule,
  emptySchedule,
  emptyItem,
  today,
} from "./schedule.js";

export const first = "2027-01-01",
  last = "2027-12-31";
export const shift = (date, n) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const clamp = (date) =>
  date < first ? first : date > last ? last : date;
const later = (a, b) => (a > b ? a : b);
const earlier = (a, b) => (a < b ? a : b);
const index = (date) => (Date.parse(date) - Date.parse(first)) / 86400000;
export function bounds(date) {
  const monday = shift(date, -((new Date(date).getUTCDay() + 6) % 7));
  return [clamp(monday), clamp(shift(monday, 6))];
}
const flexible = (x) => x.period === "Weekly" && !x.days.length;
const snapshot = (x) =>
  Object.fromEntries(Object.keys(emptyItem()).map((k) => [k, x[k]]));

// Versions have inclusive date ranges. A marked day stays with its original wording.
export function revise(previous, next, now = today(next.schedule?.zone)) {
  if (!next.schedule || (!previous.tracking && !next.tracking)) return next;
  const tracking = { ...(previous.tracking || next.tracking) };
  if (
    next.tracking !== previous.tracking &&
    next.schedule === previous.schedule
  )
    return next;
  for (const id of new Set([
    ...Object.keys(tracking),
    ...Object.keys(next.schedule.items),
  ])) {
    const item = next.schedule.items[id];
    const versions = [...(tracking[id] || [])];
    const active = versions.at(-1);
    if (active?.end === last) {
      if (
        item?.approved &&
        JSON.stringify(snapshot(item)) === JSON.stringify(active.item)
      )
        continue;
      const end = earlier(
        last,
        later(shift(now, -1), shift(first, active.marks.length - 1)),
      );
      versions.pop();
      if (active.start <= end) versions.push({ ...active, end });
    }
    if (item?.approved) {
      const start = later(
        later(now, item.start || first),
        versions.length ? shift(versions.at(-1).end, 1) : first,
      );
      if (start <= last)
        versions.push({ start, end: last, item: snapshot(item), marks: "" });
    }
    if (versions.length) tracking[id] = versions;
    else delete tracking[id];
  }
  return { ...next, tracking };
}
export function begin(draft, now) {
  const tracking = {};
  for (const [id, item] of Object.entries(draft.schedule.items)) {
    if (item.approved)
      tracking[id] = [
        {
          start: item.start || clamp(now),
          end: last,
          item: snapshot(item),
          marks: "",
        },
      ];
  }
  return { ...draft, tracking };
}

function weekCount(versions, start, end) {
  return versions.reduce(
    (n, v) =>
      n +
      (flexible(v.item)
        ? v.marks.slice(index(start), index(end) + 1).replaceAll(".", "").length
        : 0),
    0,
  );
}
export function rowsFor(tracking, view, date, now) {
  const rows = [];
  const [mon, sun] = bounds(date);
  for (const [id, versions] of Object.entries(tracking)) {
    for (const [version, v] of versions.entries()) {
      const x = v.item;
      if (view !== "Daily" && view !== x.period) continue;
      const emit = (day, deadline, extra = {}) => {
        const mark = v.marks[index(day)];
        const status =
          mark === "D"
            ? "Done"
            : mark === "S"
              ? "Skipped"
              : deadline < now
                ? "Missed"
                : day > now
                  ? "Upcoming"
                  : "Due";
        rows.push({ id, version, item: x, day, deadline, status, ...extra });
      };
      if (flexible(x)) {
        if (view !== "Weekly" || v.end < mon || v.start > sun) continue;
        const start = later(v.start, mon),
          end = earlier(v.end, sun);
        const prior = weekCount(versions.slice(0, version), mon, sun);
        const target = Math.min(
          +x.quota - prior,
          index(end) - index(start) + 1,
        );
        const taken = weekCount([v], start, end);
        for (let day = start; day <= end; day = shift(day, 1)) {
          if (["D", "S"].includes(v.marks[index(day)])) emit(day, day);
        }
        // A replaced flexible schedule has no outstanding obligations in the transition week.
        if (
          taken < target &&
          (end === sun ||
            !versions
              .slice(version + 1)
              .some((next) => next.start <= sun && flexible(next.item)))
        ) {
          const day = earlier(end, later(start, date));
          const locked = ["D", "S"].includes(v.marks[index(day)]);
          emit(day, end, { remaining: target - taken, locked });
        }
        continue;
      }
      for (const d of occurrences(x, v.start)) {
        if (d.date > v.end) break;
        if (
          view === "Daily"
            ? d.date === date
            : view === "Weekly"
              ? d.date >= mon && d.date <= sun
              : view === "Monthly"
                ? d.date.slice(0, 7) === date.slice(0, 7)
                : true
        )
          emit(d.date, d.date);
      }
    }
  }
  return rows.sort((a, b) => a.day.localeCompare(b.day));
}

export function record(tracking, row, mark, now) {
  const { id, version, day } = row;
  const v = tracking[id]?.[version];
  if (
    !v ||
    !validDate(day) ||
    day > now ||
    day < v.start ||
    day > v.end ||
    !["D", "S", "."].includes(mark)
  )
    return tracking;
  const at = index(day),
    old = v.marks[at] || ".";
  if (mark === old || (mark !== "." && old !== ".")) return tracking;
  if (flexible(v.item)) {
    if (
      mark !== "." &&
      weekCount(tracking[id], ...bounds(day)) >= +v.item.quota
    )
      return tracking;
  } else if (!occurrences(v.item, v.start).some((d) => d.date === day))
    return tracking;
  const marks = (
    v.marks.padEnd(at, ".").slice(0, at) +
    mark +
    v.marks.slice(at + 1)
  ).replace(/\.+$/, "");
  return {
    ...tracking,
    [id]: tracking[id].map((entry, i) =>
      i === version ? { ...entry, marks } : entry,
    ),
  };
}

export function validateTracking(data, fields) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("Invalid history");
  for (const [id, versions] of Object.entries(data)) {
    if (
      !/^[1-8]-[1-8]$/.test(id) ||
      !Array.isArray(versions) ||
      !versions.length ||
      versions.length > 365
    )
      throw Error("Invalid slot");
    let end = "";
    for (const v of versions) {
      fields(v, ["item", "start", "end", "marks"]);
      fields(v.item, Object.keys(emptyItem()));
      if (
        !v.item.approved ||
        !validSchedule({ ...emptySchedule(), items: { [id]: v.item } }) ||
        typeof v.start !== "string" ||
        typeof v.end !== "string" ||
        !validDate(v.start) ||
        !validDate(v.end) ||
        v.start <= end ||
        v.end < v.start ||
        typeof v.marks !== "string" ||
        !/^[.DS]{0,365}$/.test(v.marks)
      )
        throw Error("Invalid history");
      end = v.end;
      const allowed = new Set(occurrences(v.item, v.start).map((d) => d.date));
      for (const match of v.marks.matchAll(/[DS]/g)) {
        const date = shift(first, match.index);
        if (
          date < v.start ||
          date > v.end ||
          (flexible(v.item)
            ? weekCount([v], ...bounds(date)) > +v.item.quota
            : !allowed.has(date))
        )
          throw Error("Invalid occurrence");
      }
    }
  }
}
