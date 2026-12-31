import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { key } from "../src/draft.js";
import { fixture, reply } from "./generation-fixture.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((r) => server.once("listening", r));
  for (const width of [375, 320, 768, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 850 },
      hasTouch: true,
    });
    const p = await context.newPage();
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
      p.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)).schedule.items,
        key,
      );
    const open = async () => {
      await p.reload();
      await tap("View my vision");
      await tap("View pillars");
      await tap("Plan commitments");
    };
    await p.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await p.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [key, fixture()],
    );
    let hold = width === 320 || width === 768 || width === 1280;
    let release;
    const pending = new Promise((r) => (release = r));
    await p.route("**/api/v1/generate", async (route) => {
      const input = route.request().postDataJSON();
      calls.push(input.pillarId);
      if (hold && !(width === 768 && input.pillarId === 1)) {
        await pending;
        return route.abort().catch(() => {});
      }
      if (width === 375 && input.pillarId === 3 && calls.length <= 8)
        return route.fulfill({ status: 503 });
      await route.fulfill({ json: reply(input) });
    });
    await open();
    await fits();
    assert.equal(calls.length, 0);
    const start = "Generate my 2027 Vision Grid";
    if (hold) {
      const sent = p.waitForRequest("**/api/v1/generate");
      await tap(start);
      await sent;
      if (width === 768) {
        await p.getByText(/8 of 64 filled/).waitFor();
        const before = await read();
        await open();
        await p.getByText(/You have a partial grid/).waitFor();
        assert.deepEqual(await read(), before);
        assert.equal(calls.length, 3);
      } else if (width === 1280) {
        const other = await p.context().newPage();
        await other.goto(p.url());
        const changed = fixture();
        changed.schedule.budget = "777";
        await other.evaluate(
          ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
          [key, changed],
        );
        await btn("Reload saved draft").waitFor();
        release();
        await tap("Reload saved draft");
        await btn("View my vision").waitFor();
        assert.equal(
          await p.evaluate(
            (k) => JSON.parse(localStorage.getItem(k)).schedule.budget,
            key,
          ),
          "777",
        );
        await other.close();
        await open();
      } else await tap("Stop generation");
      hold = false;
      release();
      if (width === 320) await p.getByText(/Stopped\. Completed/).waitFor();
      if (width !== 768) assert.deepEqual(await read(), {});
      calls.length = 0;

      await tap(width === 1280 ? start : "Resume generation");
    } else await btn(start).press("Enter");
    if (width === 375) {
      await btn("Retry missing pillars").waitFor();
      assert.equal(Object.keys(await read()).length, 56);
      await tap("Retry missing pillars");
    }
    await p.getByText(/64 of 64 filled/).waitFor();
    await p.getByText(/exceeds your weekly budget/).waitFor();
    assert.equal(calls.length, width === 375 ? 9 : width === 768 ? 7 : 8);
    assert.equal(new Set(calls).size, width === 768 ? 7 : 8);
    if (width === 768) assert.ok(!calls.includes(1));
    const saved = await read();
    assert.equal(Object.keys(saved).length, 64);
    assert.ok(
      Object.values(saved).every((x) => !x.approved && x.source === "AI"),
    );
    await p.locator(".generator summary").first().tap();
    await p.getByText("Read 20 pages", { exact: true }).waitFor();
    await fits();
    if (process.env.SNAPSHOTS)
      await p
        .locator(".generator")
        .screenshot({ path: "/tmp/gridgen" + width + ".png" });
    await open();
    assert.deepEqual(await read(), saved);
    assert.equal(await btn(start).count(), 0);
    await tap("View draft grid");
    await p.getByRole("heading", { name: "My vision grid" }).waitFor();
    assert.equal(calls.length, width === 375 ? 9 : width === 768 ? 7 : 8);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width, "grid generation passed");
  }
} finally {
  await browser.close();
  server.close();
}
