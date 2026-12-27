// Project SUMV, version 0.2.14. Browser tests for audit A7: every clearing trigger names what it removes; the
// removed items equal the listed items; Undo restores what it cleared, or says it cannot (the picture cannot be
// restored once it is deleted or replaced). Fails on 0.2.10 (start over and remove everything did not list, and
// undo did not restore holes, scale, rotation or the confirmations).
const { test, expect } = require("./helpers");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");

async function openFull(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await page.evaluate(() => {
    const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
    const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
    st.step = 1; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };   // step 1 shows the remove and replace controls
    st.walls = [seg(40, 40, 360, 40), seg(360, 40, 360, 260), seg(360, 260, 40, 260), seg(40, 260, 40, 40)];
    st.rooms = { "200_150": { type: "Bedroom" } };
    st.holes = { "200_150": "hole" };
    st.stairs = [{ x0: 40, y0: 40, x1: 90, y1: 120, kind: "Lift", dir: "down", spiral: true }];
    st.outdoor = [{ x0: 300, y0: 200, x1: 380, y1: 260, type: "Shaft", covered: true }];
    st.leaveOut = { Shaft: false }; st.measured = true; st.perFt = 20; st.rot = { map: 30, c16: 10, c12: 0 };
    st.wallsOk = true; st.roomsOk = true; st.stairsOk = true; st.outdoorOk = true;
    localStorage.setItem("sumv.state.v020", JSON.stringify(st));
  });
  await page.reload();
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));
const DRAWN = ["walls", "rooms", "holes", "stairs", "outdoor", "perFt", "measured", "rot"];

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit A7 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("remove everything: the message lists what it removed; undo brings back what it cleared (the picture comes back too)", async ({ page }) => {
      await openFull(page);
      const before = await saved(page);
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="all"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Image and walls removed");
      const msg = await page.locator("#intake-msg").textContent();
      for (const label of ["drawn walls", "room types and bathrooms", "answers for closed loops", "stairs and lifts", "balconies, verandahs and other outdoor areas"]) {
        expect(msg, "lists " + label).toContain(label);
      }
      const after = await saved(page);
      expect(after.walls).toEqual([]);
      expect(after.stairs).toEqual([]);
      expect(after.outdoor).toEqual([]);
      // undo: walls, rooms, holes, stairs, outdoor, the scale, rotation and (since 0.5.0) the picture come back
      await page.locator("#undo2").click();
      await expect(page.locator("#intake-msg")).toContainText("Undone.");
      await expect(page.getByTestId("map-image")).toHaveCount(1);
      const back = await saved(page);
      for (const k of DRAWN.filter(k => k !== "measured" && k !== "perFt" && k !== "rot")) expect(back[k], "restored " + k).toEqual(before[k]);
      expect(back.perFt).toBe(20); expect(back.measured).toBe(true);
      expect(back.rot).toEqual({ map: 30, c16: 10, c12: 0 });
    });

    test("start over: the confirmation lists what it removes; undo brings back what it cleared", async ({ page }) => {
      await openFull(page);
      const before = await saved(page);
      let asked = "";
      page.once("dialog", d => { asked = d.message(); d.accept(); });
      await page.locator("#start-over").click();
      await expect.poll(() => asked).not.toBe("");
      // Start over clears the state after the picture is deleted from IndexedDB, which is asynchronous (slow on CI).
      // Wait for the app's own completion message (it is written only after the save) before reading the state.
      await expect(page.locator("#intake-msg")).toContainText("Started again.");
      for (const label of ["drawn walls", "stairs and lifts", "balconies, verandahs and other outdoor areas"]) {
        expect(asked, "confirm lists " + label).toContain(label);
      }
      const cleared = await saved(page);
      expect(cleared.walls).toEqual([]);
      expect(cleared.stairs).toEqual([]);
      await page.locator("#undo2").click();
      await expect(page.locator("#intake-msg")).toContainText("Undone.");
      await expect(page.getByTestId("map-image")).toHaveCount(1);
      const back = await saved(page);
      expect(back.walls).toEqual(before.walls);
      expect(back.stairs).toEqual(before.stairs);
      expect(back.outdoor).toEqual(before.outdoor);
      expect(back.holes).toEqual(before.holes);
      expect(back.perFt).toBe(20);
    });

    test("a new picture that restarts: undo restores the walls and the old picture", async ({ page }) => {
      await openFull(page);
      const before = await saved(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#replace-choice")).toBeVisible({ timeout: 15000 });
      await expect(page.locator("#replace-what")).toContainText("stairs and lifts");
      await page.locator('input[name="replace"][value="restart"]').check({ force: true });
      await page.locator("#replace-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Removed:", { timeout: 15000 });
      await page.locator("#undo2").click();
      await expect(page.locator("#intake-msg")).toContainText("Undone.");
      await expect(page.getByTestId("map-image")).toHaveCount(1);
      const back = await saved(page);
      expect(back.walls).toEqual(before.walls);
      expect(back.stairs).toEqual(before.stairs);
      expect(back.holes).toEqual(before.holes);
    });
  });
}
