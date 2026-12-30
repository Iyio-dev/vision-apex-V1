import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { app } from "../server/app.js";
import { key } from "../src/draft.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((resolve) => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  for (const width of [320, 375, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let allowSuggestion = false;
    page.on("request", (r) => {
      if (
        allowSuggestion &&
        r.url() === url + "/api/v1/suggest" &&
        r.method() === "POST"
      )
        return;
      if (
        !r.url().startsWith(url + "/") ||
        r.method() !== "GET" ||
        r.url().includes("Fictional")
      )
        errors.push(r.url());
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const fits = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await page.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "/tmp/home" + width + ".png",
        fullPage: true,
      });
    await button("Start my vision").press("Enter");
    await click("Continue");
    await page.getByRole("alert").waitFor();
    const field = page.locator("textarea");
    await field.fill("Fictional vision");
    await click("Continue");
    await field.fill("Personal reason");
    await click("Back");
    assert.equal(await field.inputValue(), "Fictional vision");
    await click("Continue");
    await page.reload();
    await click("Resume my vision");
    assert.equal(await field.inputValue(), "Personal reason");
    await fits();
    await click("Continue");
    await click("Skip");
    await click("Skip");
    await fits();
    await click("Confirm vision");
    await page.reload();
    await click("View my vision");
    await page.getByText(/Vision confirmed/).waitFor();
    await click("Choose my pillars");
    const slot = (i) =>
      page.getByRole("button", { name: new RegExp("^Pillar " + i + ":") });
    const title = page.locator("#pillar");
    assert.ok(await button("Finish pillars").isDisabled());
    const custom = "Create your own pillar";
    const selected = page.locator('.pillar-options [aria-pressed="true"]');
    assert.equal(await selected.count(), 0);
    assert.equal(await page.locator(".pillar-options button").count(), 18);
    await button("Spiritual Life").press("Space");
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "/tmp/picker" + width + ".png",
        fullPage: true,
      });
    await page.reload();
    await click("View my vision");
    await click("Resume pillars");
    assert.equal(await selected.count(), 1);
    await click(custom);
    await title.fill("  ＳＰＩＲＩＴＵＡＬ   life ");
    await click("Confirm pillar");
    await page.getByText(/already exists/).waitFor();
    await click("Clear pillar");
    await click("Remove pillar");
    await click("Spiritual Life");
    assert.equal(await title.inputValue(), "Spiritual Life");
    await click("Clear pillar");
    await click("Cancel");
    await click("Clear pillar");
    await click("Remove pillar");
    assert.equal(await selected.count(), 0);
    await click(custom);
    await click("Confirm pillar");
    await page.getByRole("alert").waitFor();
    await title.fill("Education");
    await page.getByText(/Which subject/).waitFor();
    await field.fill("Fictional study notes");
    await page.reload();
    await click("View my vision");
    await click("Resume pillars");
    assert.equal(await field.inputValue(), "Fictional study notes");
    await click("Confirm pillar");
    await click(custom);
    await title.fill(" education ");
    await click("Confirm pillar");
    await page.getByText(/already exists/).waitFor();
    await click("Clear pillar");
    await click("Remove pillar");
    await click("Family");
    for (const label of [
      "Fitness",
      "Music",
      "Business",
      "Faith",
      "Community",
      "Travel",
    ]) {
      await click(custom);
      await title.fill(label);
      await click("Confirm pillar");
    }
    assert.ok(await button("Discipline").isDisabled());
    assert.ok(await button(custom).isDisabled());
    assert.ok(await button("Finish pillars").isEnabled());
    await click("Family");
    await click("Clear pillar");
    await click("Remove pillar");
    await click("Move Fitness up");
    assert.match(await slot(1).innerText(), /Fitness/);
    await click("Move Fitness down");
    await click("Family");
    await click("Move Education down");
    assert.match(await slot(2).innerText(), /Education/);
    await slot(2).click();
    assert.equal(await field.inputValue(), "Fictional study notes");
    await title.fill("Learning");
    await click("Back to pillars");
    assert.ok(await button("Finish pillars").isDisabled());
    await slot(2).click();
    await click("Confirm pillar");
    await fits();
    await click("Finish pillars");
    await page.getByRole("heading", { name: "Family", exact: true }).waitFor();
    await button("Shared time").press("Space");
    await click("Regular calls");
    await click("Regular calls");
    await click("10 minutes a week");
    await click("30 minutes a week");
    assert.equal(await field.inputValue(), "Shared time\n30 minutes a week");
    await field.fill((await field.inputValue()) + "\nSunday lunch");
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "/tmp/interview" + width + ".png",
        fullPage: true,
      });
    await click("Save and continue");
    assert.equal(await field.inputValue(), "Fictional study notes");
    await click("Skip pillar");
    await click("Movement");
    await click("Discard changes and exit");
    assert.match(await slot(1).innerText(), /Sunday lunch/);
    assert.doesNotMatch(await slot(3).innerText(), /Movement/);
    await page.reload();
    await click("View my vision");
    await click("View pillars");
    await page.getByText(/All eight pillars confirmed/).waitFor();
    await click("Personalise my pillars");
    assert.equal(
      await field.inputValue(),
      "Shared time\n30 minutes a week\nSunday lunch",
    );
    assert.ok((await button("10 minutes a week").count()) === 0);
    await click("Review pillars");
    await page.getByLabel("Start with").selectOption({ label: "Faith" });
    await click("Personalise my pillars");
    assert.equal(await button("Bible study").count(), 0);
    await field.fill("a".repeat(399));
    await click("Reflection");
    await page.getByText(/exceed 400/).waitFor();
    assert.equal((await field.inputValue()).length, 399);
    await click("Discard changes and exit");
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "/tmp/pillars" + width + ".png",
        fullPage: true,
      });
    await click("Plan commitments");
    await fits();
    const rows = page.locator(".schedule .slot");
    await rows.first().click();
    await rows.first().click();
    if (width === 320) {
      allowSuggestion = true;
      await page.route("**/api/v1/suggest", (route) =>
        route.fulfill({
          json: {
            version: 1,
            slot: "2-1",
            item: {
              text: "Shared walk",
              criterion: "One walk",
              kind: "Routine",
              period: "Daily",
              cue: "After dinner",
            },
          },
        }),
      );
      await page.locator(".schedule summary").click();
      await click("Share these details and suggest");
      await click("Reject");
      await click("Share these details and suggest");
      await click("Use as draft");
      allowSuggestion = false;
      assert.equal(
        await page.evaluate(
          (k) =>
            JSON.parse(localStorage.getItem(k)).schedule.items["2-1"].approved,
          key,
        ),
        false,
      );
      await click("Clear commitment");
      await click("Remove commitment");
      await rows.first().click();
    }
    await click("Confirm commitment");
    await page.getByRole("alert").waitFor();
    await page
      .getByLabel("Commitment", { exact: true })
      .fill("Fictional family walk");
    await page.getByLabel("What counts as done?").fill("One walk");
    await page.getByLabel("Frequency").selectOption("Weekly");
    await click("Mon");
    await click("Sat");
    await page.getByLabel(/Minutes each/).fill("45");
    await fits();
    await page.reload();
    await click("View my vision");
    await click("View pillars");
    await click("Plan commitments");
    assert.equal(
      await page.getByLabel("Commitment", { exact: true }).inputValue(),
      "Fictional family walk",
    );
    await click("Confirm commitment");
    await click("All commitments");
    await page.getByLabel(/Available minutes/).fill("30");
    await page.getByRole("alert").waitFor();
    await page.getByLabel(/Available minutes/).fill("900");
    assert.ok(await button("Finish plan").isDisabled());
    if (width === 375) {
      await page.getByLabel(/Available minutes/).blur();
      if (process.env.SNAPSHOTS)
        await page.screenshot({ path: "/tmp/schedule375.png", fullPage: true });
      for (let p = 0; p < 8; p++) {
        await rows.nth(p).click();
        for (let i = p === 0 ? 1 : 0; i < 8; i++) {
          await rows.nth(i).click();
          await page
            .getByLabel("Commitment", { exact: true })
            .fill("Practice " + p + "-" + i);
          await page.getByLabel("What counts as done?").fill("One exercise");
          await page.getByLabel(/Minutes each/).fill("1");
          await click("Confirm commitment");
        }
        await click("All commitments");
      }
      await page.getByRole("checkbox").check();
      await click("Finish plan");
      await page.getByText("64 commitments confirmed").waitFor();
    }
    await click("Back to pillars");
    await click("View vision");
    await page
      .getByRole("button", { name: /^Edit / })
      .first()
      .click();
    await field.fill("Revised");
    await click("Continue");
    await click("Continue");
    await click("Skip");
    await click("Skip");
    await button("Confirm vision").waitFor();
    await click("Delete draft");
    await click("Cancel");
    await click("Delete draft");
    await click("Delete permanently");
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), key),
      null,
    );
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    await click("Start my vision");
    await field.fill("Unsaved");
    await page.getByText(/Changes are in memory/).waitFor();
    await page.evaluate((k) => (localStorage[k] = "{invalid"), key);
    await page.reload();
    await page.getByText(/Unable to read/).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "passed");
  }
} finally {
  await browser.close();
  server.close();
}
