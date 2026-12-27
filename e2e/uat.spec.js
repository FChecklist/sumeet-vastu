// Project SUMV, version 0.5.0. Change CHG-SUMV-20261227-001. One test (or more) for each problem found in the user
// test of 0.4.0 (27 Dec 2026). Only drawings made for the tests are used.
const { test, expect } = require("./helpers");
const fs = require("fs");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const KEY = "sumv.state.v020";
const WORDS = path.join(__dirname, "fixtures", "plan-words.png");
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const shot = (page, name) => page.screenshot({ path: path.join(__dirname, "..", "screens", name + "-" + page.viewportSize().width + "x" + page.viewportSize().height + ".png") });

async function fresh(page) {
  await page.goto(URL.replace("index.html", "404.html"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL);
}
async function withPlan(page, file) {
  await fresh(page);
  await page.setInputFiles("#file", file || FIX);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
}
// Open the result screen for a plan picture with four made-up walls.
async function atResult(page, extra) {
  await withPlan(page);
  await page.evaluate(([k, more]) => {
    const st = JSON.parse(localStorage.getItem(k));
    st.walls = [[40, 40, 360, 40], [360, 40, 360, 300], [360, 300, 40, 300], [40, 300, 40, 40]].map(([x1, y1, x2, y2]) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" }));
    Object.assign(st, { step: 5, done: { 1: true, 2: true, 3: true, 4: true, 5: false }, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true }, more);
    localStorage.setItem(k, JSON.stringify(st));
  }, [KEY, extra || {}]);
  await page.reload();
  await expect(page.locator("#step-name")).toHaveText("Step 6: See the result");
}
async function drag(page, x0, y0, x1, y1) {
  const b = await page.locator("#plan").boundingBox();
  await page.mouse.move(b.x + b.width * x0, b.y + b.height * y0);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * x1, b.y + b.height * y1, { steps: 5 });
  await page.mouse.up();
}
// Pairs of zone names on the drawing whose boxes overlap.
const overlaps = page => page.evaluate(() => {
  const r = [...document.querySelectorAll('[data-testid="zone-names"] text')].map(t => t.getBoundingClientRect());
  let n = 0;
  r.forEach((a, i) => r.slice(i + 1).forEach(b => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3) n++; }));
  return { n, count: r.length, smallest: Math.min(...r.map(x => x.height)) };
});

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("1: room names in English and Hindi are not read as walls", async ({ page }) => {
  await withPlan(page, WORDS);
  await page.locator("#confirm").click();
  await shot(page, "u01-words");
  await page.locator("#walls-ok").check({ force: true });
  await expect(page.locator("#walls-found")).toContainText("Rooms closed: 4.");
  await expect(page.locator("#walls-found")).not.toContainText("do not join");
});

test("2: the result can be saved as a picture and a PDF, printed and shared", async ({ page }) => {
  await page.addInitScript(() => {
    window.__printed = 0; window.__shared = [];
    window.print = () => { window.__printed++; };
    navigator.canShare = d => !!d.files;
    navigator.share = async d => { window.__shared.push(d.files[0].name + ":" + d.files[0].size); };
  });
  const outside = [];
  page.on("request", r => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  await atResult(page);
  await expect(page.locator("#verdict")).toContainText("Bigger than usual (green):");
  await shot(page, "u02-result");
  for (const [id, name, magic] of [["#save-png", "sumeet-vastu-result.png", "\u0089PNG"], ["#save-pdf", "sumeet-vastu-result.pdf", "%PDF"]]) {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.locator(id).click()]);
    expect(dl.suggestedFilename()).toBe(name);
    const bytes = fs.readFileSync(await dl.path());
    expect(bytes.slice(0, 4).toString("latin1")).toBe(magic);
    expect(bytes.length).toBeGreaterThan(20000);
    fs.copyFileSync(await dl.path(), path.join(__dirname, "..", "screens", name));
  }
  await page.locator("#print-btn").click();
  await expect.poll(() => page.evaluate(() => window.__printed)).toBe(1);
  await expect(page.locator("#print-area img")).toHaveCount(2);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#app")).toBeHidden();
  await expect(page.locator("#print-area img").first()).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await page.locator("#share-btn").click();
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1);
  expect(outside).toEqual([]);
});

test("2: without a share sheet the user is told what to do", async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = undefined; });
  await atResult(page);
  await page.locator("#share-btn").click();
  await expect(page.locator("#keep-msg")).toContainText("Tap 'Save picture'", { timeout: 30000 });
});

