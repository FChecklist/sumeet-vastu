// Project SUMV. The home page (step 1) shows the footer mark, on screen without scrolling.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";

for (const [w, h] of [[360, 740], [390, 844]]) {
  test(`home page shows the footer mark at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(URL);
    await expect(page.locator("#home-mark")).toHaveText("\u0967\u0969\u096F");
    await expect(page.locator("#home-mark")).toBeInViewport({ ratio: 1 });
  });
}
