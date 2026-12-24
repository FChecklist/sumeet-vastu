// Project SUMV, version 0.2.13. Browser tests for audit A2 items: centre after a map turn (M4), open walls (M2),
// the visit-only notice (minor), and square feet in the bar summaries once the scale is set (minor).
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
for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit A2 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("M4: a map turn after 'Centre is right' un-confirms the centre", async ({ page }) => {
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
      await expect(page.locator("#centre-line")).toContainText("Centre of gravity");
      await page.locator("#centre-ok").check({ force: true });
      await expect(page.locator("#centre-line")).toContainText("(confirmed)");
      // turn the MAP (the radio 'Map' is the default layer)
      await page.locator('input[name="layer"][value="map"]').check({ force: true });
      await page.locator("#rot").fill("90");
      await expect(page.locator("#centre-ok")).not.toBeChecked();
      await expect(page.locator("#centre-line")).toContainText("(not confirmed)");
    });

    test("M2: open walls show red end markers, a message, and block 'All rooms confirmed' until intended", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        // a U shape: three walls, no closing wall (the picture stays, so the markers are drawn)
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 3; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false };
        st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 360), seg(360, 360, 40, 360)]; st.wallsOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#open-msg")).toContainText("No closed room yet");   // zero rooms is the real reason (B6)
      await expect(page.locator('[data-testid="open-end"]')).toHaveCount(2);
      await expect(page.locator("#rooms-ok")).toBeDisabled();
      await expect(page.locator("#open-intended-row")).toBeHidden();              // no room yet: the intended tick is not offered
      await expect(page.locator("#rooms-ok")).toBeDisabled();          // still no room: zero rooms blocks it
    });

    test("visit-only picture: the next visit says it is gone", async ({ page }) => {
      await openFresh(page);
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020") || "{}");
        st.imgVisitLost = { name: "plan.png" };
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#intake-msg")).toContainText("was for this visit only");
    });

    test("after the scale is set, the bar summary is in sq ft", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#confirm").click();
      await page.locator("#set-scale").click();
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
      await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.2);
      await page.locator("#scale-len").fill("10");
      await page.locator("#scale-ok").click();
      await expect(page.locator("#scale-status")).toContainText("real length");
      await page.locator("#walls-ok").check({ force: true });
      await page.locator("#confirm").click();
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        // closed room, so steps 3 and 4 stay confirmed
        st.walls = [[40,40,360,40],[360,40,360,260],[360,260,40,260],[40,260,40,40]].map(([x1,y1,x2,y2])=>({a:{x:x1,y:y1},b:{x:x2,y:y2},src:"traced"}));
        st.step = 5; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };
        st.roomsOk = true; st.bathsOk = true; st.stairsOk = true; st.outdoorOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.locator("#chk16").check({ force: true });
      await expect(page.locator("#charts .bar-chart p").first()).toContainText("sq ft");
    });
  });
}
