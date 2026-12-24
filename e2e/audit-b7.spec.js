// Project SUMV, version 0.2.14. Browser tests for audit B7 MJ-B7-1: the stair and area controls apply to the selected
// area after it is drawn. Each option is set after drawing and the saved value is asserted. Fails on 0.2.10.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");

// closed room, so step 3 stays confirmed
const CLOSED = [[40,40,360,40],[360,40,360,260],[360,260,40,260],[40,260,40,40]].map(([x1,y1,x2,y2])=>({a:{x:x1,y:y1},b:{x:x2,y:y2},src:"traced"}));
async function openWithPlan(page, state) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await page.evaluate(st => {
    const cur = JSON.parse(localStorage.getItem("sumv.state.v020"));
    Object.assign(cur, st);
    localStorage.setItem("sumv.state.v020", JSON.stringify(cur));
  }, state);
  await page.reload();
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));
async function dragOnPlan(page, x0, y0, x1, y1) {
  const box = await page.locator("#plan").boundingBox();
  await page.mouse.move(box.x + box.width * x0, box.y + box.height * y0);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * x1, box.y + box.height * y1, { steps: 6 });
  await page.mouse.up();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B7 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-B7-1: every stair control applies to the drawn stair", async ({ page }) => {
      await openWithPlan(page, { step: 3, done: { 1: true, 2: true, 3: false, 4: false, 5: false }, wallsOk: true, sub: "3c", stairs: [], outdoor: [] });
      await page.locator('.sub[data-sub="3c"]').click();
      await dragOnPlan(page, 0.1, 0.1, 0.25, 0.3);
      let st = await saved(page);
      expect(st.stairs.length).toBe(1);
      expect(st.stairs[0].kind).toBe("Stairs");
      // the drawn stair is selected: the controls show its values
      await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
      await expect(page.locator("#struct-msg")).toContainText("Changed the selected stair");
      st = await saved(page); expect(st.stairs[0].kind).toBe("Lift");
      await page.locator('input[name="sd"][value="down"]').check({ force: true });
      st = await saved(page); expect(st.stairs[0].dir).toBe("down");
      await page.locator('input[name="sd"][value="both"]').check({ force: true });
      st = await saved(page); expect(st.stairs[0].dir).toBe("both");
      await page.locator("#spiral").check({ force: true });
      st = await saved(page); expect(st.stairs[0].spiral).toBe(true);
      await page.locator('input[name="sk"][value="Stairs"]').check({ force: true });
      st = await saved(page); expect(st.stairs[0].kind).toBe("Stairs");
      // the label says what the controls change
      await expect(page.locator("#struct-target")).toContainText("selected stair");
    });

    test("MJ-B7-1: every area control applies to the drawn area; Covered too", async ({ page }) => {
      await openWithPlan(page, { step: 4, done: { 1: true, 2: true, 3: true, 4: false, 5: false }, wallsOk: true, walls: CLOSED, roomsOk: true, bathsOk: true, stairsOk: true, outdoor: [], stairs: [] });
      await dragOnPlan(page, 0.05, 0.6, 0.2, 0.8);
      let st = await saved(page);
      expect(st.outdoor.length).toBe(1);
      expect(st.outdoor[0].type).toBe("Verandah");
      for (const t of ["Balcony", "Terrace", "Courtyard", "Shaft", "Garage", "Open area", "Verandah"]) {
        await page.locator(`input[name="ot"][value="${t}"]`).check({ force: true });
        st = await saved(page);
        expect(st.outdoor[0].type).toBe(t);
      }
      await page.locator("#covered").check({ force: true });
      st = await saved(page); expect(st.outdoor[0].covered).toBe(true);
      await expect(page.locator("#struct-msg")).toContainText("Changed the selected area");
    });

    test("with nothing selected, the controls set the next area drawn, and the label says so", async ({ page }) => {
      await openWithPlan(page, { step: 4, done: { 1: true, 2: true, 3: true, 4: false, 5: false }, wallsOk: true, walls: CLOSED, roomsOk: true, bathsOk: true, stairsOk: true, outdoor: [], stairs: [] });
      await expect(page.locator("#struct-target")).toContainText("set the next stair or area");
      await page.locator('input[name="ot"][value="Shaft"]').check({ force: true });
      await dragOnPlan(page, 0.05, 0.6, 0.2, 0.8);
      const st = await saved(page);
      expect(st.outdoor[0].type).toBe("Shaft");
    });
    test("m-B7-1: on the white sheet Done is off with the picture reason, and says nothing is confirmed", async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => { localStorage.clear(); });
      await page.reload();
      await page.evaluate(() => {
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        localStorage.setItem("sumv.state.v020", JSON.stringify({ step: 5, img: null, done: { 1: true, 2: true, 3: true, 4: true, 5: false },
          walls: [seg(40, 40, 360, 40), seg(360, 40, 360, 260), seg(360, 260, 40, 260), seg(40, 260, 40, 40)], wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true }));
      });
      await page.reload();
      await expect(page.locator("#confirm")).toBeDisabled();
      await expect(page.locator("#confirm-why")).toContainText("Results need a plan picture");
      expect(await page.locator("#results-ok").textContent()).toBe("");
    });

    test("m-B7-2: step 5 with a picture and no walls says the results are not meaningful", async ({ page }) => {
      await openWithPlan(page, { step: 5, done: { 1: true, 2: true, 3: true, 4: true, 5: false }, walls: [], wallsOk: false, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true });
      await expect(page.locator("#results-why")).toContainText("No walls drawn");
    });

    test("m-B7-3: a refresh with a saved picture requests no /undefined", async ({ page }) => {
      await openWithPlan(page, { step: 1 });
      const urls = [];
      page.on("request", r => urls.push(r.url()));
      await page.reload();
      await page.waitForTimeout(1500);
      expect(urls.filter(u => /\/undefined$/.test(u))).toEqual([]);
    });
  });
}
