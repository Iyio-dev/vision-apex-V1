import { validReviews } from "./progress.js";
import { validateTracking } from "./tracking.js";
import { newPlan, validPlan } from "./pillars.js";
import { validSchedule, emptySchedule, emptyItem } from "./schedule.js";
import { themes } from "./grid.js";

export const limit = 256 * 1024;
function fields(value, allowed) {
  if (
    !value ||
    Array.isArray(value) ||
    typeof value !== "object" ||
    Object.keys(value).some((k) => !allowed.includes(k))
  )
    throw Error("Invalid plan");
}
export function validate(d) {
  fields(d, [
    "answers",
    "confirmed",
    "step",
    "pillars",
    "schedule",
    "theme",
    "tracking",
    "reviews",
  ]);
  if (
    !Array.isArray(d.answers) ||
    d.answers.length !== 4 ||
    !d.answers.every((a) => typeof a === "string" && a.length <= 400) ||
    !Number.isInteger(d.step) ||
    d.step < 0 ||
    d.step > 4 ||
    typeof d.confirmed !== "boolean" ||
    (d.step > 0 && !d.answers[0].trim()) ||
    (d.confirmed && d.step !== 4) ||
    (d.theme !== undefined && !themes.includes(d.theme))
  )
    throw Error("Invalid vision");
  if (d.pillars === undefined) d.pillars = newPlan();
  fields(d.pillars, Object.keys(newPlan()));
  if (!validPlan(d.pillars)) throw Error("Invalid pillars");
  for (const p of d.pillars.items)
    fields(p, ["id", "title", "detail", "approved"]);
  if (d.schedule !== undefined) {
    fields(d.schedule, Object.keys(emptySchedule()));
    if (!validSchedule(d.schedule)) throw Error("Invalid schedule");
    for (const item of Object.values(d.schedule.items))
      fields(item, [...Object.keys(emptyItem()), "start"]);
  }
  if (d.tracking !== undefined) {
    if (!d.schedule) throw Error("Missing schedule");
    validateTracking(d.tracking, fields);
  }
  if (d.reviews !== undefined && (!d.tracking || !validReviews(d.reviews)))
    throw Error("Invalid reviews");
  return d;
}
export function backup(draft) {
  return { format: "vision64", version: 1, year: 2027, draft: validate(draft) };
}
export function unpack(value) {
  fields(value, ["format", "version", "year", "draft"]);
  if (
    value.format !== "vision64" ||
    value.version !== 1 ||
    value.year !== 2027 ||
    new TextEncoder().encode(JSON.stringify(value)).length > limit
  )
    throw Error("Invalid backup");
  return validate(value.draft);
}
export function download(draft) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup(draft))], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Vision64-2027.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
