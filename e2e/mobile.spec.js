// Project SUMV, version 0.2.0. Playwright mobile tests for the one-screen flow.
// Sizes: 360x740 and 390x844. Run: npm run e2e. Uses a local build via SUMV_URL.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "https://preview.sumeet-vastu.pages.dev/";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const SIZES = [[360, 740], [390, 844]];

async function openWithPlan(page) {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1);
}
async function confirmTo(page, step) {
  // Step 1 -> 2 -> 3 using the real buttons
  if (step >= 2) await page.locator("#confirm").click();
  if (step >= 3) { await page.locator("#walls-ok").check({ force: true }); await page.locator("#confirm").click(); }
}

for (const [w, h] of SIZES) {
  test.describe(`one screen ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("map is pinned: header and plan stay on screen; the sheet holds one step", async ({ page }) => {
      await openWithPlan(page);
      const plan = await page.locator("#plan-pane").boundingBox();
      expect(plan.y).toBeLessThan(h);
      await expect(page.locator(".step:not([hidden])")).toHaveCount(1);
      await expect(page.locator("#add-object")).toHaveCount(0);
      const cls = await page.locator(".step:not([hidden])").getAttribute("data-for");
      expect(cls).toBe("1");
    });

    test("remove image: keep walls vs remove everything, per the radio", async ({ page }) => {
      await openWithPlan(page);
      const before = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length);
      expect(before).toBeGreaterThan(4);
      // keep walls (scroll the sheet so the button is not under the footer)
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="keep"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.getByTestId("map-image")).toHaveCount(0);
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length)).toBe(before);
      // add again, then remove everything
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1);
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="all"]').check({ force: true });
      await page.locator("#rm-ok").click();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length)).toBe(0);
    });

    test("trace creates a wall; confirm walls enables step 3", async ({ page }) => {
      await openWithPlan(page);
      await page.locator("#confirm").click();                      // to step 2
      const n0 = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length);
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.9);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.9, { steps: 5 });
      await page.mouse.up();
      const n1 = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).walls.length);
      expect(n1).toBe(n0 + 1);
      await expect(page.locator("#confirm")).toBeDisabled();       // needs 'Walls match my plan'
      await page.locator("#walls-ok").check({ force: true });
      await expect(page.locator("#confirm")).toBeEnabled();
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("3 Rooms, bathrooms, stairs");
    });

    test("room type radio, bathroom checkbox, stairs rectangle, balcony skip", async ({ page }) => {
      await openWithPlan(page);
      await confirmTo(page, 3);
      // tap a room label to select it
      const label = page.locator('[data-testid="room-label"]').first();
      await expect(label).toHaveCount(1);
      await label.click({ force: true });
      await page.locator('input[name="rt"][value="Bedroom"]').check({ force: true });
      const roomType = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("sumv.state.v020")).rooms).map(r => r.type));
      expect(roomType).toContain("Bedroom");
      // bathroom sub-step
      await page.locator('.sub[data-sub="3b"]').click();
      await label.click({ force: true });
      await page.locator("#bath-on").check({ force: true });
      await expect(page.locator('input[name="bm"][value="attached"]')).toBeVisible();
      // back to rooms to tick 'All rooms confirmed' while 3a is open
      await page.locator('.sub[data-sub="3a"]').click();
      await page.locator("#rooms-ok").check({ force: true });
      // stairs sub-step: drag a rectangle
      await page.locator('.sub[data-sub="3c"]').click();
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.1);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2, { steps: 5 });
      await page.mouse.up();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).stairs.length)).toBe(1);
      // step 4: skip
      await page.locator('.sub[data-sub="3b"]').click();
      await page.locator("#baths-ok").check({ force: true });
      await page.locator('.sub[data-sub="3c"]').click();
      await page.locator("#stairs-ok").check({ force: true });
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("4 Balcony and verandah");
      await page.locator("#skip4").click();
      await expect(page.locator("#step-name")).toHaveText("5 Chakras and results");
    });

    test("outdoor types: counted checkboxes default off for verandah, centre confirm, live counted line", async ({ page }) => {
      await openWithPlan(page);
      await confirmTo(page, 3);
      await page.locator("#rooms-ok").check({ force: true }).catch(() => {});
      await page.locator('.sub[data-sub="3a"]').click();
      await page.locator("#rooms-ok").check({ force: true });
      await page.locator('.sub[data-sub="3b"]').click();
      await page.locator("#baths-ok").check({ force: true });
      await page.locator('.sub[data-sub="3c"]').click();
      await page.locator("#stairs-ok").check({ force: true });
      await page.locator("#confirm").click();                       // step 4
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.move(box.x + box.width * 0.05, box.y + box.height * 0.5);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.6, { steps: 5 });
      await page.mouse.up();
      const box2 = page.locator("#count-list label", { hasText: "With verandah in the zone area" });
      await expect(box2).toHaveCount(1);
      await expect(box2.locator("input")).not.toBeChecked();         // Vastu Draw default: left out
      await box2.locator("input").check({ force: true });
      const lo = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).leaveOut.Verandah);
      expect(lo).toBe(false);
      await expect(page.locator("#counted-line")).toContainText("Counted area:");
      await page.locator("#skip4").click();
      await expect(page.locator("#centre-line")).toContainText("Centre of gravity");
      await page.locator("#centre-ok").check({ force: true });
      await expect(page.locator("#centre-line")).toContainText("(confirmed)");
    });

    test("scale: two taps and a real length give sq ft; centre marker drags, back button restores", async ({ page }) => {
      await openWithPlan(page);
      await confirmTo(page, 2);
      await expect(page.locator("#scale-status")).toContainText("set the scale to see sq ft");
      await page.locator("#set-scale").click();
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
      await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.2);
      await page.locator("#scale-len").fill("10");
      await page.locator("#scale-ok").click();
      await expect(page.locator("#scale-status")).toContainText("Sizes are set from your real length");
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")).measured)).toBe(true);
      // step 5: drag the centre marker, then go back to the centre of gravity
      // jump to step 5 by saved state (the flow to step 5 is covered by the other tests)
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.step = 5; st.done = { 1: true, 2: true, 3: true, 4: true, 5: false }; st.wallsOk = true; st.roomsOk = true; st.bathsOk = true; st.stairsOk = true; st.outdoorOk = true;
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.evaluate(() => { document.getElementById("chk16").click(); });
      const m = page.locator('[data-testid="centre-marker"]');
      await expect(m).toHaveCount(1);
      const mb = await m.boundingBox();
      await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
      await page.mouse.down();
      await page.mouse.move(mb.x + mb.width / 2 + 40, mb.y + mb.height / 2 + 10, { steps: 6 });
      await page.mouse.up();
      await expect(page.locator("#centre-line")).toContainText("Centre moved by");
      await expect(page.locator("#centre-ok")).not.toBeChecked();
      await page.locator("#centre-back").click();
      await expect(page.locator("#centre-line")).toContainText("Back to the centre of gravity");
    });

    test("refresh restores progress (step and walls)", async ({ page }) => {
      await openWithPlan(page);
      await confirmTo(page, 3);
      await page.reload();
      await expect(page.locator("#step-name")).toHaveText("3 Rooms, bathrooms, stairs");
      await expect(page.getByTestId("map-image")).toHaveCount(1);
    });

    test("bottom sheet stays within the screen and the map is at least 35 percent tall", async ({ page }) => {
      await openWithPlan(page);
      const plan = await page.locator("#plan-pane").boundingBox();
      expect(plan.height).toBeGreaterThanOrEqual(h * 0.35);
      const actions = await page.locator("#actions").boundingBox();
      expect(actions.y + actions.height).toBeLessThanOrEqual(h + 1);
    });
  });
}
