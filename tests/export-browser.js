import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import { app } from "../server/app.js";
import { example } from "./grid-fixture.js";
import { key } from "../src/draft.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((r) => server.once("listening", r));
  for (const width of [320, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(15000);
    const d = example();
    if (width === 320) {
      d.theme = "Midnight";
      d.schedule.finished = false;
      d.answers[0] = "W".repeat(400);
      Object.assign(d.schedule.items["1-1"], {
        approved: false,
        text: "M".repeat(120),
        criterion: "A".repeat(160),
        cue: "b".repeat(100),
      });
      d.pillars.items.reverse();
      for (const k of ["1-2", "1-3", "1-4"])
        Object.assign(d.schedule.items[k], {
          period: { "1-2": "Daily", "1-3": "Monthly", "1-4": "Yearly" }[k],
          days: [],
          monthDay: k === "1-3" ? "9" : "",
          due: k === "1-4" ? "2027-12-20" : "",
        });
    }
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [key, d],
    );
    await page.reload();
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("View my vision").click();
    await button("Open vision grid").click();
    await page.locator(".export-panel summary").press("Enter");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const calls = [];
    page.on("request", (r) => {
      if (r.method() !== "GET" || r.url().includes("/api/"))
        calls.push(r.url());
    });
    await page.evaluate(() => {
      window.drawn = [];
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (t, ...args) {
        window.drawn.push(t);
        return draw.call(this, t, ...args);
      };
    });
    for (const [name, n] of [
      ["Grid image · PNG", 0],
      ["Grid · PDF", 1],
      ["Annual plan · PDF", 9],
      ["Checklists · PDF", width === 320 ? 11 : 8],
    ]) {
      await page.evaluate(() => (window.drawn = []));
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        button(name).click(),
      ]);
      const bytes = await readFile(await download.path());
      if (process.env.SNAPSHOTS)
        await download.saveAs(
          "/tmp/" + width + "-" + download.suggestedFilename(),
        );
      if (n) {
        const pdf = await PDFDocument.load(bytes);
        assert.equal(pdf.getPageCount(), n);
        for (const pg of pdf.getPages())
          assert.deepEqual(pg.getSize(), { width: 595.28, height: 841.89 });
      } else
        assert.deepEqual(
          [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
          [3000, 3600],
        );
      const text = await page.evaluate(() => window.drawn.join(""));
      assert.ok(text.includes("Teach a friend"));
      if (width === 320)
        assert.equal(
          text.includes("M".repeat(120)),
          !name.startsWith("Checklists"),
        );
    }
    assert.deepEqual(calls, []);
    assert.deepEqual(
      await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
      d,
    );
    console.log(width, "exports passed");
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
