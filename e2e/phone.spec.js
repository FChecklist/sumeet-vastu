// Project SUMV, version 0.3.1. The phone audit of 0.3.0, through the real buttons.
const { test, expect } = require("@playwright/test");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const KEY = "sumv.state.v020";
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

// A four-room plan with thick lines, tilted, drawn in the page and uploaded as an image.
async function uploadTilted(page, deg) {
  const data = await page.evaluate(d => {
    const c = document.createElement("canvas"); c.width = 800; c.height = 640;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 800, 640);
    g.translate(400, 320); g.rotate(d * Math.PI / 180); g.translate(-400, -320);
    g.lineWidth = 10; g.strokeStyle = "#000"; g.strokeRect(105, 105, 590, 430);
    g.beginPath(); g.moveTo(400, 105); g.lineTo(400, 535); g.moveTo(105, 320); g.lineTo(695, 320); g.stroke();
    return c.toDataURL("image/png").split(",")[1];
  }, deg);
  await page.setInputFiles("#file", { name: "tilted.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") });
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
}
async function fresh(page) {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`phone ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("a tilted plan gives four rooms, and adding a wall keeps the accepted walls", async ({ page }) => {
      await fresh(page);
      await uploadTilted(page, 6);
      await page.locator("#confirm").click();
      await expect(page.locator("#walls-found")).not.toContainText("Rooms closed");
      await page.locator("#walls-ok").check({ force: true });
      await expect(page.locator("#walls-found")).toContainText("Rooms closed: 4.");
      const n = (await saved(page)).walls.length;
      const box = await page.locator("#plan").boundingBox();
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.93);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.93, { steps: 5 });
      await page.mouse.up();
      const st = await saved(page);
      expect(st.walls.length).toBe(n + 1);
      expect(st.walls.filter(x => x.src === "suggested")).toEqual([]);
    });

    test("a tiny box does not stand for the house without the user saying so", async ({ page }) => {
      await fresh(page);
      await page.evaluate(k => {
        const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" });
        localStorage.setItem(k, JSON.stringify({ ui: 3, step: 3, done: { 1: true, 2: true }, wallsOk: true, openIntended: true,
          walls: [seg(40, 40, 360, 40), seg(360, 40, 360, 360), seg(60, 60, 100, 60), seg(100, 60, 100, 100), seg(100, 100, 60, 100), seg(60, 100, 60, 60)] }));
      }, KEY);
      await page.reload();
      await expect(page.locator("#open-msg")).toContainText("Only a small part of your walls");
      await expect(page.locator("#rooms-ok")).toBeDisabled();
      await expect(page.locator("#small-row")).toBeVisible();
    });

    test("no pull-to-refresh, a bigger panel on request, and the menu closes", async ({ page }) => {
      await fresh(page);
      expect(await page.evaluate(() => getComputedStyle(document.body).overscrollBehaviorY)).toBe("none");
      await uploadTilted(page, 0);
      const before = (await page.locator("#sheet-body").boundingBox()).height;
      await page.locator("#grow").click();
      expect((await page.locator("#sheet-body").boundingBox()).height).toBeGreaterThan(before + 80);
      page.once("dialog", d => d.dismiss());
      await page.locator("#menu-btn").click();
      await page.locator("#start-over").click();
      await expect(page.locator("#menu")).toBeHidden();
      await page.locator("#menu-btn").click();
      await page.locator("#step-name").click();
      await expect(page.locator("#menu")).toBeHidden();
    });
  });
}
