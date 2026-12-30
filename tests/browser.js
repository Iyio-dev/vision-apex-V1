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
    page.on("request", (r) => {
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
    await slot(1).click();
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
    await slot(2).click();
    await title.fill(" education ");
    await click("Confirm pillar");
    await page.getByText(/already exists/).waitFor();
    await click("Clear pillar");
    await click("Remove pillar");
    for (const [i, label] of [
      "Family",
      "Fitness",
      "Music",
      "Business",
      "Faith",
      "Community",
      "Travel",
    ].entries()) {
      await slot(i + 2).click();
      await title.fill(label);
      await click("Confirm pillar");
    }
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
    await page.reload();
    await click("View my vision");
    await click("View pillars");
    await page.getByText(/All eight pillars confirmed/).waitFor();
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "/tmp/pillars" + width + ".png",
        fullPage: true,
      });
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
