import test from "node:test";
import assert from "node:assert/strict";
import { begin, first, last, record, rowsFor } from "../src/tracking.js";
import { report, previewChange, periodRange } from "../src/progress.js";
import { backup, unpack } from "../src/backup.js";
import { example } from "./grid-fixture.js";
function plan(...patches) {
  const d = example(),
    original = d.schedule.items;
  d.schedule.finished = false;
  d.schedule.items = Object.fromEntries(
    patches.map((patch, i) => {
      const id = "1-" + (i + 1);
      return [id, { ...original[id], period: "Daily", days: [], ...patch }];
    }),
  );
  return begin(d, first);
}
test("each fixed action counts once, outcomes stay separate, skips and misses stay due", () => {
  const d = plan(
    {},
    { period: "Weekly", days: [4] },
    { kind: "Outcome", period: "Yearly", due: first },
  );
  const rows = rowsFor(d.tracking, "Daily", first, first);
  let t = record(d.tracking, rows[0], "D", first);
  t = record(t, rows[1], "S", first);
  t = record(t, rows[2], "D", first);
  const r = report(t, "Weekly", first, "2027-01-03");
  assert.deepEqual(r.overall.actions, {
    done: 1,
    due: 4,
    skipped: 1,
    missed: 1,
  });
  assert.equal(r.overall.outcomes.done, 1);
  assert.deepEqual(r.pillars[1], r.overall);
  assert.equal(report(t, "Daily", first, "2026-12-31").overall.actions.due, 0);
  assert.equal(
    report(record(t, rows[0], ".", first), "Daily", first, first).overall
      .actions.done,
    0,
  );
});
test("flexible quota spans months without duplicate credit", () => {
  const d = plan({ period: "Weekly", quota: "3" });
  const date = "2027-03-31",
    r = rowsFor(d.tracking, "Weekly", date, date)[0];
  const t = record(d.tracking, r, "D", date);
  assert.equal(report(t, "Weekly", date, date).overall.actions.due, 1);
  assert.equal(
    report(t, "Daily", "2027-04-04", last).overall.actions.missed,
    2,
  );
  const monthly = Array.from(
    { length: 12 },
    (_, i) =>
      report(
        t,
        "Monthly",
        "2027-" + String(i + 1).padStart(2, "0") + "-01",
        last,
      ).overall.actions,
  );
  assert.equal(
    monthly.reduce((n, m) => n + m.due, 0),
    report(t, "Yearly", last, last).overall.actions.due,
  );
  assert.equal(monthly[2].done, 1);
  assert.deepEqual(periodRange("Monthly", "2027-02-04"), [
    "2027-02-01",
    "2027-02-28",
  ]);
});
test("preview leaves original unchanged, revision keeps today's unmarked work", () => {
  const d = plan({});
  const original = structuredClone(d);
  const p = previewChange(
    d,
    "1-1",
    { ...d.schedule.items["1-1"], text: "New wording", minutes: "30" },
    first,
  );
  assert.deepEqual(d, original);
  assert.equal(p.estimate.peak, 210);
  assert.equal(
    rowsFor(p.next.tracking, "Daily", first, first)[0].item.text,
    "Read 20 pages",
  );
  assert.equal(
    rowsFor(p.next.tracking, "Daily", "2027-01-02", first)[0].item.text,
    "New wording",
  );
  assert.throws(() => previewChange(d, "1-1", {}, last));
});
test("period notes survive backup and reject invalid period keys or oversize text", () => {
  const d = plan({});
  d.reviews = { "Weekly/2027-01-01": "Try a shorter session" };
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(backup(d)))), d);
  for (const reviews of [
    { "Weekly/2027-01-02": "x" },
    { "Monthly/2027-02-01": "x".repeat(301) },
    [],
  ])
    assert.throws(() => backup({ ...d, reviews }));
});
test("changing the monthly date after it was due starts next month", () => {
  const d = plan({ period: "Monthly", monthDay: "2" });
  const { next, start } = previewChange(
    d,
    "1-1",
    { ...d.schedule.items["1-1"], monthDay: "27" },
    "2027-01-10",
  );
  assert.equal(start, "2027-02-01");
  assert.equal(
    report(next.tracking, "Monthly", first, last).overall.actions.due,
    1,
  );
  assert.equal(
    rowsFor(next.tracking, "Monthly", start, last)[0].day,
    "2027-02-27",
  );
});