test("3: Undo after 'Start again' brings back the picture and the screen", async ({ page }) => {
  await withPlan(page);
  await page.locator("#confirm").click();
  const before = await saved(page);
  page.once("dialog", d => d.accept());
  await page.locator("#start-over").click();
  await expect(page.locator("#intake-msg")).toContainText("Started again.");
  await expect(page.getByTestId("map-image")).toHaveCount(0);
  await page.locator("#undo2").click();
  await expect(page.getByTestId("map-image")).toHaveCount(1);
  await expect(page.locator("#step-name")).toHaveText("Step 2: Confirm the walls");
  expect((await saved(page)).walls).toEqual(before.walls);
  await page.reload();
  await expect(page.getByTestId("map-image")).toHaveCount(1);
});

test("4: a tapped outer wall replaces the found one and makes no extra rooms", async ({ page }) => {
  await fresh(page);
  await page.locator("#sample-btn").click();
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
  await page.locator("#confirm").click();
  await page.locator("#walls-ok").check({ force: true });
  await expect(page.locator("#walls-found")).toContainText("Rooms closed: 4.");
  await page.locator("#outline-btn").click();
  // the corners of the sample drawing, each tapped a few pixels off
  const corners = await page.evaluate(() => {
    const box = document.querySelector("#plan"), m = box.getScreenCTM(), img = document.querySelector('[data-testid="map-image"]');
    const x = +img.getAttribute("x"), y = +img.getAttribute("y"), k = +img.getAttribute("width") / 1000;
    return [[140, 110, -6, 5], [860, 110, 6, -5], [860, 650, -5, -6], [140, 650, 5, 6]].map(([px, py, dx, dy]) => {
      const q = new DOMPoint(x + px * k, y + py * k).matrixTransform(m);
      return [q.x + dx, q.y + dy];
    });
  });
  for (const [x, y] of corners) await page.mouse.click(x, y);
  await page.locator("#outline-ok").click();
  await expect(page.locator("#walls-found")).toContainText("Rooms closed: 4.");
  await expect(page.locator("#walls-found")).not.toContainText("do not join");
  await shot(page, "u04-outline");
});

test("5: Finish waits for 'Centre is right', and no internal notes are shown", async ({ page }) => {
  await atResult(page, { centreNote: "", lastCentre: { x: 10, y: 10 }, centreSig: "old" });
  await expect(page.locator("#confirm")).toBeDisabled();
  await expect(page.locator("#confirm-why")).toHaveText("Finish is off: tick 'Centre is right'.");
  await expect(page.locator("#centre-line")).toContainText("Your drawing changed, so the black dot moved.");
  const text = await page.evaluate(() => document.querySelector("#app").textContent + [...document.querySelectorAll("#app title")].map(t => t.textContent).join(""));
  expect(text).not.toMatch(/to confirm|owner|re-confirm|drawing width/i);
  await page.locator("#centre-ok").check({ force: true });
  await expect(page.locator("#centre-line")).not.toContainText("moved");
  await page.locator("#confirm").click();
  await expect(page.locator("#results-ok")).toHaveText("Results confirmed.");
});

test("8: zone names are large enough and do not overlap; Padas are explained", async ({ page }) => {
  await atResult(page);
  let o = await overlaps(page);
  expect(o.count).toBe(16);
  expect(o.n).toBe(0);
  expect(o.smallest).toBeGreaterThanOrEqual(11);
  await page.locator("#chk16").uncheck({ force: true });
  o = await overlaps(page);
  expect([o.count, o.n]).toEqual([12, 0]);
  await page.locator("#chk16").check({ force: true });
  await page.locator("#chkPadas").check({ force: true });
  await expect(page.locator("#padas-note")).toContainText("Padas are small equal parts");
  await expect(page.locator('[data-testid="pada-ring"] text').first()).toHaveAttribute("font-size", "14");
  await page.locator('.dot-look').click();
  o = await overlaps(page);
  expect([o.count, o.n]).toEqual([8, 0]);
  await shot(page, "u08-north");
});

test("9: a new PDF page or picture does not warn about walls the user never drew", async ({ page }) => {
  await withPlan(page);
  expect((await saved(page)).walls.length).toBeGreaterThan(0);
  await page.setInputFiles("#file", FIX);
  await expect(page.locator("#intake-msg")).toContainText("Walls suggested");
  await expect(page.locator("#replace-choice")).toBeHidden();
  await expect(page.locator("#intake-msg")).not.toContainText(/removed|replaced/i);
});

