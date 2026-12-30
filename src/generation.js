import {
  emptyItem,
  slots,
  issue,
  normalize,
  periods,
  kinds,
  workload,
} from "./schedule.js";

export const vacancies = (items, id) => slots(id).filter((key) => !items[key]);
const titles = (items) =>
  Object.values(items)
    .map((x) => x.text.trim())
    .filter(Boolean);
const validText = (x, max) =>
  typeof x === "string" && x.trim() && x.length <= max;

// Both sides use the same parser. Only the app assigns IDs and approval state.
export function parseBatch(values, count, existing, start) {
  if (
    !Array.isArray(values) ||
    values.length !== count ||
    count < 1 ||
    count > 8
  )
    throw Error("Incomplete batch");
  const names = new Set(existing.map(normalize));
  return values.map((v) => {
    if (
      !v ||
      Object.keys(v).some(
        (k) =>
          ![
            "text",
            "criterion",
            "cue",
            "kind",
            "period",
            "minutes",
            "when",
          ].includes(k),
      ) ||
      !validText(v.text, 120) ||
      !validText(v.criterion, 160) ||
      (v.cue !== undefined &&
        (typeof v.cue !== "string" || v.cue.length > 100)) ||
      !periods.includes(v.period) ||
      !kinds.includes(v.kind) ||
      !Number.isInteger(v.minutes) ||
      (typeof v.when !== "string" && !Number.isInteger(v.when)) ||
      names.has(normalize(v.text))
    )
      throw Error("Invalid draft");
    names.add(normalize(v.text));
    const item = {
      ...emptyItem(),
      source: "AI",
      text: v.text.trim(),
      criterion: v.criterion.trim(),
      cue: v.cue?.trim() || "",
      kind: v.kind,
      period: v.period,
      minutes: String(v.minutes),
    };
    const when = String(v.when);
    if (when.length > 10) throw Error("Invalid timing");
    if (v.period === "Weekly") item.quota = when;
    if (v.period === "Monthly") item.monthDay = when;
    if (v.period === "Yearly") item.due = when;
    if (v.period === "Daily" && when !== "") throw Error("Unexpected timing");
    if (issue({}, "", item, start)) throw Error("Invalid timing");
    return item;
  });
}

export function gridEstimate(items, start) {
  const included = {};
  for (const [key, x] of Object.entries(items)) {
    if (x.approved || (x.source === "AI" && !issue({}, key, x, start)))
      included[key] = { ...x, approved: true };
  }
  return workload(included, start);
}

export async function requestBatch(input, signal) {
  const res = await fetch("/api/v1/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.any([signal, AbortSignal.timeout(48000)]),
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}

export async function generateGrid({
  draft,
  plan,
  start,
  signal,
  progress,
  send = requestBatch,
  replaceKeys,
}) {
  const targets = (id) =>
    replaceKeys
      ? slots(id).filter((k) => replaceKeys.includes(k) && plan.items[k])
      : vacancies(plan.items, id);
  const queue = draft.pillars.items.filter((p) => targets(p.id).length);
  const retained = replaceKeys
    ? Object.fromEntries(
        Object.entries(plan.items).filter(([k]) => !replaceKeys.includes(k)),
      )
    : plan.items;
  let items = plan.items;
  const budget = Number(plan.budget);
  const available =
    Number.isInteger(budget) && budget > 0 && budget <= 10080
      ? Math.max(0, budget - gridEstimate(retained, start).peak)
      : null;
  const share =
    available === null || !queue.length
      ? null
      : Math.floor(available / queue.length);
  async function worker() {
    while (queue.length && !signal.aborted) {
      const pillar = queue.shift();
      const open = targets(pillar.id);
      const excluded = replaceKeys
        ? Object.fromEntries(
            Object.entries(items).filter(([k]) => !open.includes(k)),
          )
        : items;
      progress(pillar.id, "working");
      let updated;
      try {
        const batch = await send(
          {
            consent: true,
            vision: draft.answers[0],
            pillarId: pillar.id,
            pillar: pillar.title,
            notes: pillar.detail,
            slots: open,
            existing: titles(excluded),
            ...(replaceKeys
              ? {
                  replacing: open
                    .map((k) => items[k].text.trim())
                    .filter(Boolean),
                }
              : {}),
            start,
            weeklyMinutes: share,
          },
          signal,
        );
        if (signal.aborted) return;
        if (
          batch.version !== 1 ||
          batch.pillarId !== pillar.id ||
          !Array.isArray(batch.slots) ||
          batch.slots.length !== open.length ||
          open.some(
            (k, i) => batch.slots[i] !== k || items[k] !== plan.items[k],
          )
        )
          throw Error("Stale batch");
        // Check again against any other pillar that finished during this request.
        const drafts = parseBatch(
          batch.items,
          open.length,
          replaceKeys
            ? [...titles(items), ...titles(plan.items)]
            : titles(items),
          start,
        );
        updated = { ...items };
        open.forEach((k, i) => {
          updated[k] = drafts[i];
        });
      } catch (error) {
        if (signal.aborted) return;
        progress(pillar.id, error.message === "429" ? "limited" : "failed");
        continue;
      }
      items = updated;
      progress(pillar.id, "ready", items);
    }
  }
  await Promise.all([worker(), worker()]);
}
