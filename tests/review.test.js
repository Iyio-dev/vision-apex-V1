import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { review, reviews } from "../server/reviews.js";
import {
  reviewData,
  reviewFields,
  localFlags,
  correct,
  parseReview,
  clarify,
} from "../src/review.js";
import { reconcile } from "../src/schedule.js";
import { validate } from "../src/backup.js";
import { example } from "./grid-fixture.js";

const signal = () => new AbortController().signal;
const input = { consent: true, ...reviewData(example()) };
const flag = {
  target: "p1",
  reason: "This is broad.",
  suggestion: "Study skills",
};
const success = async () => JSON.stringify({ flags: [flag] });

test("review projection excludes private answers, schedules and criteria", async () => {
  const d = example();
  d.answers[1] = "Private reflection";
  d.pillars.items[2].detail = "A note";
  const data = reviewData(d);
  assert.equal(data.commitments.length, 64);
  assert.equal(data.pillars[2].notes, "A note");
  assert.deepEqual(Object.keys(data.commitments[0]), ["slot", "title"]);
  assert.doesNotMatch(
    JSON.stringify(data),
    /Private reflection|criterion|budget|zone/,
  );
  const result = await review(
    { consent: true, ...data },
    [
      async (payload) => {
        assert.deepEqual(payload, data);
        return success();
      },
    ],
    signal(),
  );
  assert.deepEqual(result, { version: 1, flags: [flag] });
});
test("invalid scope, extra fields and missing consent never reach a provider", async () => {
  let calls = 0;
  for (const bad of [
    { consent: false },
    { vision: " " },
    { notes: "private" },
    { pillars: input.pillars.map((p) => ({ ...p, id: 1 })) },
    { commitments: [{ slot: "9-1", title: "x" }] },
  ]) {
    await assert.rejects(
      review(
        { ...input, ...bad },
        [
          async () => {
            calls++;
            return success();
          },
        ],
        signal(),
      ),
    );
  }
  assert.equal(calls, 0);
});
test("malformed or unknown results are rejected, then repaired or routed to fallback", async () => {
  const fields = reviewFields(input);
  for (const flags of [
    [{ ...flag, target: "n2" }],
    [flag, flag],
    [{ ...flag, suggestion: "a".repeat(81) }],
    [{ ...flag, target: "p9" }],
  ]) {
    assert.throws(() => parseReview({ version: 1, flags }, fields));
    await assert.rejects(
      review(input, [async () => JSON.stringify({ flags })], signal()),
    );
  }
  let calls = 0;
  const result = await review(
    input,
    [
      async () => {
        calls++;
        return "invalid";
      },
      success,
    ],
    signal(),
  );
  assert.equal(calls, 2);
  assert.deepEqual(result.flags, [flag]);
  await assert.rejects(review(input, [], signal()));
  await assert.rejects(review(input, [success], AbortSignal.abort()));
});
test("local checks flag obvious noise, near duplicates, vague vision and actions without a provider", () => {
  const d = example();
  d.answers[0] = "Become successful";
  ["Finance", "Financial Growth", "Buy a laptop", "asdfghjk"].forEach(
    (title, i) => (d.pillars.items[i].title = title),
  );
  assert.deepEqual(
    localFlags(reviewData(d)).map((f) => f.target),
    ["vision", "p2", "p3", "p4"],
  );
  assert.equal(clarify("学习"), "");
});
test("renaming a pillar can preserve its original action in a free slot", () => {
  const d = example();
  d.pillars.items[0].title = "Buy a laptop";
  assert.ok(correct(d, "p1", " FAMILY ").error);
  assert.ok(correct(d, "p1", "Finance", 2).error);
  delete d.schedule.items["2-3"];
  d.schedule.finished = false;
  const changed = reconcile(d, correct(d, "p1", "Finance", 2).next);
  validate(changed);
  assert.equal(changed.pillars.items[0].title, "Finance");
  assert.equal(changed.schedule.items["2-3"].text, "Buy a laptop");
  assert.equal(changed.schedule.items["2-3"].approved, false);
  assert.equal(changed.schedule.items["1-1"].approved, false);
  assert.equal(changed.schedule.items["2-1"].approved, true);
  assert.equal(d.schedule.items["2-3"], undefined);
});
test("moving a misplaced commitment preserves scheduling and rejects duplicate text", () => {
  const d = example();
  const original = d.schedule.items["1-1"];
  assert.ok(correct(d, "1-1", "Read 20 pages", 2).error);
  assert.ok(correct(d, "1-1", d.schedule.items["3-1"].text).error);
  delete d.schedule.items["3-4"];
  d.schedule.finished = false;
  const { next } = correct(d, "1-1", original.text, 3);
  validate(next);
  assert.deepEqual(next.schedule.items["3-4"], {
    ...original,
    approved: false,
  });
  assert.equal(next.schedule.items["1-1"], undefined);
  assert.equal(next.schedule.items["3-1"].approved, true);
});
test("HTTP batch route enforces consent, limits calls and disables caching", async (t) => {
  const server = express()
    .use(reviews([success]))
    .listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((r) => server.once("listening", r));
  const post = (data) =>
    fetch("http://127.0.0.1:" + server.address().port, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  assert.equal((await post({ ...input, consent: false })).status, 400);
  for (let i = 0; i < 4; i++) {
    const r = await post(input);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.deepEqual(await r.json(), { version: 1, flags: [flag] });
  }
  assert.equal((await post(input)).status, 429);
});

test("review adapters use one batch, skip missing Cloudflare and fail over from Cohere to OpenRouter", async () => {
  const { providers } = await import("../server/suggestions.js");
  const calls = [];
  const adapters = providers(
    { VISION64_COHERE_API_KEY: "test", VISION64_OPENROUTER_API_KEY: "test" },
    async (url, options) => {
      const body = JSON.parse(options.body);
      calls.push(url);
      assert.equal(body.max_tokens, 1200);
      assert.equal(JSON.parse(body.messages[1].content).commitments.length, 64);
      if (calls.length === 1) return new Response(null, { status: 429 });
      return Response.json({
        choices: [{ message: { content: JSON.stringify({ flags: [flag] }) } }],
      });
    },
    "Review this JSON",
    1200,
  );
  assert.deepEqual((await review(input, adapters, signal())).flags, [flag]);
  assert.deepEqual(calls, [
    "https://api.cohere.com/v2/chat",
    "https://openrouter.ai/api/v1/chat/completions",
  ]);
});
