import test from "node:test";
import assert from "node:assert/strict";
import {
  begin,
  first,
  last,
  record,
  revise,
  rowsFor,
  bounds,
} from "../src/tracking.js";
import { backup, unpack } from "../src/backup.js";
import { example } from "./grid-fixture.js";
function plan(patch = {}) {
  const d = example();
  const x = { ...d.schedule.items["1-1"], period: "Daily", days: [], ...patch };
  d.schedule = { ...d.schedule, items: { "1-1": x }, finished: false };
  return begin(d, first);
}
const rows = (t, date, view = "Daily", now = date) =>
  rowsFor(t, view, date, now);
test("approved days only, future guard, missed, undo and repeat", () => {
  const t = plan({ start: "2027-01-02" }).tracking;
  assert.deepEqual(rows(t, first), []);
  const day = "2027-01-02";
  const [r] = rows(t, day, "Daily", first);
  assert.equal(r.status, "Upcoming");
  assert.equal(record(t, r, "D", first), t);
  assert.equal(rows(t, day, "Daily", last)[0].status, "Missed");
  const done = record(t, r, "D", day);
  assert.equal(record(done, r, "D", day), done);
  assert.equal(rows(done, day)[0].status, "Done");
  assert.deepEqual(record(done, r, ".", day), t);
  assert.equal(rows(record(t, r, "S", day), day)[0].status, "Skipped");
});
test("weekly selected days and daily share credit", () => {
  const t = plan({ period: "Weekly", days: [4] }).tracking;
  const [r] = rows(t, first);
  assert.equal(
    rows(record(t, r, "D", first), first, "Weekly")[0].status,
    "Done",
  );
  assert.equal(rows(t, "2027-01-02").length, 0);
});
test("weekly targets clip both boundaries and accept distinct days", () => {
  assert.deepEqual(bounds(first), [first, "2027-01-03"]);
  assert.deepEqual(bounds(last), ["2027-12-27", last]);
  const t = plan({ period: "Weekly", quota: "7" }).tracking;
  assert.equal(rows(t, first, "Weekly")[0].remaining, 3);
  assert.equal(rows(t, last, "Weekly")[0].remaining, 5);
  const a = plan({ period: "Weekly", quota: "2" }).tracking;
  const b = record(a, rows(a, first, "Weekly")[0], "D", first);
  assert.equal(rows(b, first, "Weekly")[1].locked, true);
  const next = "2027-01-02";
  const c = record(b, rows(b, next, "Weekly")[1], "D", next);
  assert.deepEqual(
    rows(c, next, "Weekly").map((r) => r.status),
    ["Done", "Done"],
  );
  assert.equal(rows(c, "2027-01-04", "Weekly")[0].remaining, 2);
});
test("month ends, deadline and rollover", () => {
  const t = plan({ period: "Monthly", monthDay: "31" }).tracking;
  assert.equal(rows(t, "2027-02-03", "Monthly")[0].day, "2027-02-28");
  const annual = plan({ period: "Yearly", due: last }).tracking;
  assert.equal(rows(annual, last, "Yearly", "2028-01-01")[0].status, "Missed");
  assert.equal(rows(annual, first).length, 0);
});
test("revisions preserve marked dates, backups and previous wording", () => {
  const d = plan();
  d.tracking = record(d.tracking, rows(d.tracking, first)[0], "D", first);
  const edited = structuredClone(d);
  edited.schedule.items["1-1"].text = "Revised";
  const result = revise(d, edited, first);
  assert.equal(rows(result.tracking, first)[0].item.text, "Read 20 pages");
  assert.equal(rows(result.tracking, "2027-01-02")[0].item.text, "Revised");
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(backup(result)))), result);
  result.tracking["1-1"][1].start = first;
  assert.throws(() => backup(result));
});
test("a full year of 64 daily marks fits a backup", () => {
  const d = example();
  for (const x of Object.values(d.schedule.items))
    Object.assign(x, { period: "Daily", days: [] });
  const full = begin(d, first);
  for (const [v] of Object.values(full.tracking)) v.marks = "D".repeat(365);
  assert.deepEqual(unpack(backup(full)), full);
});
test("a zone change followed by an edit retains a mark across midnight", () => {
  const d = plan();
  const day = "2027-01-02";
  d.tracking = record(d.tracking, rows(d.tracking, day)[0], "D", day);
  const edited = structuredClone(d);
  edited.schedule.zone = "America/New_York";
  edited.schedule.items["1-1"].text = "New routine";
  const revised = revise(d, edited, first);
  assert.equal(rows(revised.tracking, day)[0].status, "Done");
  assert.deepEqual(unpack(backup(revised)), revised);
});
