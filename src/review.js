import { normalize, emptySchedule, emptyItem, slots } from "./schedule.js";
import { problem } from "./pillars.js";

export function reviewData(draft) {
  return {
    vision: draft.answers[0],
    pillars: draft.pillars.items.map(({ id, title, detail }) => ({
      id,
      title,
      notes: detail,
    })),
    commitments: Object.entries(draft.schedule?.items ?? {})
      .filter(([, x]) => x.text.trim())
      .map(([slot, x]) => ({ slot, title: x.text })),
  };
}

export function reviewFields(data) {
  const fields = new Map([
    ["vision", { label: "2027 vision", value: data.vision, max: 400 }],
  ]);
  for (const p of data.pillars) {
    fields.set("p" + p.id, { label: "Pillar", value: p.title, max: 80 });
    if (p.notes.trim())
      fields.set("n" + p.id, {
        label: p.title + " notes",
        value: p.notes,
        max: 400,
      });
    for (const c of data.commitments.filter((c) =>
      c.slot.startsWith(p.id + "-"),
    ))
      fields.set(c.slot, {
        label: p.title + " commitment",
        value: c.title,
        max: 120,
      });
  }
  return fields;
}

export function clarify(value) {
  const s = normalize(value);
  return s &&
    (/^(?:asdf\w*|qwerty\w*|test123|(.)\1{4,})$/u.test(s) ||
      !/[\p{L}\p{N}]/u.test(s))
    ? "Is this a placeholder? Try a few words that describe what you mean."
    : "";
}

const action =
  /^(buy|save for|purchase|complete|finish|read|run|attend|pay off|build)\s+\S/i;
export function localFlags(data) {
  const flags = [];
  const names = new Map();
  for (const [target, { value }] of reviewFields(data)) {
    let reason = clarify(value),
      suggestion = "";
    const s = normalize(value);
    if (
      !reason &&
      /^(?:success|be successful|become successful|do better|be better|improve|growth)$/.test(
        s,
      )
    )
      reason =
        "This could mean several things. Which part of life would change, and how?";
    if (target.startsWith("p")) {
      const key = s
        .replace(/\bfinancial\b/g, "finance")
        .replace(/\s+(growth|goals?|development)$/, "");
      if (!reason && names.has(key))
        reason =
          "This may overlap with “" +
          names.get(key) +
          "”. Give each a distinct focus if you want to keep both.";
      names.set(key, value);
      if (action.test(s)) {
        reason =
          "This sounds like an action. Name the wider area and optionally keep this action as a draft commitment.";
        if (/^(buy|purchase|save for|pay off) /.test(s)) suggestion = "Finance";
      }
    }
    if (reason) flags.push({ target, reason, suggestion });
  }
  return flags;
}

export function parseReview(body, fields) {
  if (
    body?.version !== 1 ||
    !Array.isArray(body.flags) ||
    body.flags.length > 6
  )
    throw Error();
  const seen = new Set();
  return body.flags.map(({ target, reason, suggestion }) => {
    if (
      !fields.has(target) ||
      seen.has(target) ||
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.length > 200 ||
      typeof suggestion !== "string" ||
      !suggestion.trim() ||
      suggestion.length > fields.get(target).max
    )
      throw Error();
    seen.add(target);
    return { target, reason, suggestion };
  });
}

// Corrections are never run directly on model output. The editor supplies the
// reviewed text and an optional destination chosen by the person.
export function correct(draft, target, raw, destination) {
  const field = reviewFields(reviewData(draft)).get(target);
  if (!field || !raw.trim() || raw.length > field.max)
    return { error: "Enter a valid answer within the character limit." };
  const value = target.startsWith("n") ? raw : raw.trim();
  const id = Number(target.slice(1));
  if (value === field.value && (!destination || !target.includes("-")))
    return { error: "Change the wording or keep the original." };
  const pillars = draft.pillars.items;
  const schedule = draft.schedule ?? emptySchedule();
  const items = { ...schedule.items };
  const next = { ...draft };
  if (target === "vision") {
    next.answers = [value, ...draft.answers.slice(1)];
  } else if (target.startsWith("p") || target.startsWith("n")) {
    const updated = {
      ...pillars.find((p) => p.id === id),
      [target.startsWith("p") ? "title" : "detail"]: value,
    };
    const error = problem(pillars, updated);
    if (error) return { error };
    next.pillars = {
      ...draft.pillars,
      items: pillars.map((p) => (p.id === id ? updated : p)),
    };
  }
  const moving = Boolean(destination);
  const commitment = target.includes("-");
  if (moving || commitment) {
    if (
      moving &&
      (!pillars.some((p) => p.id === destination) ||
        (!commitment && !target.startsWith("p")))
    )
      return { error: "Choose a valid pillar." };
    const slot = moving ? slots(destination).find((k) => !items[k]) : target;
    if (!slot)
      return {
        error:
          "All eight slots are occupied. Choose another pillar or free a slot first.",
      };
    const text = commitment ? value : field.value;
    if (
      Object.entries(items).some(
        ([k, x]) => k !== target && normalize(x.text) === normalize(text),
      )
    )
      return {
        error: "This commitment already exists. Choose a distinct action.",
      };
    const original = commitment ? items[target] : emptyItem();
    if (commitment) delete items[target];
    items[slot] = { ...original, text, approved: false };
    next.schedule = { ...schedule, items, finished: false };
  }
  return { next };
}
