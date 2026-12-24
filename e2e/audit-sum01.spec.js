// Project SUMV, version 0.2.13. Browser tests for SUM-01 (audit 21 Dec 2026): a new stair or area, or a removed tick,
// takes the "done" marks off, so results never silently drop rooms, stairs or areas.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const KEY = "sumv.state.v020";
const WALLS = [[40, 40, 360, 40], [360, 40, 360, 260], [360, 260, 40, 260], [40, 260, 40, 40]]
  .map(([x1, y1, x2, y2]) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" }));
const state = over => Object.assign({
  img: null, walls: WALLS, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true,
  done: { 1: true, 2: true, 3: true, 4: true, 5: false }, stairs: [], outdoor: []
}, over);
async function open(page, st) {
  await page.goto(URL);
  await page.evaluate(([k, s]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, st]);
  await page.reload();
}
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
async function drag(page) {
  const box = await page.locator("#plan").boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35, { steps: 6 });
  await page.mouse.up();
}

test("SUM-01: drawing a new stair says 'Confirm step 3 again.' and locks step 5", async ({ page }) => {
  await open(page, state({ step: 3, sub: "3c" }));
  await drag(page);
  await expect(page.locator("#struct-msg")).toContainText("Confirm step 3 again.");
  const st = await saved(page);
  expect([st.done[3], st.done[4], st.done[5]]).toEqual([false, false, false]);
  await expect(page.locator('.dot[data-step="5"]')).toBeDisabled();
});

test("SUM-01: drawing a new area says 'Confirm step 4 again.' and locks step 5", async ({ page }) => {
  await open(page, state({ step: 4 }));
  await drag(page);
  await expect(page.locator("#struct-msg")).toContainText("Confirm step 4 again.");
  const st = await saved(page);
  expect([st.done[3], st.done[4]]).toEqual([true, false]);
  await expect(page.locator('.dot[data-step="5"]')).toBeDisabled();
});

test("SUM-01: unticking 'Stairs confirmed' un-confirms step 3 and later", async ({ page }) => {
  await open(page, state({ step: 3, sub: "3c" }));
  await page.locator("#stairs-ok").uncheck({ force: true });
  const st = await saved(page);
  expect([st.done[3], st.done[4], st.done[5]]).toEqual([false, false, false]);
});
