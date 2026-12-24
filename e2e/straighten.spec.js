// Project SUMV, version 0.3.0. Making a photo straight when work already exists: it asks, names what goes,
// keeps the messages, clears the scale, and Undo brings back the work and the old photo.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const KEY = "sumv.state.v020";
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

async function tapCorners(page, list) {
  await expect(page.locator("#straight-canvas")).toBeVisible();   // the photo loads first
  const cv = await page.locator("#straight-canvas").boundingBox();
  for (const [x, y] of list) await page.mouse.click(cv.x + cv.width * x, cv.y + cv.height * y);
}
const BOX = [[0.1, 0.05], [0.8, 0.12], [0.75, 0.9], [0.12, 0.85]];

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("straighten with existing work: ask, keep on No, remove on Yes, Undo restores work and photo", async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await page.evaluate(k => {
    const st = JSON.parse(localStorage.getItem(k));
    st.walls = [[40, 40, 360, 40], [360, 40, 360, 260], [360, 260, 40, 260], [40, 260, 40, 40]]
      .map(([x1, y1, x2, y2]) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "suggested" }));
    Object.assign(st, { step: 1, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true,
      done: { 1: true, 2: true, 3: true, 4: true, 5: false }, measured: true, perFt: 10,
      rooms: { r1: { type: "Bedroom", bath: true } }, holes: { r1: "separate" },
      stairs: [{ x0: 100, y0: 100, x1: 140, y1: 140, kind: "Stairs", dir: "up" }],
      outdoor: [{ x0: 280, y0: 280, x1: 360, y1: 340, type: "Balcony" }] });
    localStorage.setItem(k, JSON.stringify(st));
  }, KEY);
  await page.reload();
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  const before = await saved(page);

  // No: nothing changes
  let question = "";
  page.once("dialog", async d => { question = d.message(); await d.dismiss(); });
  await page.locator("#straighten-btn").click();
  await tapCorners(page, BOX);
  await page.locator("#straight-ok").click();
  await expect.poll(() => question).toContain("4 walls you kept or drew");
  for (const part of ["room types and bathrooms", "closed loops", "stairs and lifts", "balconies", "the scale"]) expect(question).toContain(part);
  expect(await saved(page)).toEqual(before);

  // Yes: the listed work and the scale are removed, and the message says so
  page.once("dialog", d => d.accept());
  await page.locator("#straight-ok").click();
  await expect(page.locator("#intake-msg")).toContainText("Photo made straight", { timeout: 20000 });
  await expect(page.locator("#intake-msg")).toContainText("Removed: 4 walls you kept or drew");
  let now = await saved(page);
  expect([now.stairs, now.outdoor, now.rooms, now.holes]).toEqual([[], [], {}, {}]);
  expect([now.measured, now.perFt]).toEqual([false, null]);
  expect(now.img.id).not.toBe(before.img.id);

  // Undo: work, scale and the old photo come back, also after a reload
  await page.locator("#undo2").click();
  await expect(page.locator("#intake-msg")).toHaveText("Undone.");
  now = await saved(page);
  for (const k of ["walls", "rooms", "holes", "stairs", "outdoor", "measured", "perFt", "done"]) expect(now[k], k).toEqual(before[k]);
  expect(now.img).toEqual(before.img);
  const href = await page.getByTestId("map-image").getAttribute("href");
  await page.reload();
  await expect(page.getByTestId("map-image")).toHaveAttribute("href", href, { timeout: 20000 });
});

test("dented corners are refused", async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await page.locator("#straighten-btn").click();
  await tapCorners(page, [[0.05, 0.05], [0.95, 0.05], [0.4, 0.3], [0.05, 0.95]]);
  await page.locator("#straight-ok").click();
  await expect(page.locator("#straight-msg")).toContainText("do not make a box");
});
