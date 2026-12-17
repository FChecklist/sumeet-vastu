// Project SUMV, version 0.2.10. Browser tests for audit B6: MJ-B6-1 (open walls with no closed room) and
// MJ-B6-2 (results on a white sheet). Each fails on 0.2.9.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B6 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ-B6-1: an open U with no closed room says so; the intended tick is not offered", async ({ page }) => {
      await openFresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(() => {
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 3; st.done = { 1: true, 2: true, 3: false, 4: false, 5: false };
        // an open U: three walls, no closed room
        st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 260), seg(360, 260, 40, 260)]; st.wallsOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#open-msg")).toContainText("No closed room yet");
      await expect(page.locator("#open-msg")).not.toContainText("intended");
      await expect(page.locator("#open-intended-row")).toBeHidden();
      await expect(page.locator("#rooms-ok")).toBeDisabled();
    });

    test("MJ-B6-2: on a white sheet, step 5 says results need a picture and the chips are off", async ({ page }) => {
      await openFresh(page);
      await page.evaluate(() => {
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        const st = JSON.parse(localStorage.getItem("sumv.state.v020") || "{}");
        st.step = 5; st.img = null; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };
        st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 260), seg(360, 260, 40, 260), seg(40, 260, 40, 40)];
        st.wallsOk = true; st.roomsOk = true; st.bathsOk = true; st.stairsOk = true; st.outdoorOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await expect(page.locator("#results-why")).toContainText("Results need a plan picture");
      await expect(page.locator("#chk16")).toBeDisabled();
      await expect(page.locator("#chk12")).toBeDisabled();
      await expect(page.locator("#chkCommon")).toBeDisabled();
      await page.locator("#confirm").click();
      await expect(page.locator("#results-ok")).toContainText("Results confirmed.");
    });
  });
}
