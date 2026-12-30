import assert from "node:assert/strict";
import test from "node:test";
import { blocks, rename } from "../src/grid.js";
import { example } from "./grid-fixture.js";
import { reconcile } from "../src/schedule.js";
test("81 cells and 64 unique slots surround a central vision", () => {
  const d = example();
  const grid = blocks(d);
  assert.equal(grid.flat().length, 81);
  assert.equal(grid[4][4].text, d.answers[0]);
  assert.equal(
    new Set(
      grid
        .flat()
        .filter((c) => c.type === "action")
        .map((c) => c.id),
    ).size,
    64,
  );
  for (const [i, g] of grid.entries())
    if (i !== 4) {
      assert.equal(g[4], grid[4][i]);
      assert.deepEqual(
        g.filter((c) => c.type === "action").map((c) => c.id),
        Array.from({ length: 8 }, (_, n) => g[4].id + "-" + (n + 1)),
      );
    }
});
test("reordering preserves slot ownership and renaming only reopens affected approvals", () => {
  const d = example();
  d.pillars.items.reverse();
  const label = blocks(d)[0][4];
  assert.equal(blocks(d)[0][0].id, "8-1");
  assert.ok(rename(d, label, " adventure ").error);
  const revised = reconcile(d, rename(d, label, "Mindfulness").next);
  assert.equal(blocks(revised)[4][0].text, blocks(revised)[0][4].text);
  assert.equal(revised.schedule.items["8-1"].approved, false);
  assert.equal(revised.schedule.items["1-1"].approved, true);
  assert.equal(d.schedule.finished, true);
});
test("an empty plan has 64 editable placeholders and no invented commitments", () => {
  const d = example();
  delete d.schedule;
  assert.equal(
    blocks(d)
      .flat()
      .filter((c) => !c.text).length,
    64,
  );
  assert.ok(rename(d, blocks(d)[4][4], " ").error);
});
