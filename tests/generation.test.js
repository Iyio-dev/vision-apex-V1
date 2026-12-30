import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { fixture, reply, start } from "./generation-fixture.js";
import { generateGrid, gridEstimate, parseBatch } from "../src/generation.js";
import { slots, emptyItem } from "../src/schedule.js";
import { backup, unpack } from "../src/backup.js";
import { generation, generatePillar } from "../server/generation.js";
const signal = () => new AbortController().signal;
async function run(draft, send, abort = signal()) {
  const changes = [];
  await generateGrid({
    draft,
    plan: draft.schedule,
    start,
    signal: abort,
    send,
    progress(id, state, items) {
      changes.push([id, state]);
      if (items) draft.schedule = { ...draft.schedule, items };
    },
  });
  return changes;
}
test("one grid uses eight bounded batches, no approvals, four periods and a restorable schedule", async () => {
  const d = fixture();
  let active = 0,
    peak = 0,
    calls = 0;
  await run(d, async (request) => {
    calls++;
    peak = Math.max(peak, ++active);
    assert.equal(request.weeklyMinutes, 80);
    assert.doesNotMatch(JSON.stringify(request), /private reflection/);
    await new Promise((r) => setImmediate(r));
    active--;
    return reply(request);
  });
  assert.equal(peak, 2);
  assert.equal(calls, 8);
  const items = Object.values(d.schedule.items);
  assert.equal(items.length, 64);
  assert.ok(items.every((x) => x.source === "AI" && !x.approved));
  assert.equal(new Set(items.map((x) => x.period)).size, 4);
  assert.ok(gridEstimate(d.schedule.items, start).peak > 640);
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(backup(d)))), d);
  assert.deepEqual(await run(d, () => assert.fail()), []);
});
test("occupied slots stay intact and retry only fills the failed pillar", async () => {
  const d = fixture();
  const keep = {
    "1-1": {
      ...emptyItem(),
      text: "Keep me",
      criterion: "Finished",
      approved: true,
    },
    "2-2": { ...emptyItem(), cue: "Still writing" },
  };
  d.schedule.items = { ...keep };
  const states = await run(d, async (r) => {
    if (r.pillarId === 3) throw Error("429");
    return reply(r);
  });
  assert.ok(states.some(([id, s]) => id === 3 && s === "limited"));
  assert.equal(Object.keys(d.schedule.items).length, 56);
  const calls = [];
  await run(d, async (r) => {
    calls.push(r.pillarId);
    return reply(r);
  });
  assert.deepEqual(calls, [3]);
  for (const [k, x] of Object.entries(keep))
    assert.deepEqual(d.schedule.items[k], x);
  assert.equal(Object.keys(d.schedule.items).length, 64);
});
test("rejects wrong target, partial output and collisions across parallel batches atomically", async () => {
  const d = fixture();
  await run(d, async (r) => {
    const b = reply(r);
    if (r.pillarId === 2) b.items[0].text = " READ 20 PAGES ";
    if (r.pillarId === 3) b.slots = ["5-3"];
    if (r.pillarId === 4) b.items.pop();
    if (r.pillarId === 5) b.pillarId = 8;
    return b;
  });
  assert.equal(Object.keys(d.schedule.items).length, 32);
  for (const n of [2, 3, 4, 5])
    assert.ok(slots(n).every((k) => !d.schedule.items[k]));
});
test("cancel ignores in-flight responses and leaves the queue untouched", async () => {
  const d = fixture(),
    c = new AbortController();
  let calls = 0;
  await run(
    d,
    async (r) => {
      calls++;
      await Promise.resolve();
      c.abort();
      return reply(r);
    },
    c.signal,
  );
  assert.equal(calls, 2);
  assert.deepEqual(d.schedule.items, {});
});
const input = {
  consent: true,
  vision: "A test",
  pillarId: 1,
  pillar: "Learning",
  notes: "",
  slots: slots(1),
  existing: [],
  start,
  weeklyMinutes: null,
};
const values = reply(input).items;
test("rejects bad schedules, missing criteria, duplicate titles and injected approvals", () => {
  for (const patch of [
    { minutes: 0 },
    { minutes: 1441 },
    { approved: true },
    { criterion: " " },
    { period: "Weekly", when: "8" },
    { period: "Monthly", when: "32" },
    { period: "Yearly", when: "2027-02-29" },
    { period: "Monthly", when: "0000000000000001" },
  ])
    assert.throws(() => parseBatch([{ ...values[0], ...patch }], 1, [], start));
  assert.throws(() => parseBatch([values[0], values[0]], 2, [], start));
});
test("one invalid batch gets bounded repair then provider fallback with no slot IDs in prompts", async () => {
  const calls = [];
  const result = await generatePillar(
    input,
    [
      async () => {
        calls.push("invalid");
        return "{}";
      },
      async (data) => {
        calls.push(data);
        return JSON.stringify({ items: values });
      },
    ],
    signal(),
  );
  assert.equal(calls.length, 3);
  assert.equal(calls[2].count, 8);
  assert.ok(!("slots" in calls[2]));
  assert.deepEqual(result, reply(input));
});
test("route enforces consent, ownership, count and server-only destination binding", async (t) => {
  let calls = 0;
  const server = express()
    .use(
      generation([
        async () => {
          calls++;
          return JSON.stringify({ items: values });
        },
      ]),
    )
    .listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((r) => server.once("listening", r));
  const post = (patch) =>
    fetch("http://127.0.0.1:" + server.address().port, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, ...patch }),
    });
  for (const patch of [
    { consent: false },
    { slots: ["1-1", "1-1"] },
    { slots: ["2-1"] },
    { start: "2028-01-01" },
    { weeklyMinutes: -1 },
    { extra: "secret" },
  ])
    assert.equal((await post(patch)).status, 400);
  assert.equal(calls, 0);
  const response = await post({});
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), reply(input));
});
