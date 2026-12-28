// Project SUMV. iPhone-like check (WebKit, the engine of iPhone Safari): Back and Next stay on screen.
// Viewports are iPhones WITH Safari's toolbar showing. A real iPhone is still needed for the toolbar animation,
// the home indicator and the text-size setting. All drawings here are the built-in sample.
const { test, expect } = require("@playwright/test");
const URL_ = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const SIZES = [
  { name: "se-toolbar", width: 375, height: 548 },
  { name: "mini-toolbar", width: 375, height: 629 },
  { name: "14-toolbar", width: 390, height: 664 },
  { name: "max-toolbar", width: 430, height: 739 },
  { name: "14-large-text", width: 300, height: 511 }, // about 130% text: the page sees a smaller screen
];
for (const size of SIZES) {
  test(`Back and Next are on screen: ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto(URL_);
    // the home indicator: iOS reports about 34 px at the bottom; add it, as the style does with env()
    const inBar = async label => {
      const boxes = await page.evaluate(() => ["#actions", "#actions button:first-child", "#actions button:last-child"].map(s => {
        const r = document.querySelector(s).getBoundingClientRect(); return [s, r.top, r.bottom, r.height];
      }).concat([["view", 0, window.innerHeight, 0]]));
      const h = boxes[3][2];
      for (const [sel, top, bottom, height] of boxes.slice(0, 3)) {
        expect(height, `${label} ${sel} has height`).toBeGreaterThan(20);
        expect(bottom, `${label} ${sel} ends inside the screen`).toBeLessThanOrEqual(h + 1);
        expect(top, `${label} ${sel} starts inside the screen`).toBeGreaterThanOrEqual(0);
      }
    };
    await inBar("step 1 empty");
    await page.screenshot({ path: `screens/webkit-${size.name}-1-empty.png` });
    await page.locator("#sample-btn").click();
    await expect(page.locator("#sample-note")).toBeVisible();
    await inBar("step 1 with a drawing");
    await page.screenshot({ path: `screens/webkit-${size.name}-1-drawing.png` });
    await page.addStyleTag({ content: "#actions { padding-bottom: calc(0.5rem + 34px) !important; }" });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await inBar("step 1 with the home indicator");
    await page.locator("#actions button:last-child").click();
    await inBar("step 2");
    await page.screenshot({ path: `screens/webkit-${size.name}-2.png` });
  });
}
