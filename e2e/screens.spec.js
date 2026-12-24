// Project SUMV, version 0.3.0. Pictures of the main screens at phone size, for a person to look at.
// CI uploads the screens/ folder as an artifact.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const shot = (page, name) => page.screenshot({ path: path.join(__dirname, "..", "screens", name + ".png") });

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("screens: start, straighten, walls, chakra, rooms, balcony, results", async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await shot(page, "01-start");
  await page.setInputFiles("#photo", FIX);
  await expect(page.locator("#straight")).toBeVisible({ timeout: 20000 });
  await shot(page, "02-straighten");
  await page.locator("#straight-skip").click();
  await shot(page, "03-add-plan");
  // once a plan is in, step 1 says so
  await expect(page.locator("#start-text")).toContainText("Your plan is added");
  await page.locator("#confirm").click();
  await shot(page, "04-walls");
  await page.locator("#walls-ok").check({ force: true });
  await page.locator("#confirm").click();
  await expect(page.locator("#step-name")).toHaveText("Your chakra");
  await shot(page, "05-chakra");
  await page.locator("#show-photo").check({ force: true });
  await shot(page, "06-chakra-with-photo");
  await page.locator("#confirm").click();
  await shot(page, "07-rooms");
  // part of the panel is out of sight, and the page says so
  await expect(page.locator("#more")).toBeVisible();
  if (await page.locator("#open-intended-row").isVisible()) await page.locator("#open-ok").check({ force: true });
  await page.locator("#rooms-ok").check({ force: true });
  await page.locator('.sub[data-sub="3b"]').click();
  await page.locator("#baths-ok").check({ force: true });
  await page.locator('.sub[data-sub="3c"]').click();
  await page.locator("#stairs-ok").check({ force: true });
  await page.locator("#confirm").click();
  await shot(page, "08-balcony");
  await page.locator("#skip4").click();
  await shot(page, "09-results");
  await page.locator("#charts .bar-chart").first().scrollIntoViewIfNeeded();
  await shot(page, "10-chart");
  // every zone is named on the chart, and no made-up units are shown
  await expect(page.locator("#charts .bar-chart svg").first()).toContainText("NNW");
  expect(await page.locator("body").innerText()).not.toContain("plan units");
});
