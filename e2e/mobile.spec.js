// Project SUMV, version 0.1.3. Playwright mobile smoke test (375 x 812).
// Uploads a plan PNG with inner walls, then asserts: map image visible and non-empty, walls count > 4.
// Run: npx playwright test (needs a browser; not run in this session, see CHANGELOG).
const { test, expect } = require("@playwright/test");
const path = require("path");

test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

test("upload a plan with inner walls, see the map image and more than 4 walls", async ({ page }) => {
  await page.goto(process.env.SUMV_URL || "http://127.0.0.1:8765/index.html");
  await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
  const img = page.getByTestId("map-image");
  await expect(img).toHaveCount(1);
  const box = await img.boundingBox();
  expect(box.width).toBeGreaterThan(0);
  expect(box.height).toBeGreaterThan(0);
  const walls = Number(await page.locator("#plan").getAttribute("data-walls"));
  expect(walls).toBeGreaterThan(4);
  await expect(page.locator("#caption")).toContainText("walls found");
});
