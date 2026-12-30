import test from "node:test";
import assert from "node:assert/strict";
import { pillarChoices } from "../src/pillars.js";
import { questions, toggleLine, hasLine } from "../src/interview.js";
import { example } from "./grid-fixture.js";
import { reconcile } from "../src/schedule.js";
import { backup, unpack } from "../src/backup.js";

const ask = (title, detail = "", vision = "") =>
  questions({ title, detail }, [vision]);
test("every preset has a distinct focus and a custom pillar uses the person's wording", () => {
  const sets = pillarChoices.map((title) => ask(title));
  assert.equal(new Set(sets.map((s) => s.prompt)).size, 18);
  assert.ok(sets.every((s) => s.choices.length >= 4 && s.askTime));
  assert.match(ask("Pottery").prompt, /Pottery/);
  assert.deepEqual(ask("Faith"), ask("Spiritual Life"));
  assert.ok(!ask("Faith").choices.includes("Bible study"));
  assert.ok(ask("Faith", "", "Read the Bible").choices.includes("Bible study"));
});
test("use earlier context without assigning one pillar's time to another", () => {
  assert.match(
    ask("JUPEB", "", "Master physics").detailPrompt,
    /topic needs the most/,
  );
  assert.match(ask("Business", "", "Help students").detailPrompt, /need/);
  assert.equal(
    ask("Reading", "", "Reading for 15 minutes each day").askTime,
    false,
  );
  assert.ok(ask("Family", "", "Reading for 15 minutes each day").askTime);
  assert.equal(ask("Family", "I have 2 hours each week").askTime, false);
  assert.ok(
    !ask("Family", "", "Spend quality time with them").choices.includes(
      "Quality time",
    ),
  );
});
test("adding and removing a choice preserves original notes", () => {
  const before = "I value Shared time.\n  Keep this wording.\n";
  const after = toggleLine(before, "Shared time");
  assert.ok(hasLine(after, "Shared time"));
  assert.equal(toggleLine(after, "Shared time"), before);
});
test("saving notes survives a backup and invalidates only the affected schedule", () => {
  const before = example(),
    next = structuredClone(before);
  next.pillars.items[1].detail = "Movement\n30 minutes a week";
  const saved = unpack(
    JSON.parse(JSON.stringify(backup(reconcile(before, next)))),
  );
  assert.equal(saved.pillars.items[1].detail, next.pillars.items[1].detail);
  assert.equal(saved.pillars.finished, true);
  assert.equal(saved.schedule.items["2-1"].approved, false);
  assert.equal(saved.schedule.items["1-1"].approved, true);
});
