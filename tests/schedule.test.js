import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyItem,
  emptySchedule,
  issue,
  occurrences,
  validSchedule,
  workload,
  reconcile,
} from "../src/schedule.js";
import { blank } from "../src/draft.js";
const item = {
  ...emptyItem(),
  text: "Learn",
  criterion: "One chapter",
  approved: true,
  minutes: "20",
};
const dates = (patch) => occurrences({ ...item, ...patch }, "2027-01-01");
test("2027 calendar handles weekdays, partial weeks and clamped months", () => {
  assert.equal(dates({}).length, 365);
  assert.equal(dates({ period: "Weekly", days: [4] }).length, 53);
  assert.equal(dates({ period: "Weekly", quota: "7" }).length, 365);
  assert.equal(
    dates({ period: "Monthly", monthDay: "31" })[1].date,
    "2027-02-28",
  );
  assert.equal(dates({ period: "Yearly", due: "2027-12-31" })[0].week, 52);
  assert.ok(issue({}, "1-1", { ...item, period: "Yearly", due: "2027-02-29" }));
  assert.ok(
    issue(
      {},
      "1-1",
      { ...item, period: "Yearly", due: "2027-01-01" },
      "2027-02-01",
    ),
  );
  assert.ok(issue({}, "1-1", { ...item, period: "Weekly", quota: "9" }));
  assert.ok(issue({}, "1-1", { ...item, minutes: "1500" }));
});
test("peak week uses confirmed entries only and surfaces unknowns", () => {
  const w = workload(
    {
      a: item,
      b: { ...item, minutes: "" },
      c: { ...item, approved: false },
      d: { ...item, period: "Weekly", quota: "2" },
    },
    "2027-01-01",
  );
  assert.equal(w.peak, 180);
  assert.equal(w.unknown, 1);
  assert.equal(w.weeks[0].minutes, 100);
});
test("64 distinct approvals required, pillar changes keep drafts in place", () => {
  const d = blank();
  d.schedule = emptySchedule();
  d.schedule.finished = true;
  assert.ok(!validSchedule(d.schedule));
  for (let i = 0; i < 64; i++)
    d.schedule.items[1 + Math.floor(i / 8) + "-" + ((i % 8) + 1)] = {
      ...item,
      text: "Read " + i,
    };
  assert.ok(validSchedule(d.schedule));
  const next = structuredClone(d);
  next.pillars.items[0].title = "Renamed";
  const revised = reconcile(d, next);
  assert.equal(revised.schedule.items["1-1"].text, "Read 0");
  assert.equal(revised.schedule.items["1-1"].approved, false);
  assert.equal(revised.schedule.items["2-1"].approved, true);
  d.schedule.items["2-1"].text = " READ  0 ";
  assert.ok(!validSchedule(d.schedule));
});
test("prevents impossible fixed days and respects effective dates", () => {
  const x = { ...item, minutes: "800", start: "2027-03-10" };
  assert.equal(workload({ a: x, b: x }, "2027-01-01").impossible, "2027-03-10");
});
