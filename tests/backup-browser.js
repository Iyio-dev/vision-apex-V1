import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { key } from "../src/draft.js";
import { example } from "./grid-fixture.js";
import { readFile } from "node:fs/promises";
process.env.VISION64_DB_PATH = ":memory:";
const { app } = await import("../server/app.js");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((resolve) => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const errors = [];
  async function device(width) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const plan = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const fill = async () => {
      await p.getByLabel("Username").fill("sample_user");
      await p
        .getByLabel("Password", { exact: true })
        .fill("offline demo password");
    };
    return { p, click, plan, fill };
  }
  const { p, click, plan, fill } = await device(375);
  const sample = example();
  await p.evaluate(
    ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
    [key, sample],
  );
  await p.reload();
  await click("Backups");
  if (process.env.SNAPSHOTS) await p.screenshot({ path: "/tmp/backup375.png" });
  const download = p.waitForEvent("download");
  await click("Download backup");
  const file = await readFile(await (await download).path());
  assert.deepEqual(JSON.parse(file).draft, sample);
  const choose = (buffer) =>
    p
      .locator("input[type=file]")
      .setInputFiles({
        name: "plan.json",
        mimeType: "application/json",
        buffer,
      });
  await choose(Buffer.from("invalid"));
  await p.getByText(/Choose a valid/).waitFor();
  assert.deepEqual(await plan(), sample);
  const alt = JSON.parse(file);
  alt.draft.answers[0] = "Updated vision";
  await choose(Buffer.from(JSON.stringify(alt)));
  await click("Cancel");
  assert.deepEqual(await plan(), sample);
  await choose(Buffer.from(JSON.stringify(alt)));
  await click("Restore file");
  await p.getByText(/Restored in this browser/).waitFor();
  assert.deepEqual(await plan(), alt.draft);
  await click("Open cloud sync");
  await click("Create account");
  await fill();
  await click("Create account");
  await p.getByText(/Save your recovery code now/).waitFor();
  await p.getByText(/revision 0/).waitFor();
  await click("Upload browser draft");
  await click("Save to cloud");
  await p.getByText(/revision 1/).waitFor();
  const second = await device(320);
  await second.click("Backups");
  await second.click("Open cloud sync");
  await second.fill();
  await second.click("Sign in");
  await second.click("Use cloud copy");
  assert.equal(await second.plan(), null);
  await second.click("Restore cloud copy");
  await second.p.getByText(/Restored in this browser/).waitFor();
  assert.deepEqual(await second.plan(), alt.draft);
  await click("Remove cloud copy");
  await click("Delete cloud copy");
  await p.getByText(/revision 2/).waitFor();
  await second.click("Upload browser draft");
  await second.click("Save to cloud");
  await second.p.getByText(/Nothing was overwritten/).waitFor();
  assert.deepEqual(await second.plan(), alt.draft);
  await click("Sign out");
  await p.getByText(/Signed out/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Backup, account and two-device conflict checks passed");
} finally {
  server.close();
  await browser.close();
}
