// Project SUMV, version 0.6.0. Change CHG-SUMV-20261228-001. Offline use, the update notice, keeping saved work, and the work file.
// Only the built-in practice drawing is used.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
test.use({ serviceWorkers: "allow" });
const URL_ = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";

const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));

test("opens without internet after the first visit; a new version is announced, never forced", async ({ page, context }) => {
  await page.goto(URL_);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const reply = await page.reload();
  expect(reply.fromServiceWorker()).toBeTruthy();
  await expect(page.locator("#step-name")).toHaveText("Step 1: Upload the drawing");
  await page.locator("#sample-btn").click();
  await expect(page.locator("#sample-note")).toBeVisible();
  await expect(page.locator("#new-version")).toHaveCount(0);
  await page.evaluate(() => {
    window.stillHere = true;
    document.querySelector('meta[name="app-version"]').content = "0.0.0";
    navigator.serviceWorker.dispatchEvent(new Event("controllerchange"));
  });
  await expect(page.locator("#new-version")).toContainText("New version - Reload");
  expect(await page.evaluate(() => window.stillHere)).toBe(true);
  await page.locator("#new-version-later").click();
  await expect(page.locator("#new-version")).toHaveCount(0);
});

test("the browser is asked to keep the work once there is some", async ({ page }) => {
  await page.addInitScript(() => {
    window.asked = 0;
    Object.defineProperty(navigator.storage, "persist", { configurable: true, value: async () => { window.asked += 1; return true; } });
  });
  await page.goto(URL_);
  expect(await page.evaluate(() => window.asked)).toBe(0);
  await page.locator("#sample-btn").click();
  await expect.poll(() => page.evaluate(() => window.asked)).toBe(1);
});

test("save my work file, start again, open it: the same work and picture come back", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await page.goto(URL_);
  await expect(page.locator("#work-save")).toBeHidden();
  await page.locator("#sample-btn").click();
  await expect(page.locator("#sample-note")).toBeVisible();
  const before = await stored(page);
  expect(before.walls.length).toBeGreaterThan(0);
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#work-save").click()]);
  const file = test.info().outputPath(download.suggestedFilename());
  await download.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  expect(saved.picture.startsWith("data:image/")).toBe(true);
  await page.locator("#start-over").click();
  await expect(page.locator("#work-save")).toBeHidden();
  await page.locator("#work-input").setInputFiles(file);
  await expect(page.locator("#intake-msg")).toHaveText("Work file opened.");
  const after = await stored(page);
  expect(after.walls).toEqual(before.walls);
  expect(after.img.name).toBe(before.img.name);
  await page.reload();
  await expect(page.locator("#thumb")).toHaveAttribute("src", saved.picture);
});

test("a wrong file changes nothing", async ({ page }) => {
  await page.goto(URL_);
  await page.locator("#work-input").setInputFiles({ name: "other.json", mimeType: "application/json", buffer: Buffer.from('{"a":1}') });
  await expect(page.locator("#intake-msg")).toContainText("not a Sumeet Vastu work file");
});

// 0.6.1: a very large photo kept for this visit only must still make a work file that opens.
test("a very large picture kept for this visit saves a work file that opens again", async ({ page }) => {
  test.setTimeout(180000);
  page.on("dialog", d => d.accept());
  await page.goto(URL_);
  await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 4200; c.height = 3200;
    const g = c.getContext("2d"), d = g.createImageData(4200, 3200);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.random() * 256; d.data[i + 1] = Math.random() * 256; d.data[i + 2] = Math.random() * 256; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.8));
    const input = document.querySelector("#file");
    const dt = new DataTransfer(); dt.items.add(new File([blob], "big.jpg", { type: "image/jpeg" }));
    input.files = dt.files; input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.locator("#use-this").click({ timeout: 90000 }); // the picture is shown first
  await expect(page.locator("#big-choice")).toBeVisible({ timeout: 90000 });
  await page.locator('input[name="big"][value="keep"]').check();
  await page.locator("#big-ok").click();
  await expect(page.locator("#work-save")).toBeVisible({ timeout: 90000 });
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 90000 }), page.locator("#work-save").click()]);
  const file = test.info().outputPath(download.suggestedFilename());
  await download.saveAs(file);
  expect(fs.statSync(file).size).toBeLessThanOrEqual(40 * 1024 * 1024);
  await expect(page.locator("#intake-msg")).toContainText("smaller copy");
  await page.locator("#work-input").setInputFiles(file);
  await expect(page.locator("#intake-msg")).toContainText("Work file opened", { timeout: 60000 });
});
