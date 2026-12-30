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
  await new Promise((resolve) => server.once("listening", resolve));
  for (const width of [1280, 375, 320, 768]) {
    const p = await browser.newPage({ viewport: { width, height: 1000 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await p.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [key, example()],
    );
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => btn(name).click();
    const start = async () => {
      await p.reload();
      await click("View my vision");
      await click("Open vision grid");
      await p.evaluate(() => document.fonts.ready);
    };
    const fits = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await start();
    await fits();
    if (width === 375 && process.env.SNAPSHOTS)
      await p.screenshot({ path: "/tmp/grid375.png", fullPage: true });
    await click("Full grid");
    assert.equal(await p.locator(".tile").count(), 81);
    if (width === 1280 && process.env.SNAPSHOTS)
      await p.screenshot({ path: "/tmp/grid1280.png", fullPage: true });
    if (width === 1280) {
      assert.ok(
        await p
          .locator(".pan")
          .evaluate((el) => el.scrollHeight <= el.clientHeight),
      );
      for (const theme of ["Grove", "Midnight", "Iris"]) {
        await p.getByLabel("Theme").selectOption(theme);
        const minimum = await p.locator(".tile").evaluateAll((tiles) => {
          const ctx = document.createElement("canvas").getContext("2d");
          function luminance(color, base) {
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, 1, 1);
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = Array.from(
              ctx.getImageData(0, 0, 1, 1).data,
              (x) => x / 255,
            ).map((x) =>
              x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          }
          return Math.min(
            ...tiles.map((el) => {
              const css = getComputedStyle(el);
              const a = luminance(css.color, "white"),
                b = luminance(
                  css.backgroundColor,
                  getComputedStyle(el.parentNode).backgroundColor,
                );
              return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            }),
          );
        });
        assert.ok(minimum >= 4.5, theme + " " + minimum);
      }
    }
    await click("Zoom in");
    assert.equal(await p.locator("output").innerText(), "125%");
    await fits();
    await click("Zoom out");
    await btn("Learning").first().press("Enter");
    await p.getByLabel("Pillar name").fill("Studies");
    await click("Confirm change");
    assert.equal(await btn("Studies").count(), 2);
    assert.equal((await read()).schedule.items["1-1"].approved, false);
    await click("Undo");
    assert.equal((await read()).schedule.finished, true);
    await click("Pillar");
    assert.equal(await p.locator(".tile").count(), 9);
    await p.getByLabel("Choose pillar").selectOption("1");
    await click("Wellbeing · 1: Morning walk");
    await p.getByLabel("Commitment", { exact: true }).fill("Walk at dawn");
    await click("Confirm commitment");
    assert.equal((await read()).schedule.items["2-1"].text, "Walk at dawn");
    await click("List");
    await p.getByText("Walk at dawn", { exact: false }).first().waitFor();
    await fits();
    await click("Undo");
    assert.equal((await read()).schedule.items["2-1"].text, "Morning walk");
    await p.getByLabel("Theme").selectOption("Midnight");
    await start();
    assert.equal(await p.getByLabel("Theme").inputValue(), "Midnight");
    await click("Overview");
    await click("A year of curiosity");
    await p.getByLabel("Main vision").fill("學".repeat(400));
    await click("Confirm change");
    await fits();
    assert.ok(
      await p
        .locator(".vision")
        .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    );
    await click("Undo");
    await click("Full grid");
    await click("Learning · 1: Read 20 pages");
    await p.getByLabel("Commitment", { exact: true }).fill("Uncommitted edit");
    await p.keyboard.press("Escape");
    assert.equal((await read()).schedule.items["1-1"].text, "Read 20 pages");
    assert.deepEqual(errors, []);
    console.log("Grid", width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
  server.close();
}
