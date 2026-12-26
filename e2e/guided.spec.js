// Project SUMV, version 0.4.0. Change CHG-SUMV-20261226-001. Date 2026-12-26.
// Purpose: the guided screen as a user who makes mistakes meets it: the Next button and its reason, the preview,
// wrong files, the photo clarity warning, the practice drawing and 'Start again'. Real @playwright/test is used
// here (not helpers.js), so 'Use this' is tapped by the test itself.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));
const shot = (page, name) => page.screenshot({ path: path.join(__dirname, "..", "screens", name + "-" + page.viewportSize().width + ".png") });

// A generated drawing: clear, or blurred, darkened or turned. No real drawing is used.
async function generated(page, kind) {
  const data = await page.evaluate(k => {
    const c = document.createElement("canvas"); c.width = 800; c.height = 640;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 800, 640);
    if (k === "blurry") g.filter = "blur(7px)";
    if (k === "tilted") { g.translate(400, 320); g.rotate(25 * Math.PI / 180); g.scale(0.8, 0.8); g.translate(-400, -320); }
    g.lineWidth = 9; g.strokeStyle = "#000"; g.strokeRect(105, 105, 590, 430);
    g.beginPath(); g.moveTo(400, 105); g.lineTo(400, 535); g.moveTo(105, 320); g.lineTo(695, 320); g.stroke();
    if (k === "dark") { g.fillStyle = "rgba(0,0,0,0.75)"; g.fillRect(0, 0, 800, 640); }
    return c.toDataURL("image/png").split(",")[1];
  }, kind);
  return { name: kind + ".png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}
// Storage is cleared from a page with no app script, so nothing still loading can save it back.
async function fresh(page) {
  await page.goto(URL.replace("index.html", "404.html"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL);
}

for (const [w, h] of [[360, 740], [480, 800]]) {
  test.describe(`guided ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("Next is off with a reason until the step is complete; a preview comes first", async ({ page }) => {
      await fresh(page);
      await shot(page, "g01-step1");
      await expect(page.locator("#confirm")).toBeDisabled();
      await expect(page.locator("#confirm-why")).toContainText("add your drawing first");
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#preview")).toBeVisible({ timeout: 20000 });
      await expect(page.locator("#use-this")).toHaveText("Use this");
      await expect(page.locator("#choose-again")).toHaveText("Choose another");
      await expect(page.locator("#quality")).toBeHidden();
      await expect(page.locator("#confirm")).toBeDisabled();
      await expect(page.locator("#use-this")).toBeInViewport({ ratio: 1 });
      expect((await saved(page)).walls).toEqual([]);                       // nothing is changed yet
      await shot(page, "g02-preview");
      await page.locator("#use-this").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await expect(page.locator("#confirm")).toHaveText("Next: walls");
      await shot(page, "g03-added");
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("Step 2: Confirm the walls");
      await expect(page.locator("#confirm")).toBeDisabled();
      await expect(page.locator("#confirm-why")).toContainText("tick 'Walls match my plan'");
      await expect(page.locator('.dot[data-step="1"]')).toHaveClass(/done/);
      await shot(page, "g04-walls");
      await page.locator("#walls-ok").check({ force: true });
      await expect(page.locator("#confirm")).toHaveText("Next: set North");
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("Step 3: Set North");
      await shot(page, "g05-north");
      await page.locator("#confirm").click();
      await expect(page.locator("#step-name")).toHaveText("Step 4: Confirm the rooms");
      await expect(page.locator("#look-dot")).toHaveClass(/done/);
      await expect(page.locator("#confirm-why")).toContainText("Still to tick");
      await shot(page, "g06-rooms");
      // a done step can be tapped to go back
      await page.locator('.dot[data-step="1"]').click();
      await expect(page.locator("#step-name")).toHaveText("Step 1: Upload the drawing");
    });

    test("wrong, empty and broken files are explained in plain words", async ({ page }) => {
      await fresh(page);
      await page.setInputFiles("#file", { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
      await expect(page.locator("#intake-msg")).toContainText("not a photo, picture or PDF");
      await shot(page, "g07-wrong-type");
      await page.setInputFiles("#file", { name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
      await expect(page.locator("#intake-msg")).toContainText("could not be opened");
      await page.setInputFiles("#pdf", { name: "broken.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") });
      await expect(page.locator("#intake-msg")).toContainText("Could not read this file", { timeout: 30000 });
      await page.setInputFiles("#photo", { name: "empty.png", mimeType: "image/png", buffer: Buffer.alloc(0) });
      await expect(page.locator("#intake-msg")).toContainText("This file is empty");
      await expect(page.locator("#preview")).toBeHidden();
      await expect(page.locator("#confirm")).toBeDisabled();
    });

    for (const [kind, words] of [["blurry", "It is blurry"], ["dark", "It is too dark"], ["tilted", "turned too much"]]) {
      test(`a ${kind} photo gets a retake warning, and can still be used`, async ({ page }) => {
        await fresh(page);
        await page.setInputFiles("#photo", await generated(page, kind));
        await expect(page.locator("#quality")).toContainText("Photo not clear. Please retake.");
        await expect(page.locator("#quality")).toContainText(words);
        await expect(page.locator("#choose-again")).toHaveText("Retake");
        await expect(page.locator("#use-this")).toHaveText("Use it anyway");
        await expect(page.locator("#choose-again")).toHaveClass(/primary/);
        await expect(page.locator("#use-this")).not.toHaveClass(/primary/);
        await expect(page.locator("#confirm-why")).toContainText("tap 'Retake' or 'Use it anyway'");
        await expect(page.locator("#use-this")).toBeInViewport({ ratio: 1 });
        await shot(page, "g08-" + kind);
        const chooser = page.waitForEvent("filechooser");
        await page.locator("#choose-again").click();
        await chooser;
        await expect(page.locator("#preview")).toBeHidden();
        await page.setInputFiles("#file", await generated(page, kind));
        await page.locator("#use-this").click();
        await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      });
    }

    test("a clear generated photo gets no warning", async ({ page }) => {
      await fresh(page);
      await page.setInputFiles("#photo", await generated(page, "clear"));
      await expect(page.locator("#preview")).toBeVisible({ timeout: 20000 });
      await expect(page.locator("#quality")).toBeHidden();
      await expect(page.locator("#use-this")).toHaveText("Use this");
    });

    test("the sample drawing is labelled, gives rooms, and is easy to leave", async ({ page }) => {
      await fresh(page);
      await page.locator("#sample-btn").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await expect(page.locator("#sample-note")).toContainText("This is a sample drawing");
      await shot(page, "g09-sample");
      await page.locator("#confirm").click();
      await page.locator("#walls-ok").check({ force: true });
      await expect(page.locator("#walls-found")).toContainText("Rooms closed: 4.");
      await shot(page, "g10-sample-walls");
      // an own drawing replaces the sample without asking what to keep
      await page.locator('.dot[data-step="1"]').click();
      await page.setInputFiles("#file", FIX);
      await page.locator("#use-this").click();
      await expect(page.locator("#caption")).toContainText("plan-inner-walls", { timeout: 20000 });
      await expect(page.locator("#replace-choice")).toBeHidden();
      await expect(page.locator("#sample-note")).toBeHidden();
      expect((await saved(page)).sample).toBe(false);
    });

    test("'Use my own drawing' clears the sample", async ({ page }) => {
      await fresh(page);
      await page.locator("#sample-btn").click();
      await expect(page.locator("#sample-note")).toBeVisible();
      page.once("dialog", d => d.accept());
      await page.locator("#own-btn").click();
      await expect(page.locator("#sample-btn")).toBeVisible();
      await expect(page.getByTestId("map-image")).toHaveCount(0);
    });

    test("'Start again' asks first", async ({ page }) => {
      await fresh(page);
      await expect(page.locator("#start-over")).toBeHidden();
      await page.locator("#sample-btn").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      page.once("dialog", d => d.dismiss());
      await page.locator("#start-over").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1);
      page.once("dialog", d => d.accept());
      await page.locator("#start-over").click();
      await expect(page.locator("#intake-msg")).toContainText("Started again.");
      await expect(page.getByTestId("map-image")).toHaveCount(0);
    });

    test("thin black lines on white get no warning", async ({ page }) => {
      await fresh(page);
      const data = await page.evaluate(() => {
        const c = document.createElement("canvas"); c.width = 2000; c.height = 1600;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 2000, 1600);
        g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeRect(300, 300, 1400, 1000);
        g.beginPath(); g.moveTo(1000, 300); g.lineTo(1000, 1300); g.stroke();
        return c.toDataURL("image/png").split(",")[1];
      });
      await page.setInputFiles("#photo", { name: "thin.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") });
      await expect(page.locator("#preview")).toBeVisible({ timeout: 20000 });
      await expect(page.locator("#quality")).toBeHidden();
    });

    test("after the user's own change on the sample, a new file asks before anything is removed", async ({ page }) => {
      await fresh(page);
      await page.locator("#sample-btn").click();
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.locator("#confirm").click();
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.93);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.93, { steps: 5 });
      await page.mouse.up();
      const walls = (await saved(page)).walls.length;
      await page.locator('.dot[data-step="1"]').click();
      await page.setInputFiles("#file", FIX);
      await page.locator("#use-this").click();
      await expect(page.locator("#replace-choice")).toBeVisible();
      expect((await saved(page)).walls.length).toBe(walls);
    });

    test("refusing 'Start again' keeps the chosen file on screen", async ({ page }) => {
      await fresh(page);
      await page.setInputFiles("#file", FIX);
      await expect(page.locator("#preview")).toBeVisible({ timeout: 20000 });
      page.once("dialog", d => d.dismiss());
      await page.locator("#start-over").click();
      await expect(page.locator("#preview")).toBeVisible();
    });
  });
}
