// Project SUMV, version 0.2.14. Browser tests for audit A3: the nested-loop answer (M3 and the radio),
// a layer turn keeps the centre (minor), and a pending slider save is flushed when the page is left (minor).
const { test, expect } = require("@playwright/test");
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

    test("a layer turn keeps 'Centre is right'; a map turn drops it", async ({ page }) => {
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
      await page.locator('input[name="layer"][value="c16"]').check({ force: true });
      await expect(page.locator('input[name="layer"][value="c16"]')).toBeChecked();
      await page.locator("#rot").fill("90");
      await expect(page.locator("#centre-ok")).toBeChecked();
      await expect(page.locator("#centre-line")).toContainText("(confirmed)");
      await page.evaluate(() => document.querySelector('input[name="layer"][value="map"]').click());
      await page.locator("#rot").fill("45");
      await expect(page.locator("#centre-ok")).not.toBeChecked();
    });

    test("a slider move that is still waiting is saved when the page is left", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 5; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.locator('input[name="layer"][value="map"]').check({ force: true });
      // an input event without the change event: the save is still waiting 200 ms
      await page.evaluate(() => { const r = document.getElementById("rot"); r.value = "77"; r.dispatchEvent(new Event("input")); window.dispatchEvent(new Event("pagehide")); });
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).rot.map);
      expect(saved).toBe(77);
    });
  });
}
