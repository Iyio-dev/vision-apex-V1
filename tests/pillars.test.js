import test from "node:test";
import assert from "node:assert/strict";
import {
  newPlan,
  move,
  ready,
  validPlan,
  followUp,
  firstEmpty,
  matchingPillar,
  pillarChoices,
  problem,
} from "../src/pillars.js";
import { blank, restore } from "../src/draft.js";
test("old drafts retain answers and get eight blank slots", () => {
  const old = blank();
  delete old.pillars;
  old.answers[0] = "Fictional";
  globalThis.localStorage = { getItem: () => JSON.stringify(old) };
  try {
    assert.deepEqual(restore().draft, { ...old, pillars: newPlan() });
    old.pillars = { items: [] };
    assert.ok(restore().blocked);
  } finally {
    delete globalThis.localStorage;
  }
});
test("requires eight unique approvals and keeps identities when moved", () => {
  const plan = newPlan();
  assert.ok(validPlan(plan));
  assert.ok(!ready(plan.items));
  plan.items.forEach((p) =>
    Object.assign(p, { title: "Idea " + p.id, approved: true }),
  );
  plan.finished = true;
  assert.ok(validPlan(plan));
  assert.equal(move(plan.items, 0, 1)[1].id, 1);
  plan.items[7].title = "  IDEA   1 ";
  assert.ok(!ready(plan.items));
  assert.ok(!validPlan(plan));
  plan.items[7].approved = false;
  plan.finished = false;
  assert.ok(validPlan(plan));
});
test("uses named topic and avoids asking about known subjects", () => {
  assert.match(followUp("JUPEB", ""), /subject/);
  assert.doesNotMatch(followUp("JUPEB", "Physics"), /subject/);
  assert.match(followUp("business", ""), /serve/);
  assert.match(followUp("Ceramics", ""), /Ceramics/);
});

test("preset names respect custom spelling, notes-only drafts and the eight-slot limit", () => {
  const { items } = newPlan();
  items[0].detail = "Keep this note";
  items[1].title = " Ｐersonal   GROWTH ";
  assert.equal(firstEmpty(items), items[2]);
  assert.equal(matchingPillar(items, "Personal Growth"), items[1]);
  assert.match(
    problem(items, { ...items[2], title: "Personal Growth" }),
    /already exists/,
  );
  assert.equal(new Set(pillarChoices).size, 18);
  for (const title of pillarChoices) {
    assert.equal(
      matchingPillar(
        pillarChoices.filter((t) => t !== title).map((title) => ({ title })),
        title,
      ),
      undefined,
    );
  }
  items.slice(2).forEach((p, i) => (p.title = pillarChoices[i]));
  assert.equal(firstEmpty(items), undefined);
  assert.equal(items[0].detail, "Keep this note");
});
