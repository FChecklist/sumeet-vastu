// Project SUMV, version 0.3.0. Change ID: SUMV-0.3.0-journey. Date 2026-12-24.
// Purpose: the whole user journey through the real buttons, from adding a plan to the results and Start over,
// at both phone sizes. No saved state is injected: every step is done the way a user does it.
const { test, expect } = require("./helpers");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const fix = f => path.join(__dirname, "fixtures", f);
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));
const tick = (page, sel) => page.locator(sel).check({ force: true });
const untick = (page, sel) => page.locator(sel).uncheck({ force: true });

// Fractions of the plan square, so the same moves work at both sizes.
async function drag(page, x0, y0, x1, y1) {
  const b = await page.locator("#plan").boundingBox();
  await page.mouse.move(b.x + b.width * x0, b.y + b.height * y0);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * x1, b.y + b.height * y1, { steps: 6 });
  await page.mouse.up();
}
async function tap(page, x, y) {
  const b = await page.locator("#plan").boundingBox();
  await page.mouse.click(b.x + b.width * x, b.y + b.height * y);
}
// Storage is cleared from a page with no app script, so a picture still loading cannot save the old work back.
async function start(page) {
  await page.goto(URL.replace("index.html", "404.html"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL);
}
const atStep = (page, name) => expect(page.locator("#step-name")).toHaveText(name);
// A drawn item keeps its size and moves with the finger.
const movedOnly = (before, after) => {
  expect(after.x0).toBeGreaterThan(before.x0);
  expect(after.y0).toBeGreaterThan(before.y0);
  expect(after.x1 - after.x0).toBeCloseTo(before.x1 - before.x0, 5);
  expect(after.y1 - after.y0).toBeCloseTo(before.y1 - before.y0, 5);
};

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`journey ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("add a plan, confirm each step, read the results, undo a tick, start over", async ({ page }) => {
      test.setTimeout(90000);
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await start(page);

      // step 1: the plan picture
      await page.setInputFiles("#file", fix("plan-inner-walls.png"));
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#confirm").click();

      // step 2: scale from one wall, then confirm the walls
      await atStep(page, "Step 2: Confirm the walls");
      await page.locator("#set-scale").click();
      await tap(page, 0.2, 0.2);
      await tap(page, 0.6, 0.2);
      await page.locator("#scale-len").fill("20");
      await page.locator("#scale-ok").click();
      await expect(page.locator("#scale-status")).toContainText("Sizes are set from your real length");
      await tick(page, "#walls-ok");
      await page.locator("#confirm").click();

      // chakra screen: both chakras on, photo hidden, North picked and turned
      await atStep(page, "Step 3: Set North");
      await expect(page.locator("#chk16")).toBeChecked();
      await expect(page.locator("#chk12")).toBeChecked();
      await expect(page.getByTestId("map-image")).toHaveAttribute("display", "none");
      await expect(page.getByTestId("centre-marker")).toHaveCount(1);
      await tick(page, "#show-photo");
      await expect(page.getByTestId("map-image")).not.toHaveAttribute("display", "none");
      await untick(page, "#show-photo");
      await page.locator("#north").selectOption("90");
      expect((await saved(page)).rot.map).toBe(270);
      await page.locator('[data-turn="5"]').click();
      expect((await saved(page)).rot.map).toBe(275);
      await page.locator("#north").selectOption("0");
      expect((await saved(page)).rot).toEqual({ map: 0, c16: 0, c12: 0 });
      await page.locator("#confirm").click();

      // step 3: a room type, a bathroom, a stair that is then moved
      await atStep(page, "Step 4: Confirm the rooms");
      const room = page.locator('[data-testid="room-label"]').first();
      await room.click({ force: true });
      await tick(page, 'input[name="rt"][value="Bedroom"]');
      if (await page.locator("#open-intended-row").isVisible()) await tick(page, "#open-ok");
      await tick(page, "#rooms-ok");
      await page.locator('.sub[data-sub="3b"]').click();
      await room.click({ force: true });
      await tick(page, "#bath-on");
      await tick(page, "#baths-ok");
      await page.locator('.sub[data-sub="3c"]').click();
      await drag(page, 0.15, 0.15, 0.3, 0.3);
      const stair = (await saved(page)).stairs[0];
      await drag(page, 0.22, 0.22, 0.42, 0.42);
      await expect(page.locator("#struct-msg")).toContainText("Moved the selected stair.");
      let st = await saved(page);
      expect(st.stairs.length).toBe(1);
      movedOnly(stair, st.stairs[0]);
      await tick(page, "#stairs-ok");
      await page.locator("#confirm").click();

      // step 4: a verandah that is then moved
      await atStep(page, "Step 5: Add balcony");
      await drag(page, 0.03, 0.5, 0.18, 0.65);
      const area = (await saved(page)).outdoor[0];
      await drag(page, 0.1, 0.57, 0.2, 0.67);
      await expect(page.locator("#struct-msg")).toContainText("Moved the selected area.");
      st = await saved(page);
      expect(st.outdoor.length).toBe(1);
      movedOnly(area, st.outdoor[0]);
      await page.locator("#confirm").click();

      // step 5: centre, both chakras, bar charts, common area, rotation
      await atStep(page, "Step 6: See the result");
      await tick(page, "#centre-ok");
      await untick(page, "#chk12");
      await tick(page, "#chkCommon");
      await expect(page.locator("#common")).toContainText("Tick 16-zone and 12-zone");
      await tick(page, "#chk12");
      await expect(page.locator("#charts .bar-chart")).toHaveCount(2);
      await expect(page.locator("#charts .zone-list li")).toHaveCount(28);
      await expect(page.locator("#charts")).toContainText("sq ft");
      await expect(page.locator("#common label")).toHaveCount(3);
      const shapes = page.locator('[data-testid="common-shapes"] polygon');
      expect(await shapes.count()).toBeGreaterThan(0);
      for (let i = 0; i < 3; i++) await page.locator("#common input").nth(i).uncheck({ force: true });
      await expect(shapes).toHaveCount(0);
      for (let i = 0; i < 3; i++) await page.locator("#common input").nth(i).check({ force: true });
      expect(await shapes.count()).toBeGreaterThan(0);
      await page.locator('[data-turn="5"]').click();
      expect((await saved(page)).rot).toEqual({ map: 5, c16: 0, c12: 0 });
      // turning the map moves the centre, so it is confirmed again
      await tick(page, "#centre-ok");
      await page.locator("#confirm").click();
      await expect(page.locator("#results-ok")).toHaveText("Results confirmed.");

      // the work survives a reload
      await page.reload();
      await atStep(page, "Step 6: See the result");
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await expect(page.locator("#charts .bar-chart")).toHaveCount(2);

      // unticking the walls takes every later "done" mark off; confirming again brings the results back
      await page.locator('.dot[data-step="2"]').click();
      await untick(page, "#walls-ok");
      st = await saved(page);
      expect([st.done[1], st.done[2], st.done[3], st.done[4], st.done[5]]).toEqual([true, false, false, false, false]);
      await expect(page.locator('.dot[data-step="5"]')).toBeDisabled();
      await tick(page, "#walls-ok");
      await page.locator("#confirm").click();
      await page.locator("#confirm").click();
      await page.locator('.sub[data-sub="3a"]').click();
      if (await page.locator("#open-intended-row").isVisible()) await tick(page, "#open-ok");
      await tick(page, "#rooms-ok");
      await page.locator("#confirm").click();
      await page.locator("#confirm").click();
      await atStep(page, "Step 6: See the result");

      // start over
      page.on("dialog", d => d.accept());
      await page.locator("#start-over").click();
      await expect(page.locator("#intake-msg")).toContainText("Started again.");
      await atStep(page, "Step 1: Upload the drawing");
      await expect(page.getByTestId("map-image")).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test("a photo and a PDF are both turned into the plan picture", async ({ page }) => {
      await start(page);
      await page.setInputFiles("#photo", fix("plan-inner-walls.png"));
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      // a camera photo offers to be straightened: four taps, then the walls are read again
      await expect(page.locator("#straight")).toBeVisible();
      const cv = await page.locator("#straight-canvas").boundingBox();
      for (const [x, y] of [[0.02, 0.02], [0.98, 0.02], [0.98, 0.98], [0.02, 0.98]]) await page.mouse.click(cv.x + cv.width * x, cv.y + cv.height * y);
      await page.locator("#straight-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Photo made straight", { timeout: 20000 });
      expect((await saved(page)).walls.length).toBeGreaterThan(4);
      await start(page);
      await page.setInputFiles("#photo", fix("plan-inner-walls.png"));
      await expect(page.locator("#straight")).toBeVisible({ timeout: 20000 });
      await page.locator("#straight-skip").click();
      await expect(page.locator("#straight")).toBeHidden();
      await start(page);
      await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
      await page.reload();
      await page.setInputFiles("#pdf", fix("two-page.pdf"));
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 30000 });
      await expect(page.locator("#pdf-page option")).toHaveCount(2);
    });
  });
}
