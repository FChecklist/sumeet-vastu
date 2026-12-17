// Project SUMV, version 0.2.10. Browser tests for audit B4 MJ-B4-1 and the confirm reason (m-B4-6).
// Each fails on 0.2.7. Runs against the built dist/ (playwright.config.js).
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B4 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-B4-1: after 'keep my traced walls', a new picture asks first; 'keep' keeps the traced walls", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      // trace one wall by hand so there is something to lose
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.walls = [{ a: { x: 40, y: 40 }, b: { x: 360, y: 40 }, src: "traced" }, { a: { x: 360, y: 40 }, b: { x: 360, y: 260 }, src: "traced" }];
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="keep"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Your traced walls are kept");
      // a new picture: the app must ask, not replace the walls silently
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });
      await page.locator('input[name="replace"][value="keep"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("traced walls are kept", { timeout: 15000 });
      const traced = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.filter(w => w.src === "traced").length);
      expect(traced).toBe(2);
    });

    test("m-B4-6: a disabled Confirm says why (step 2 with no walls)", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 2; st.walls = []; st.done = { 1: true, 2: false, 3: false, 4: false, 5: false };
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#confirm")).toBeDisabled();
      await expect(page.locator("#confirm-why")).toContainText("Trace the walls first.");
    });
  });
}
