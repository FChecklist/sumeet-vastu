// Project SUMV, version 0.2.7. Browser test for audit A3 M2: a leak between two T junctions is shown and blocks
// 'All rooms confirmed'; a closed plan shows nothing. Runs against the built dist/ (see playwright.config.js).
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
// walls of a box with a vertical at x = 200 and a horizontal at y = 150; `leak` removes the piece of the
// vertical between the crossing (y = 150) and the bottom wall (y = 260): a missing wall between two T junctions
async function setGrid(page, leak) {
  await page.evaluate(leak => {
    const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
    const walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 260), seg(360, 260, 40, 260), seg(40, 260, 40, 40),
      seg(200, 40, 200, leak ? 150 : 260), seg(40, 150, 360, 150)];
    const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
    st.step = 3; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false };
    st.walls = walls; st.wallsOk = true;
    localStorage.setItem("sumv.state.v020", JSON.stringify(st));
  }, leak);
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit M2 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("a leak between two T junctions is drawn in red and blocks 'All rooms confirmed'", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await setGrid(page, true);
      await expect(page.locator('[data-testid="open-leak"]')).toHaveCount(1);
      await expect(page.locator("#open-msg")).toContainText("These walls do not close a room");
      await expect(page.locator("#rooms-ok")).toBeDisabled();
    });

    test("a closed plan shows no leak and 'All rooms confirmed' is available", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await setGrid(page, false);
      await expect(page.locator('[data-testid="open-leak"]')).toHaveCount(0);
      await expect(page.locator("#open-msg")).toBeHidden();
      await expect(page.locator("#rooms-ok")).toBeEnabled();
    });
  });
}
