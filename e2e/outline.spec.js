// Project SUMV. Change ID: SUMV-tap-outline. Date 2026-12-25.
// Purpose: with no picture at all, four taps on the plan make a closed outer wall and one room.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";

test("tapping four corners makes the outer wall", async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("sumv.state.v020", JSON.stringify({ step: 2, done: { 1: true } }));
  });
  await page.reload();
  await page.locator("#outline-btn").click();
  for (const [x, y] of [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]]) {
    const b = await page.locator("#plan").boundingBox();
    await page.mouse.click(b.x + b.width * x, b.y + b.height * y);
  }
  await page.locator("#outline-ok").click();
  await expect(page.locator("#walls-found")).toContainText("Rooms closed: 1.");
});

test("setting the scale ends corner tapping, so the scale taps count", async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("sumv.state.v020", JSON.stringify({ step: 2, done: { 1: true } }));
  });
  await page.reload();
  await page.locator("#outline-btn").click();
  await page.locator("#set-scale").click();
  await expect(page.locator("#outline-box")).toBeHidden();
  const b = await page.locator("#plan").boundingBox();
  await page.mouse.click(b.x + b.width * 0.3, b.y + b.height * 0.2);
  await expect(page.locator("#scale-msg")).toHaveText("Tap the second corner of the same wall.");
});
