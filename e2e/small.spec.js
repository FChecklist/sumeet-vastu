// Project SUMV, version 0.3.1. A small closed part warns and can be accepted; old confirmed plans stay confirmed.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const KEY = "sumv.state.v020";
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const wall = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
const box = (x0, y0, x1, y1) => [wall(x0, y0, x1, y0), wall(x1, y0, x1, y1), wall(x1, y1, x0, y1), wall(x0, y1, x0, y0)];
const PLANS = {
  "house with a detached toilet": box(20, 20, 180, 140).concat(box(320, 320, 370, 370)),
  "house inside an open compound wall": box(100, 100, 220, 200).concat([wall(20, 20, 380, 20), wall(380, 20, 380, 380), wall(380, 380, 20, 380)])
};
async function open(page, state) {
  await page.goto(URL);
  await page.evaluate(([k, s]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, state]);
  await page.reload();
}

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const [name, walls] of Object.entries(PLANS)) {
  test(name + ": warns, and 'Yes, continue anyway' lets the user go on", async ({ page }) => {
    await open(page, { ui: 3, step: 3, sub: "3a", done: { 1: true, 2: true }, wallsOk: true, walls });
    await expect(page.locator("#open-msg")).toContainText("Only a small part of your walls");
    await expect(page.locator("#rooms-ok")).toBeDisabled();
    await page.locator("#small-ok").check({ force: true });
    if (await page.locator("#open-intended-row").isVisible()) await page.locator("#open-ok").check({ force: true });
    await expect(page.locator("#rooms-ok")).toBeEnabled();
    await page.locator("#rooms-ok").check({ force: true });
    await page.reload();
    expect((await saved(page)).roomsOk).toBe(true);
  });

  test(name + ": a plan confirmed earlier stays confirmed after a reload", async ({ page }) => {
    // saved by an older version: no 'smallOk' at all
    await open(page, { step: 5, done: { 1: true, 2: true, 3: true, 4: true, 5: false }, wallsOk: true, roomsOk: true,
      bathsOk: true, stairsOk: true, outdoorOk: true, openIntended: true, walls });
    await expect(page.locator("#step-name")).toHaveText("Step 6: See the result");
    await page.reload();
    const st = await saved(page);
    expect([st.step, st.roomsOk, st.done[3], st.done[4]]).toEqual([5, true, true, true]);
  });
}

test("red end dots show on step 2 for dashed walls, as the text says", async ({ page }) => {
  const walls = [wall(40, 40, 360, 40), wall(360, 40, 360, 360)].map(w => Object.assign(w, { src: "suggested" }));
  await open(page, { ui: 3, step: 2, done: { 1: true }, walls });
  await expect(page.locator('[data-testid="open-end"]')).toHaveCount(2);
});
