// Project SUMV, version 0.2.12. Browser test for audit B5 MJ-B5-1: a PDF page change asks keep/restart when walls exist.
// Fails on 0.2.8. Runs against the built dist/ (playwright.config.js).
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const PDF2 = path.join(__dirname, "fixtures", "two-page.pdf");

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B5 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-B5-1: a PDF page change with traced walls asks first; 'keep' keeps the traced walls", async ({ page }) => {
      await openFresh(page);
      await page.evaluate(() => {
        // two traced walls, with no picture yet
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.walls = [{ a: { x: 40, y: 40 }, b: { x: 360, y: 40 }, src: "traced" }, { a: { x: 360, y: 40 }, b: { x: 360, y: 260 }, src: "traced" }];
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.setInputFiles("#file", PDF2);
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });   // a PDF with walls asks first
      await page.locator('input[name="replace"][value="keep"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await expect(page.locator("#pdf-picker")).toBeVisible();
      await page.locator("#pdf-page").selectOption("2");
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });   // the page change asks too
      await page.locator('input[name="replace"][value="keep"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.locator("#caption")).toContainText(" p2", { timeout: 15000 });
      const traced = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.filter(x => x.src === "traced").length);
      expect(traced).toBe(2);
    });
  });
}
