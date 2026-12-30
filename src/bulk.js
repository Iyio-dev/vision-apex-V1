import { issue, slots, workload, validSchedule } from "./schedule.js";

// A scope includes empty slots, so a partial plan cannot look fully approved.
export function approval(plan, ids, start) {
  const items = { ...plan.items };
  const problems = {};
  const keys = ids.flatMap(slots);
  let count = 0;
  for (const key of keys) {
    const x = items[key];
    if (!x) {
      problems[key] = "Add a commitment.";
      continue;
    }
    if (x.approved) continue;
    const error = issue(plan.items, key, x, start);
    if (error) {
      problems[key] = error;
      continue;
    }
    items[key] = { ...x, text: x.text.trim(), start, approved: true };
    count++;
  }
  const estimate = workload(items, start);
  const budget = Number(plan.budget);
  const over =
    budget > 0 && budget <= 10080 ? Math.max(0, estimate.peak - budget) : 0;
  const next =
    count && !Object.keys(problems).length && !over && !estimate.impossible
      ? items
      : null;
  return { count, problems, estimate, over, next };
}

// Only explicitly accepted preview rows may change. Validate the snapshot
// again before persisting, including conflicts with retained commitments.
export function applyReplacements(plan, originals, preview, accepted, start) {
  if (!accepted.length || new Set(accepted).size !== accepted.length)
    throw Error("Select a replacement.");
  const items = { ...plan.items };
  for (const key of accepted) {
    if (
      !preview[key] ||
      !originals[key] ||
      originals[key] !== items[key] ||
      preview[key].approved ||
      preview[key].source !== "AI"
    )
      throw Error("The plan changed. Generate a new preview.");
    items[key] = preview[key];
  }
  for (const key of accepted) {
    const error = issue(items, key, items[key], start);
    if (error) throw Error(error);
  }
  if (!validSchedule({ ...plan, items, finished: false }))
    throw Error("Check the replacement schedule.");
  return items;
}
