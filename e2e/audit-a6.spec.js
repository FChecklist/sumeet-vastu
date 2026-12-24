// Project SUMV, version 0.2.14. Browser tests for audit A6 MJ-A6-1: a new picture or PDF page change asks before it
// removes anything the user drew (stairs, outdoor areas, room types) even when there are no walls. Fails on 0.2.9.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const PDF2 = path.join(__dirname, "fixtures", "two-page.pdf");

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}
// stairs and an outdoor area drawn, no walls at all
async function drawnWithoutWalls(page) {
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("sumv.state.v020") || "{}");
    st.walls = []; st.stairs = [{ x0: 40, y0: 40, x1: 90, y1: 120, kind: "Stairs", dir: "up", spiral: false }];
    st.outdoor = [{ x0: 300, y0: 200, x1: 380, y1: 260, type: "Verandah", covered: false }];
    localStorage.setItem("sumv.state.v020", JSON.stringify(st));
  });
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit A6 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-A6-1: a new picture with stairs and no walls asks first, names the stairs, and keep keeps them", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await drawnWithoutWalls(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });
      await expect(page.locator("#replace-what")).toContainText("stairs and lifts");
      await expect(page.locator("#replace-what")).toContainText("outdoor areas");
      await page.locator('input[name="replace"][value="keep"]').check({ force: true });
      await page.locator("#replace-ok").click();
      const stairs = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).stairs.length);
      expect(stairs).toBe(1);
    });

    test("MJ-A6-1: 'Start again' names what it removes, and the message says so", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await drawnWithoutWalls(page);
      await page.setInputFiles("#file", PDF2);
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });
      await page.locator('input[name="replace"][value="restart"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Removed:", { timeout: 15000 });
      await expect(page.locator("#intake-msg")).toContainText("stairs and lifts");
      const stairs = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).stairs.length);
      expect(stairs).toBe(0);
    });
  });
}
