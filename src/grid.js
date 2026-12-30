import { slots } from "./schedule.js";
import { problem } from "./pillars.js";

function surround(center, neighbors) {
  return [...neighbors.slice(0, 4), center, ...neighbors.slice(4)];
}

// Both copies of each pillar point to the same record, even after reordering.
export function blocks(draft) {
  const pillars = draft.pillars.items.map((p) => ({
    type: "pillar",
    id: p.id,
    text: p.title,
    pillar: p,
  }));
  const core = surround(
    { type: "vision", id: "vision", text: draft.answers[0] },
    pillars,
  );
  return surround(
    core,
    pillars.map((label) =>
      surround(
        label,
        slots(label.id).map((id) => {
          const item = draft.schedule?.items[id];
          return {
            type: "action",
            id,
            text: item?.text || "",
            item,
            pillar: label.pillar,
          };
        }),
      ),
    ),
  );
}
export function rename(draft, cell, value) {
  const text = value.trim();
  if (!text) return { error: "Enter a name before confirming." };
  if (cell.type === "vision")
    return { next: { ...draft, answers: [text, ...draft.answers.slice(1)] } };
  const updated = { ...cell.pillar, title: text };
  const error = problem(draft.pillars.items, updated);
  if (error) return { error };
  return {
    next: {
      ...draft,
      pillars: {
        ...draft.pillars,
        items: draft.pillars.items.map((p) => (p.id === cell.id ? updated : p)),
      },
    },
  };
}

export const themes = ["Iris", "Grove", "Midnight"];
