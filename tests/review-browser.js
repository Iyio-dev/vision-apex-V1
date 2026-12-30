import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { key } from "../src/draft.js";
import { example } from "./grid-fixture.js";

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
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const d = example();
    d.pillars.items[0].title = "Buy a laptop";
    delete d.schedule.items["2-3"];
    d.schedule.finished = false;
    const click = (name) => p.getByRole("button", { name, exact: true }).tap();
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const fits = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    let calls = 0;
    let release;
    const delayed = new Promise((resolve) => {
      release = resolve;
    });
    await p.route("**/api/v1/review", async (route) => {
      calls++;
      const data = route.request().postDataJSON();
      assert.equal(data.consent, true);
      assert.equal(data.pillars.length, 8);
      assert.equal(data.commitments.length, 64);
      if (calls === 2) return route.fulfill({ status: 503 });
      if (calls === 3) await delayed;
      return route.fulfill({
        json: {
          version: 1,
          flags: [
            {
              target: "p3",
              reason: "Clarify the creative skill.",
              suggestion: "Visual arts",
            },
            {
              target: "4-1",
              reason: "Specify the activity.",
              suggestion: "Volunteer at a local event",
            },
          ],
        },
      });
    });
    await p.goto("http://127.0.0.1:" + server.address().port);
    await p.evaluate(
      ([k, x]) => localStorage.setItem(k, JSON.stringify(x)),
      [key, d],
    );
    await p.reload();
    await click("View my vision");
    await click("View pillars");
    await click("Use suggestion");
    assert.deepEqual(await read(), d);
    const field = p.getByLabel("Review wording");
    await field.fill("Family");
    await click("Save correction");
    await p.getByText(/already exists/).waitFor();
    await field.fill("Finance");
    await p.getByLabel(/Keep original as/).selectOption("2");
    await fits();
    await click("Save correction");
    const saved = await read();
    assert.equal(saved.schedule.items["2-3"].text, "Buy a laptop");
    assert.equal(saved.schedule.items["2-3"].approved, false);
    await click("Plan commitments");
    await p.getByText("Optional AI review", { exact: true }).press("Enter");
    assert.equal(calls, 0);
    await click("Share and review my plan");
    await p.getByText("Clarify the creative skill.").waitFor();
    assert.deepEqual(saved, await read());
    await fits();
    if (process.env.SNAPSHOTS)
      await p
        .locator(".plan-review")
        .screenshot({ path: "/tmp/review" + width + ".png" });
    await p.getByRole("button", { name: "Use suggestion" }).first().tap();
    await click("Save correction");
    await click("Keep original");
    const edited = await read();
    assert.equal(edited.pillars.items[2].title, "Visual arts");
    assert.deepEqual(edited.schedule.items["4-1"], saved.schedule.items["4-1"]);
    await click("Share and review my plan");
    await p.getByText(/AI review unavailable/).waitFor();
    assert.deepEqual(await read(), edited);
    const pending = p.waitForRequest("**/api/v1/review");
    await click("Share and review my plan");
    await pending;
    await click("Cancel review");
    release();
    await p.getByText(/Review cancelled/).waitFor();
    assert.deepEqual(await read(), edited);
    await p.locator(".schedule .slot").first().tap();
    await p.getByText(/Choose eight routines/).waitFor();
    assert.deepEqual(errors, []);
    await p.close();
    console.log(width, "review passed");
  }
} finally {
  await browser.close();
  server.close();
}
