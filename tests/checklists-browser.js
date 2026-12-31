import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { example } from "./grid-fixture.js";
import { key } from "../src/draft.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((r) => server.once("listening", r));
  for (const width of [320, 375, 768, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: true,
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const d = example();
    const base = d.schedule.items["1-1"];
    d.schedule.zone = "Africa/Lagos";
    d.schedule.finished = false;
    d.schedule.items = {
      "1-1": { ...base, days: [], period: "Daily", start: "2027-01-01" },
      "1-2": {
        ...base,
        start: "2027-01-01",
        text: "Draw twice",
        days: [],
        period: "Weekly",
        quota: "2",
      },
      "1-3": {
        ...base,
        text: "Review month",
        days: [],
        period: "Monthly",
        monthDay: "31",
      },
      "1-4": {
        ...base,
        text: "Finish book",
        days: [],
        period: "Yearly",
        due: "2027-12-31",
        kind: "Outcome",
      },
    };
    await page.clock.setFixedTime(new Date("2027-01-01T23:30:00Z"));
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [key, d],
    );
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const open = async () => {
      await page.reload();
      await btn("Open checklists").press("Enter");
    };
    await open();
    assert.equal(
      await page.getByLabel("Checklist date").inputValue(),
      "2027-01-02",
    );
    await page.context().setOffline(true);
    await btn("Mark done").tap();
    await page.getByText("1 of 1 due completed").waitFor();
    await page.context().setOffline(false);
    await open();
    await btn("Undo").tap();
    await btn("Skip").tap();
    await page.getByText(/1 skipped/).waitFor();
    await btn("Previous day").tap();
    await page.getByText(/1 missed/).waitFor();
    await btn("Weekly").tap();
    await btn("Mark done").tap();
    await btn("Next day").tap();
    await btn("Mark done").tap();
    await page.getByText("2 of 2 due completed").waitFor();
    await btn("View progress").tap();
    await page
      .getByText(/50% · 2 of 4 actions completed/)
      .first()
      .waitFor();
    await page.getByLabel(/Weekly review/).fill("More time for reading");
    await page.locator(".pillar-score summary").first().tap();
    await btn("Adjust Read 20 pages").tap();
    await page.getByLabel("Commitment", { exact: true }).fill("Read 10 pages");
    await btn("Confirm commitment").tap();
    await btn("Apply schedule change").tap();
    await open();
    await page.getByText("Read 20 pages", { exact: true }).waitFor();
    await btn("Next day").tap();
    await page.getByText("Read 10 pages", { exact: true }).waitFor();
    await btn("Weekly").tap();
    await btn("View progress").tap();
    assert.equal(
      await page.getByLabel(/Weekly review/).inputValue(),
      "More time for reading",
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await btn("Back to checklists").tap();
    await btn("Monthly").tap();
    await page.getByText(/31 Jan/).waitFor();
    await btn("Yearly").tap();
    assert.equal(await btn("Confirm outcome").count(), 0);
    await page.clock.setFixedTime(new Date("2027-12-31T09:00:00Z"));
    await open();
    await btn("Yearly").tap();
    await btn("Confirm outcome").tap();
    await page.getByText(/Outcomes confirmed · 1 of 1 due/).waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "checklists passed");
  }
} finally {
  await browser.close();
  server.close();
}
