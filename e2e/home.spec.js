// Project SUMV. Step 1: the wording the owner asked for, the three options on screen without scrolling,
// and no number mark under them (removed in 0.4.0, replacing the earlier order to keep it).
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";

for (const [w, h] of [[360, 740], [390, 844], [480, 800]]) {
  test(`step 1 wording and layout at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(URL);
    await expect(page.locator("#step-name")).toHaveText("Step 1: Upload the drawing");
    const options = page.locator(".startbtns label");
    await expect(options.nth(0)).toContainText("Option 1 - Take a photo of the drawing");
    await expect(options.nth(1)).toContainText("Option 2 - Upload a PDF of the drawing");
    await expect(options.nth(2)).toContainText("Option 3 - Upload an image of the drawing");
    for (let i = 0; i < 3; i++) {
      await expect(options.nth(i)).toBeInViewport({ ratio: 1 });
      expect((await options.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(56);
    }
    await expect(page.locator("#sample-btn")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#home-mark")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("\u0967\u0969\u096F");
    // the step list is always there, numbered 1 to 6 in order
    await expect(page.locator("#dots .num")).toHaveText(["1", "2", "3", "4", "5", "6"]);
    await expect(page.locator("#dots .nm")).toHaveText(["Upload", "Walls", "North", "Rooms", "Balcony", "Result"]);
    for (const b of await page.locator("#dots button").all()) {
      await expect(b).toBeInViewport({ ratio: 1 });
      // no name is cut off
      expect(await b.evaluate(e => e.querySelector(".nm").getBoundingClientRect().width <= e.getBoundingClientRect().width)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    for (const id of ["#back", "#undo2", "#confirm"]) expect((await page.locator(id).boundingBox()).height).toBeGreaterThanOrEqual(56);
  });
}
