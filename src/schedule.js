export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const periods = ["Daily", "Weekly", "Monthly", "Yearly"];
export const kinds = ["Routine", "Task", "Outcome"];
export const normalize = (s) =>
  s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
export const zones = [
  ...new Set([
    "UTC",
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    ...(Intl.supportedValuesOf?.("timeZone") || []),
  ]),
];
export function today(zone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts();
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k).value)
    .join("-");
}
export const emptySchedule = () => ({
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  budget: "",
  items: {},
  pillar: null,
  slot: null,
  finished: false,
});
export const emptyItem = () => ({
  text: "",
  criterion: "",
  cue: "",
  kind: "Routine",
  period: "Daily",
  days: [],
  quota: "",
  monthDay: "",
  due: "",
  minutes: "",
  approved: false,
  source: "manual",
});
export function slots(id) {
  return Array.from({ length: 8 }, (_, i) => id + "-" + (i + 1));
}
export function validDate(s) {
  return (
    /^2027-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
const integer = (s, max) =>
  /^\d+$/.test(s) && Number(s) > 0 && Number(s) <= max;
export function issue(items, key, x, start = "2027-01-01") {
  if (!normalize(x.text) || !x.criterion.trim())
    return "Describe the commitment and what counts as done.";
  if (
    Object.entries(items).some(
      ([k, v]) => k !== key && normalize(v.text) === normalize(x.text),
    )
  )
    return "This commitment already exists. Choose a distinct action.";
  if (x.minutes && !integer(x.minutes, 1440))
    return "Use 1 to 1,440 minutes or leave the estimate blank.";
  if (x.period === "Weekly" && !x.days.length && !integer(x.quota, 7))
    return "Choose weekdays or a weekly target from 1 to 7.";
  if (x.period === "Monthly" && !integer(x.monthDay, 31))
    return "Enter a monthly day from 1 to 31.";
  if (x.period === "Yearly" && (!validDate(x.due) || x.due < start))
    return "Choose a remaining date in 2027.";
  if (!occurrences(x, start).length)
    return "No remaining dates match this schedule in 2027.";
  return "";
}
const calendar = Array.from({ length: 365 }, (_, i) => {
  const d = new Date(Date.UTC(2027, 0, i + 1));
  const day = (d.getUTCDay() + 6) % 7;
  return {
    date: d.toISOString().slice(0, 10),
    day,
    week: Math.floor((i + 4) / 7),
    number: d.getUTCDate(),
    last: new Date(+d + 86400000).getUTCDate() === 1,
  };
});
export function occurrences(x, start) {
  const used = {};
  return calendar.filter((d) => {
    if (d.date < start) return false;
    switch (x.period) {
      case "Daily":
        return true;
      case "Weekly":
        if (x.days.length) return x.days.includes(d.day);
        // Flexible quotas reserve minutes in the week, never assign a specific day.
        used[d.week] = (used[d.week] || 0) + 1;
        return used[d.week] <= Number(x.quota);
      case "Monthly":
        return d.number === +x.monthDay || (d.last && d.number < +x.monthDay);
      case "Yearly":
        return d.date === x.due;
    }
  });
}
export function workload(items, start) {
  const daily = {};
  const weeks = Array.from({ length: 53 }, () => ({ minutes: 0, entries: [] }));
  let unknown = 0,
    count = 0;
  for (const x of Object.values(items)) {
    if (!x.approved) continue;
    count++;
    if (!x.minutes) unknown++;
    const totals = {};
    for (const d of occurrences(x, x.start > start ? x.start : start)) {
      if (x.period !== "Weekly" || x.days.length)
        daily[d.date] = (daily[d.date] || 0) + Number(x.minutes);
      totals[d.week] = (totals[d.week] || 0) + 1;
    }
    for (const [i, n] of Object.entries(totals)) {
      weeks[i].minutes += n * Number(x.minutes);
      weeks[i].entries.push({ x, n });
    }
  }
  return {
    weeks,
    count,
    unknown,
    impossible: Object.keys(daily).find((date) => daily[date] > 1440),
    peak: Math.max(...weeks.map((w) => w.minutes)),
  };
}
export function weekLabel(i) {
  const days = calendar.filter((d) => d.week === i);
  return days[0].date.slice(5) + " – " + days.at(-1).date.slice(5);
}
export function timing(x) {
  if (x.period === "Weekly")
    return x.days.length
      ? x.days.map((i) => weekdays[i]).join(", ")
      : x.quota + " times per week";
  if (x.period === "Monthly") return "Monthly on day " + x.monthDay;
  if (x.period === "Yearly") return "Due " + x.due;
  return "Daily";
}
export function validSchedule(s) {
  if (
    !s ||
    !s.items ||
    typeof s.items !== "object" ||
    Array.isArray(s.items) ||
    typeof s.finished !== "boolean" ||
    typeof s.budget !== "string" ||
    s.budget.length > 12 ||
    typeof s.zone !== "string"
  )
    return false;
  try {
    today(s.zone);
  } catch {
    return false;
  }
  if (
    s.pillar !== null &&
    (!Number.isInteger(s.pillar) || s.pillar < 1 || s.pillar > 8)
  )
    return false;
  if (s.slot !== null && (!s.pillar || !slots(s.pillar).includes(s.slot)))
    return false;
  const approved = {};
  for (const [k, x] of Object.entries(s.items)) {
    if (
      !/^[1-8]-[1-8]$/.test(k) ||
      !x ||
      typeof x.approved !== "boolean" ||
      !["manual", "AI"].includes(x.source) ||
      !periods.includes(x.period) ||
      !kinds.includes(x.kind) ||
      !Array.isArray(x.days) ||
      x.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6) ||
      new Set(x.days).size !== x.days.length
    )
      return false;
    for (const [field, max] of Object.entries({
      text: 120,
      criterion: 160,
      cue: 100,
      minutes: 12,
      quota: 12,
      monthDay: 12,
      due: 16,
    }))
      if (typeof x[field] !== "string" || x[field].length > max) return false;
    if (
      x.start !== undefined &&
      (typeof x.start !== "string" || !validDate(x.start))
    )
      return false;
    if (x.approved) {
      if (issue(approved, k, x)) return false;
      approved[k] = x;
    }
  }
  return !s.finished || Object.keys(approved).length === 64;
}
export function reconcile(previous, next) {
  if (!previous.schedule) return next;
  const schedule = next.schedule ?? previous.schedule;
  const s = { ...schedule, items: { ...schedule.items } };
  for (const p of next.pillars.items) {
    const old = previous.pillars.items.find((q) => q.id === p.id);
    if (
      old.title === p.title &&
      old.detail === p.detail &&
      previous.answers[0] === next.answers[0]
    )
      continue;
    s.finished = false;
    for (const k of slots(p.id))
      if (s.items[k]) s.items[k] = { ...s.items[k], approved: false };
  }
  return { ...next, schedule: s };
}
