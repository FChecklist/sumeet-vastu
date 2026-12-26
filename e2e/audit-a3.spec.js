// Project SUMV, version 0.2.14. Browser tests for audit A3: the nested-loop answer (M3 and the radio),
// a layer turn keeps the centre (minor), and a pending slider save is flushed when the page is left (minor).
const { test, expect } = require("./helpers");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}
const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit A3 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("M3: a closed loop inside a room: the 'Hole' answer is asked, and it is kept per loop", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        // an outline 40..360 with a closed 100 x 100 loop inside it
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 3; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false };
        st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 360), seg(360, 360, 40, 360), seg(40, 360, 40, 40),
                    seg(150, 150, 250, 150), seg(250, 150, 250, 250), seg(250, 250, 150, 250), seg(150, 250, 150, 150)];
        st.wallsOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      // tap the inner room's label to select it
      const inner = page.locator('[data-testid="room-label"]').filter({ hasText: /^2/ }).first();
      await expect(inner).toHaveCount(1);
      await inner.click({ force: true });
      await expect(page.locator("#nested-choice")).toBeVisible();
      await page.locator('input[name="nest"][value="hole"]').check({ force: true });
      const holes = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).holes);
      expect(Object.values(holes)).toContain("hole");
    });

    test("turning the drawing to North drops 'Centre is right'", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        // closed room, so steps 3 and 4 stay confirmed
        st.walls = [[40,40,360,40],[360,40,360,260],[360,260,40,260],[40,260,40,40]].map(([x1,y1,x2,y2])=>({a:{x:x1,y:y1},b:{x:x2,y:y2},src:"traced"}));
        st.step = 5; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };
        st.wallsOk = true; st.roomsOk = true; st.bathsOk = true; st.stairsOk = true; st.outdoorOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.locator("#centre-ok").check({ force: true });
      await expect(page.locator("#centre-line")).toContainText("(confirmed)");
      await page.locator("#north").selectOption("45");
      await expect(page.locator("#centre-ok")).not.toBeChecked();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).rot)).toEqual({ map: 315, c16: 0, c12: 0 });
    });

    test("a plan saved by an older version opens: equal chakra turns become a drawing turn", async ({ page }) => {
      await openFresh(page);
      await page.evaluate(() => {
        const walls = [[40,40,360,40],[360,40,360,260],[360,260,40,260],[40,260,40,40]].map(([x1,y1,x2,y2])=>({a:{x:x1,y:y1},b:{x:x2,y:y2},src:"traced"}));
        localStorage.setItem("sumv.state.v020", JSON.stringify({ step: 2, done: { 1: true }, walls, rot: { map: 0, c16: 30, c12: 30 }, show: { c16: false, c12: false } }));
      });
      await page.reload();
      await expect(page.locator("#step-name")).toHaveText("Step 2: Confirm the walls");
      await page.locator("#walls-ok").check({ force: true });
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("Step 3: Set North");
      await expect(page.locator("#chk16")).toBeChecked();
      await expect(page.locator("#chk12")).toBeChecked();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).rot)).toEqual({ map: 330, c16: 0, c12: 0 });
    });
  });
}
