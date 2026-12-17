// Project SUMV, version 0.2.11. Browser tests for audit B3 (MJ-B3-1 to MJ-B3-3). Each fails on 0.2.5.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B3 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-B3-1: after 'keep my walls' the walls are drawn on a blank map and can be edited", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="keep"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Your traced walls are kept");
      const lines = await page.locator("#plan line").count();
      expect(lines).toBeGreaterThan(0);
      const wallsNow = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length);
      expect(lines).toBe(wallsNow);
    });

    test("MJ-B3-2: a new picture asks what to keep; 'keep' clears the confirmations made on the old one", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        // the replace question lives in step 1 (where the picture is added); step 2 was confirmed earlier
        st.step = 1; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false }; st.wallsOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator('.dot[data-step="2"]')).toHaveClass(/done/);
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#replace-choice")).toBeVisible();
      await page.locator('input[name="replace"][value="keep"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.locator('.dot[data-step="2"]')).not.toHaveClass(/done/, { timeout: 15000 });
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).wallsOk)).toBe(false);
    });

    test("MJ-B3-3: a room tap in step 3 works after leaving scale mode (scale mode ends with the step)", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        // a stale scale mode saved while on step 2, then the user is on step 3 with closed walls
        st.step = 3; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false }; st.wallsOk = true; st.scaleMode = true;
        st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 360), seg(360, 360, 40, 360), seg(40, 360, 40, 40)];
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#scale-cancel")).toBeHidden();
      const label = page.locator('[data-testid="room-label"]').first();
      await expect(label).toHaveCount(1);
      await label.click({ force: true });
      await expect(page.locator("#room-sel")).toContainText("Room 1 selected");
    });

    test("MJ-B3-3b: 'Cancel scale' is visible in step 2 and ends scale mode", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#confirm").click();
      await page.locator("#set-scale").click();
      await expect(page.locator("#scale-cancel")).toBeVisible();
      await page.locator("#scale-cancel").click();
      await expect(page.locator("#scale-cancel")).toBeHidden();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).scaleMode)).toBe(false);
    });
  });
}
