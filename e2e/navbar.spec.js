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
      // without this a real phone reports every inset as 0; the emulation above does not need it, so it is checked here
      expect(await page.locator('meta[name="viewport"]').getAttribute("content")).toContain("viewport-fit=cover");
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

for (const [w, h, side] of [[360, 700, 47], [844, 390, 0]]) {
  test.describe(`side and top insets ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    test("the app narrows only where the inset reaches it; the save warning clears the top", async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 32, left: 47, right: 47 } });
      await page.goto(URL);
      const css = (sel, name) => page.locator(sel).evaluate((e, n) => getComputedStyle(e)[n], name);
      expect(await css("#app", "paddingLeft")).toBe(side + "px");
      expect(await css("#app", "paddingRight")).toBe(side + "px");
      expect(await css("#app", "paddingTop")).toBe("32px");
      await page.evaluate(() => { const b = document.getElementById("save-banner"); b.textContent = "Could not save"; b.hidden = false; });
      expect(await css("#save-banner", "paddingTop")).toBe("40px");
      expect(await css("#app", "paddingTop")).toBe("0px");
    });
  });
}
