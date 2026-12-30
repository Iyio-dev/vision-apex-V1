import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./grid-fixture.js";
import { reply, start } from "./generation-fixture.js";
import { approval, applyReplacements } from "../src/bulk.js";
import { generateGrid } from "../src/generation.js";
import { generatePillar } from "../server/generation.js";
import { backup, unpack } from "../src/backup.js";
import { slots } from "../src/schedule.js";
const ids = [1, 2, 3, 4, 5, 6, 7, 8];
function drafts() {
  const d = example();
  d.schedule.finished = false;
  for (const x of Object.values(d.schedule.items)) x.approved = false;
  return d;
}
test("pillar and grid approvals use stable IDs, protect existing records and round trip", () => {
  const d = drafts(),
    p = d.schedule;
  d.pillars.items.reverse();
  p.items["1-1"].approved = true;
  const result = approval(p, [8], start);
  assert.equal(result.count, 8);
  assert.equal(result.next["8-1"].start, start);
  assert.equal(result.next["1-1"], p.items["1-1"]);
  assert.equal(result.next["1-2"].approved, false);
  assert.equal(p.items["8-1"].approved, false);
  p.items = result.next;
  const all = approval(p, ids, start);
  assert.equal(all.count, 55);
  p.items = all.next;
  assert.equal(p.finished, false);
  assert.ok(Object.values(p.items).every((x) => x.approved));
  assert.deepEqual(unpack(backup(d)), d);
});
test("invalid scopes never partially approve or bypass time conflicts", () => {
  const p = drafts().schedule;
  delete p.items["1-3"];
  p.items["1-4"].criterion = "";
  p.items["1-1"].text = "  MORNING WALK ";
  const result = approval(p, [1], start);
  assert.equal(result.next, null);
  assert.deepEqual(Object.keys(result.problems), ["1-1", "1-3", "1-4"]);
  assert.ok(Object.values(p.items).every((x) => !x.approved));
  const valid = drafts().schedule;
  valid.budget = "10";
  assert.ok(approval(valid, ids, start).over > 0);
  assert.equal(approval(valid, ids, start).next, null);
  valid.budget = "10080";
  for (const x of Object.values(valid.items)) x.minutes = "200";
  assert.ok(approval(valid, ids, start).estimate.impossible);
});
test("preview keeps originals, rejects repeat output and applies only checked rows", async () => {
  const d = example(),
    plan = d.schedule,
    original = structuredClone(plan);
  const preview = {};
  let calls = 0;
  await generateGrid({
    draft: d,
    plan,
    start,
    replaceKeys: [...slots(1), "2-2"],
    signal: new AbortController().signal,
    send: async (input) => {
      calls++;
      assert.equal(input.existing.length + input.replacing.length, 64);
      const batch = reply(input);
      if (input.pillarId === 1)
        for (const item of batch.items) item.text = "New " + item.text;
      return generatePillar(
        input,
        [async () => JSON.stringify({ items: batch.items })],
        new AbortController().signal,
      );
    },
    progress(id, state, items) {
      if (items)
        for (const k of slots(id))
          if (items[k] !== plan.items[k]) preview[k] = items[k];
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(plan, original);
  assert.deepEqual(Object.keys(preview), slots(1));
  const next = applyReplacements(plan, plan.items, preview, ["1-1"], start);
  assert.equal(next["1-1"].approved, false);
  assert.equal(next["1-1"].source, "AI");
  assert.equal(next["1-2"], plan.items["1-2"]);
  assert.equal(next["2-2"], plan.items["2-2"]);
  assert.throws(() =>
    applyReplacements(plan, original.items, preview, ["1-1"], start),
  );
  assert.throws(() => applyReplacements(plan, plan.items, preview, [], start));
  assert.throws(() =>
    applyReplacements(plan, plan.items, preview, ["2-2"], start),
  );
  preview["1-1"].text = plan.items["2-3"].text;
  assert.throws(() =>
    applyReplacements(plan, plan.items, preview, ["1-1"], start),
  );
});