test("10: no old or wrong messages after the large-picture question, a cancelled outline, Undo or on Balcony", async ({ page }) => {
  await fresh(page);
  const noisy = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 2000; c.height = 1600;
    const g = c.getContext("2d"), d = g.createImageData(2000, 1600);
    for (let i = 0, s = 7; i < d.data.length; i += 4) { s = (s * 48271) % 2147483647; const v = 200 + s % 56; d.data[i] = v; d.data[i + 1] = 200 + (s >> 8) % 56; d.data[i + 2] = 200 + (s >> 16) % 56; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); g.fillStyle = "#000"; g.fillRect(300, 300, 1400, 12); g.fillRect(300, 1300, 1400, 12);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.setInputFiles("#file", { name: "large.png", mimeType: "image/png", buffer: Buffer.from(noisy, "base64") });
  await expect(page.locator("#big-choice")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("#confirm-why")).toHaveText("Next is off: answer the question above first.");

  await withPlan(page);
  await page.locator("#confirm").click();
  await page.locator("#outline-btn").click();
  await page.locator("#outline-cancel").click();
  await expect(page.locator("#now-text")).not.toContainText("Tap each corner");

  await page.evaluate(k => {
    const st = JSON.parse(localStorage.getItem(k));
    Object.assign(st, { step: 4, done: { 1: true, 2: true, 3: true }, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, openIntended: true, smallOk: true });
    localStorage.setItem(k, JSON.stringify(st));
  }, KEY);
  await page.reload();
  await expect(page.locator("#skip-why")).toBeHidden();
  await drag(page, 0.05, 0.45, 0.2, 0.6);
  await expect(page.locator("#skip-why")).toBeVisible();
  await page.locator("#undo2").click();
  await expect(page.locator("#skip-why")).toBeHidden();
  await expect(page.locator("#undo-note")).toContainText("Undone.");
  await expect(page.locator("#struct-msg")).toHaveText("");
});

test("11: a stair changed to Lift is called lift", async ({ page }) => {
  await withPlan(page);
  await page.evaluate(k => {
    const st = JSON.parse(localStorage.getItem(k));
    Object.assign(st, { step: 3, sub: "3c", done: { 1: true, 2: true }, wallsOk: true, openIntended: true, smallOk: true });
    localStorage.setItem(k, JSON.stringify(st));
  }, KEY);
  await page.reload();
  await drag(page, 0.3, 0.3, 0.5, 0.5);
  await expect(page.locator("#plan")).toContainText("stair 1");
  await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
  await expect(page.locator("#plan")).toContainText("lift 1");
  await expect(page.locator("#plan")).not.toContainText("stair 1");
  await page.locator("#undo2").click();
  await expect(page.locator("#plan")).toContainText("stair 1");
  await expect(page.locator("#struct-msg")).toHaveText("");
});

test.describe("6: small phone 360x640", () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test("the controls named on each step are on screen, with a plan big enough to use", async ({ page }) => {
    const whole = async (sel, name) => {
      await expect(page.locator(sel).first(), name + " " + sel).toBeInViewport({ ratio: 1 });
      // nothing lies over it
      const clear = await page.locator(sel).first().evaluate(el => {
        const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit && (el === hit || el.contains(hit) || (el.closest("label") || el).contains(hit));
      });
      expect(clear, name + " " + sel + " is not covered").toBe(true);
      await shot(page, "u06-" + name);
    };
    const planHeight = async () => (await page.locator("#plan-pane").boundingBox()).height;
    await fresh(page);
    for (const sel of ["label[for=photo]", "label[for=pdf]", "label[for=file]", "#confirm"]) await whole(sel, "start");
    await page.locator("#sample-btn").click();
    await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
    await page.locator("#confirm").click();
    for (const sel of ["#walls-ok", 'input[name="tool"][value="erase"] + span', "#confirm"]) await whole(sel, "walls");
    expect(await planHeight()).toBeGreaterThanOrEqual(150);
    await page.locator("#walls-ok").check({ force: true });
    await page.locator("#confirm").click();
    for (const sel of ["#north", '[data-turn="1"]']) await whole(sel, "north");
    await page.locator("#confirm").click();
    for (const sel of ['input[name="rt"][value="Other"]', "#rooms-ok"]) await whole(sel, "rooms");
    expect(await planHeight()).toBeGreaterThanOrEqual(130);
    await page.locator("#rooms-ok").check({ force: true });
    for (const sel of ["#bath-on", "#baths-ok"]) await whole(sel, "baths");
    await page.locator("#baths-ok").check({ force: true });
    await whole("#stairs-ok", "stairs");
    await page.locator("#stairs-ok").check({ force: true });
    await page.locator("#confirm").click();
    await whole("#skip4", "balcony");
    await page.locator("#skip4").click();
    await whole("#centre-ok", "result");
    await page.locator("#centre-ok").check({ force: true });
    for (const sel of ["#save-png", "#save-pdf", "#print-btn", "#share-btn"]) await whole(sel, "keep");
    await expect(page.locator("#now-text")).toBeInViewport({ ratio: 1 });
  });
});
