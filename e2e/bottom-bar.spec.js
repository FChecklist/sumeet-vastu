// Project SUMV, version 0.6.2. Change CHG-SUMV-20261228-003. Date 2026-12-28.
// Purpose: on every step Back and Next are on the screen without scrolling, at the bottom, with nothing on them,
// and the drawing and the scrolling panel end above that bar, also on short phones and with large text.
const { test, expect } = require("./helpers");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");

async function barOk(page, what) {
  const h = page.viewportSize().height;
  for (const id of ["#back", "#confirm"]) {
    await expect(page.locator(id), what + ": " + id).toBeInViewport({ ratio: 1 });
  }
  const check = () => page.evaluate(() => {
    const box = s => document.querySelector(s).getBoundingClientRect();
    const free = id => {
      const b = document.querySelector(id), r = b.getBoundingClientRect();
      return [[0.5, 0.5], [0.15, 0.15], [0.85, 0.85]].every(([x, y]) => {
        const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
        return !!hit && (hit === b || b.contains(hit));
      });
    };
    const bar = box("#actions");
    return {
      bottom: bar.bottom, top: bar.top, free: free("#back") && free("#confirm"),
      above: ["#top", "#plan-pane", "#sheet-body", "#statusbar"].map(s => box(s)).filter(r => r.height > 0).every(r => r.bottom <= bar.top + 0.5),
      panel: box("#sheet-body").height
    };
  });
  const r = await check();
  expect(Math.abs(r.bottom - h), what + ": the bar is at the bottom of the screen").toBeLessThanOrEqual(1);
  expect(r.free, what + ": nothing lies on Back or Next").toBe(true);
  expect(r.above, what + ": everything else ends above the bar").toBe(true);
  expect(r.panel, what + ": the panel can still be used").toBeGreaterThanOrEqual(40);
  // the panel scrolled to its end: the last control is above the bar
  const last = await page.evaluate(() => {
    const body = document.getElementById("sheet-body"), was = body.scrollTop;
    body.scrollTop = body.scrollHeight;
    const shown = [...body.querySelectorAll("button, label, select, input, summary")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height > 2);
    const low = Math.max(0, ...shown.map(e => e.getBoundingClientRect().bottom));
    const end = body.getBoundingClientRect().bottom;
    body.scrollTop = was;
    return { low, end };
  });
  expect(last.low, what + ": the last control can be reached").toBeLessThanOrEqual(last.end + 1);
}

// Walks steps 1 to 6 and checks the bar on each screen.
async function walk(page, shots) {
  const look = async name => {
    await barOk(page, name);
    if (shots) await page.screenshot({ path: path.join(__dirname, "..", "screens", "bar-" + name + "-360x640.png") });
  };
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator("#back")).toBeDisabled();
  await expect(page.locator("#confirm")).toBeDisabled();
  await expect(page.locator("#confirm-why")).toContainText("Next is off");
  await look("1-start");
  await page.setInputFiles("#file", FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await look("1-added");
  await page.locator("#grow").click();
  await look("1-added-bigger-panel");
  await page.locator("#grow").click();
  await page.locator("#confirm").click();
  await look("2-walls");
  await page.locator("#walls-ok").check({ force: true });
  await page.locator("#confirm").click();
  await look("3-north");
  await page.locator("#confirm").click();
  await look("4-rooms");
  await page.locator("#open-ok").check({ force: true });
  await page.locator("#rooms-ok").check({ force: true });
  await page.locator('.sub[data-sub="3b"]').click();
  await look("4-bathrooms");
  await page.locator("#baths-ok").check({ force: true });
  await page.locator('.sub[data-sub="3c"]').click();
  await look("4-stairs");
  await page.locator("#stairs-ok").check({ force: true });
  await page.locator("#confirm").click();
  await look("5-balcony");
  await page.locator("#skip4").click();
  await expect(page.locator("#confirm")).toHaveText("Finish");
  await look("6-result");
  await page.locator("#centre-ok").check({ force: true });
  await page.locator("#confirm").click();
  await look("6-finished");
}

for (const [w, h] of [[360, 560], [360, 640], [390, 844], [480, 900]]) {
  test.describe(`bottom bar ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    test("Back and Next are on the screen on every step", async ({ page }) => {
      test.setTimeout(120000);
      await walk(page, w === 360 && h === 640);
    });
  });
}

// Shorter than any listed phone, as inside another app's browser; and the warning that saving failed.
test.describe("bottom bar with very little room", () => {
  test.use({ viewport: { width: 360, height: 420 }, isMobile: true, hasTouch: true });
  test("the bar stays when the screen is very short, and under the save warning", async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("#sample-btn").click();
    await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
    await barOk(page, "very short");
    await page.evaluate(() => {
      const b = document.getElementById("save-banner");
      b.hidden = false; b.textContent = "Test warning. ".repeat(6);
      window.dispatchEvent(new Event("resize"));
    });
    await barOk(page, "very short with warning");
  });
});
