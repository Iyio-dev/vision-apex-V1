import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { key } from "../src/draft.js";
import { example } from "./grid-fixture.js";
import { reply } from "./generation-fixture.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((r) => server.once("listening", r));
  for (const width of [375, 320, 768, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: true,
    });
    p.setDefaultTimeout(8000);
    const errors = [],
      calls = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const tap = (name) => btn(name).tap();
    const fits = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)).schedule, key);
    const d = example();
    d.schedule.finished = false;
    for (const x of Object.values(d.schedule.items)) x.approved = false;
    await p.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await p.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [key, d],
    );
    await p.route("**/api/v1/generate", async (route) => {
      const input = route.request().postDataJSON();
      calls.push(input.slots);
      if (calls.length === 3) return route.fulfill({ status: 503 });
      const response = reply(input);
      if (calls.length > 3) {
        if (input.pillarId === 3) return route.fulfill({ status: 503 });
        for (const item of response.items)
          item.text = "Alternative " + item.text;
        return route.fulfill({ json: response });
      }
      response.items.forEach((x, i) => {
        x.text = [
          "Summarise a chapter",
          "Practise conversation",
          "Make revision cards",
          "Attend a lecture",
          "Test a concept",
          "Find a reference book",
          "Explain a topic",
          "Plan a study session",
        ][i];
      });
      await route.fulfill({ json: response });
    });
    const open = async () => {
      await p.reload();
      await tap("View my vision");
      await tap("View pillars");
      await tap("Plan commitments");
      await tap("Review and approve commitments");
    };
    await open();
    await fits();
    const scope = p.getByLabel("Review scope");
    await scope.selectOption("1");
    await tap("Edit Learning 1");
    await p.getByLabel("Commitment", { exact: true }).fill("Discard me");
    await tap("Cancel");
    assert.deepEqual(await read(), d.schedule);
    await tap("Approve pillar");
    await tap("Go back");
    assert.deepEqual(await read(), d.schedule);
    await tap("Approve pillar");
    await tap("Confirm approval");
    const first = await read();
    assert.equal(
      Object.values(first.items).filter((x) => x.approved).length,
      8,
    );
    await tap("Regenerate Learning 1");
    assert.equal(calls.length, 0);
    await tap("Generate preview (1)");
    await btn("Discard preview").waitFor();
    await fits();
    assert.deepEqual(await read(), first);
    assert.deepEqual(calls[0], ["1-1"]);
    if (process.env.SNAPSHOTS)
      await p
        .locator(".bulk")
        .screenshot({ path: "/tmp/bulk" + width + ".png" });
    await tap("Discard preview");
    assert.deepEqual(await read(), first);
    await tap("Regenerate pillar");
    assert.ok(await btn("Generate preview (0)").isDisabled());
    await tap("Select all 8");
    await tap("Generate preview (8)");
    await btn("Discard preview").waitFor();
    await tap("Clear selection");
    await p
      .getByRole("checkbox", { name: "Replace Learning 1", exact: true })
      .check();
    await tap("Save replacements (1)");
    const revised = await read();
    assert.equal(revised.items["1-1"].text, "Summarise a chapter");
    assert.ok(!revised.items["1-1"].approved);
    assert.deepEqual(revised.items["1-2"], first.items["1-2"]);
    await tap("Regenerate Learning 2");
    await tap("Generate preview (1)");
    await p.getByText(/replacements unavailable/).waitFor();
    await tap("Cancel");
    assert.deepEqual(await read(), revised);
    if (width === 375) {
      await tap("Reject Learning 1");
      await tap("Remove draft");
      assert.ok(await btn("Approve pillar").isDisabled());
      await tap("Add Learning 1");
      await p
        .getByLabel("Commitment", { exact: true })
        .fill("Summarise a chapter");
      await p.getByLabel("What counts as done?").fill("Write three sentences");
      await tap("Confirm commitment");
    }
    await scope.selectOption("0");
    await btn("Approve grid").press("Enter");
    await tap("Confirm approval");
    await fits();
    const final = await read();
    assert.ok(Object.values(final.items).every((x) => x.approved));
    assert.equal(Object.keys(final.items).length, 64);
    assert.equal(final.finished, false);
    await open();
    assert.deepEqual(await read(), final);
    assert.equal(calls.length, 3);
    if (width === 375) {
      await tap("Regenerate grid");
      await tap("Select all 64");
      await tap("Generate preview (64)");
      await p.getByText(/unavailable for Creativity/).waitFor();
      await btn("Save replacements (56)").waitFor();
      assert.equal(calls.length, 11);
      assert.deepEqual(await read(), final);
      await tap("Discard preview");
      assert.deepEqual(await read(), final);
    }
    await tap("Back to commitments");
    assert.ok(await btn("Finish plan").isDisabled());
    await p.getByRole("checkbox").check();
    await tap("Finish plan");
    assert.equal((await read()).finished, true);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(width, "bulk review passed");
  }
} finally {
  await browser.close();
  server.close();
}
