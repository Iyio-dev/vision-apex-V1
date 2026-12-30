import test from "node:test";
import assert from "node:assert/strict";
import { newPlan, move, ready, validPlan, followUp } from "../src/pillars.js";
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
