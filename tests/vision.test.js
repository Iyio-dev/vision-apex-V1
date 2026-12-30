import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { blank, edit, validVision } from "../src/draft.js";
test("main vision cannot be blank", () => {
  assert.equal(validVision("  \n"), false);
  assert.equal(validVision("A"), true);
});
test("editing clears confirmation without mutating prior answers", () => {
  const original = {
    ...blank(),
    confirmed: true,
    answers: ["My goal", "Why", "", ""],
    step: 4,
  };
  const revised = edit(original, 0, "Revised");
  assert.equal(revised.confirmed, false);
  assert.equal(original.answers[0], "My goal");
  assert.equal(revised.answers[1], "Why");
});
test("health endpoint and no draft upload route", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  assert.deepEqual(await (await fetch(url + "/api/health")).json(), {
    status: "ok",
  });
  assert.equal(
    (await fetch(url + "/api/draft", { method: "POST" })).status,
    404,
  );
});
