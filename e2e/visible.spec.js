// Project SUMV, version 0.4.0. Change CHG-SUMV-20261226-001. Date 2026-12-26.
// Purpose: on every step, what 'What to do now' names is fully on screen without scrolling, and nothing lies on it.
const { test, expect } = require("./helpers");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const shot = (page, name) => page.screenshot({ path: path.join(__dirname, "..", "screens", name + "-" + page.viewportSize().width + ".png") });

// Each control is inside the screen, unscrolled, and is what a finger would hit at its middle and near its edges.
async function onScreen(page, what, selectors) {
  expect(await page.locator("#sheet-body").evaluate(e => e.scrollTop), what + ": not scrolled").toBe(0);
  for (const sel of selectors) {
    const all = page.locator(sel);
    await expect(all.first(), what + ": " + sel).toBeVisible();
    for (const el of await all.all()) {
      await expect(el, what + ": " + sel).toBeInViewport({ ratio: 0.99 });
      const free = await el.evaluate(node => {
        const r = node.getBoundingClientRect();
        return [[0.5, 0.5], [0.15, 0.15], [0.85, 0.85]].every(([fx, fy]) => {
          const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
          return !!hit && (node === hit || node.contains(hit));
        });
      });
      expect(free, what + ": " + sel + " is not covered or cut off").toBe(true);
    }
  }
}
const row = id => `label:has(> ${id})`;

for (const [w, h] of [[360, 740], [480, 800]]) {
  test.describe(`action on screen ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("every step shows what it asks for, from upload to result", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto(URL);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await onScreen(page, "upload", [".startbtns label", "#sample-btn"]);
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await onScreen(page, "added", ["#confirm"]);
      await page.locator("#confirm").click();
      await onScreen(page, "walls", [".step[data-for='2'] .chip", row("#walls-ok"), "#confirm-why"]);
      await shot(page, "v2-walls");
      await page.locator("#walls-ok").check({ force: true });
      await page.locator("#confirm").click();
      await onScreen(page, "north", ["#north", ".turns button", "#confirm"]);
      await shot(page, "v3-north");
      await page.locator("#confirm").click();
      // this drawing has a gap, so the tick that answers it is asked for first
      await onScreen(page, "rooms with a gap", [".sub", row("#open-ok")]);
      await shot(page, "v4-rooms-gap");
      await page.locator("#open-ok").check({ force: true });
      await onScreen(page, "rooms", [".sub", "#room-type-radios label", row("#rooms-ok")]);
      await shot(page, "v4-rooms");
      await page.locator("#rooms-ok").check({ force: true });
      await page.locator('.sub[data-sub="3b"]').click();
      await onScreen(page, "bathrooms", [".sub", row("#bath-on"), row("#baths-ok")]);
      await page.locator('[data-testid="room-label"]').first().click({ force: true });
      await page.locator("#bath-on").check({ force: true });
      await onScreen(page, "bathroom type", [row("#bath-on"), "#bath-mode label", row("#baths-ok")]);
      await shot(page, "v4-bathrooms");
      await page.locator("#baths-ok").check({ force: true });
      await page.locator('.sub[data-sub="3c"]').click();
      await onScreen(page, "stairs", [".sub", row("#stairs-ok")]);
      await page.locator("#stairs-ok").check({ force: true });
      await onScreen(page, "rooms all ticked", ["#confirm"]);
      await page.locator("#confirm").click();
      await onScreen(page, "balcony", ["#skip4"]);
      await shot(page, "v5-balcony");
      await page.locator("#skip4").click();
      await onScreen(page, "result", [row("#centre-ok"), "#confirm"]);
      await shot(page, "v6-result");
    });

    test("setting the scale and tapping the outer wall show their own buttons", async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.locator("#sample-btn").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#confirm").click();
      await onScreen(page, "sample walls", [".step[data-for='2'] .chip", row("#walls-ok")]);
      await page.locator("#set-scale").click();
      await onScreen(page, "scale", ["#scale-len", "#scale-ok", "#scale-cancel"]);
      await page.locator("#scale-cancel").click();
      await page.locator("#outline-btn").click();
      await onScreen(page, "outline", ["#outline-cancel", "#outline-ok"]);
    });

    test("the question about what was drawn is on screen", async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.setInputFiles("#file", FIX);
      await onScreen(page, "replace question", ["#replace-ok", "#replace-cancel"]);
    });
  });
}
