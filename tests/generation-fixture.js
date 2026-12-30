import { example } from "./grid-fixture.js";
import { emptySchedule } from "../src/schedule.js";
export const start = "2027-01-01";
export function fixture() {
  const draft = example();
  draft.schedule = { ...emptySchedule(), budget: "640" };
  draft.answers[1] = "private reflection";
  draft.pillars.items[0].detail = "Learn in short sessions";
  return draft;
}
export function reply({ pillarId, slots }) {
  const original = example().schedule.items;
  return {
    version: 1,
    pillarId,
    slots,
    items: slots.map((slot, i) => ({
      text: original[slot].text,
      criterion: "Complete once",
      kind: "Routine",
      minutes: 5,
      period: ["Daily", "Weekly", "Monthly", "Yearly"][i % 4],
      when: ["", "2", "12", "2027-12-12"][i % 4],
    })),
  };
}
