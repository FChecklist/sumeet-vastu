// Project SUMV, version 0.3.3. Change CHG-SUMV-20261225-001. Date 2026-12-25.
// Purpose: a phone navigation bar over the bottom of the screen must not cover the action buttons or 'All rooms confirmed'.
// Chromium is told there is a 48 px bar; it reports it to the page as env(safe-area-inset-bottom). Not a real phone.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const BAR = 48;
const wall = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
const walls = [wall(40, 40, 360, 40), wall(360, 40, 360, 260), wall(360, 260, 40, 260), wall(40, 260, 40, 40)];

for (const [w, h] of [[360, 700], [412, 800]]) {
  test.describe(`navigation bar ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    test("buttons and 'All rooms confirmed' stay above the bar", async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: BAR, bottomMax: BAR } });
      await page.goto(URL);
      await page.evaluate(s => { localStorage.clear(); localStorage.setItem("sumv.state.v020", JSON.stringify(s)); },
        { ui: 3, step: 3, sub: "3a", done: { 1: true, 2: true }, wallsOk: true, walls });
      await page.reload();
      await expect(page.locator("#step-name")).toHaveText("3 Rooms, bathrooms, stairs");
      for (const id of ["#back", "#undo2", "#confirm"]) {
        const b = await page.locator(id).boundingBox();
        expect(b.y + b.height, id).toBeLessThanOrEqual(h - BAR);
      }
      await page.locator("#rooms-ok").scrollIntoViewIfNeeded();
      const r = await page.locator("#rooms-ok").boundingBox();
      expect(r.y + r.height).toBeLessThanOrEqual(h - BAR);
      await page.locator("#rooms-ok").check();          // a real tap: fails if something covers the box
    });
  });
}
