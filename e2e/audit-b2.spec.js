// Project SUMV, version 0.2.13. Tests for audit B2 (MJ1 to MJ4). Each one fails before the fix.
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
async function answerReplaceIfAsked(page) {
  if (await page.locator("#replace-choice").isVisible()) {
    await page.locator('input[name="replace"][value="keep"]').check({ force: true });
    await page.locator("#replace-ok").click();
  }
}
const PDF3 = path.join(__dirname, "fixtures", "three-page.pdf");

const idbPictureExists = page => page.evaluate(() => new Promise((res, rej) => {
  const r = indexedDB.open("sumv", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onerror = () => rej(r.error);
  r.onsuccess = () => {
    const db = r.result;
    const g = db.transaction("kv", "readonly").objectStore("kv").get("plan-image");
    g.onsuccess = () => { db.close(); res(!!g.result); };
    g.onerror = () => { db.close(); rej(g.error); };
  };
}));

async function openFresh(page) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
}
async function uploadAndWait(page, file) {
  await page.setInputFiles("#file", file);
  await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B2 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("MJ1: removing the picture really deletes it from IndexedDB", async ({ page }) => {
      await openFresh(page);
      await uploadAndWait(page, FIX);
      expect(await idbPictureExists(page)).toBe(true);
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="all"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Image and walls removed");
      expect(await idbPictureExists(page)).toBe(false);
    });

    test("MJ2: an oversize picture asks: keep for this visit, or shrink (default), and says what was done", async ({ page }) => {
      await openFresh(page);
      const zlib = require("zlib");
      const W = 1500, H = 1500, raw = Buffer.alloc((W * 3 + 1) * H);
      for (let i = 0; i < raw.length; i++) raw[i] = Math.floor(Math.random() * 256);
      for (let y = 0; y < H; y++) raw[y * (W * 3 + 1)] = 0;
      const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
      const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
      const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
      const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
      const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
      await page.setInputFiles("#file", { name: "big.png", mimeType: "image/png", buffer: png });
      await expect(page.locator('input[name="big"][value="shrink"]')).toBeChecked({ timeout: 20000 });
      await expect(page.locator('input[name="big"][value="keep"]')).toBeVisible();
      await page.locator("#big-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Shrunk to 2000 px");
      await expect(page.getByTestId("map-image")).toHaveCount(1);
    });

    test("MJ3: a 3-page PDF: pages 2 and 3 render; a corrupt page shows an error; the picker hides for a photo", async ({ page }) => {
      await openFresh(page);
      await uploadAndWait(page, PDF3);
      await expect(page.locator("#pdf-picker")).toBeVisible();
      await page.locator("#pdf-page").selectOption("2");
      await answerReplaceIfAsked(page);                      // walls exist: the page change asks first (B5)
      await expect(page.locator("#caption")).toContainText(" p2");
      await page.locator("#pdf-page").selectOption("3");                  // page 3 of the fixture cannot be read
      await answerReplaceIfAsked(page);
      await expect(page.locator("#intake-msg")).toContainText("This page could not be shown", { timeout: 15000 });
      await uploadAndWait(page, FIX);
      await expect(page.locator("#pdf-picker")).toBeHidden();
    });

    test("MJ4: 'Remove everything' resets rooms, bathrooms, stairs, outdoor areas and their confirmations", async ({ page }) => {
      await openFresh(page);
      await uploadAndWait(page, FIX);
      await page.evaluate(() => {
        const st = JSON.parse(localStorage.getItem("sumv.state.v020"));
        st.wallsOk = true; st.roomsOk = true; st.bathsOk = true; st.stairsOk = true; st.outdoorOk = true;
        st.rooms = { "1_1": { type: "Bedroom" } }; st.stairs = [{ x0: 1, y0: 1, x1: 5, y1: 5, kind: "Stairs" }];
        st.outdoor = [{ x0: 1, y0: 1, x1: 5, y1: 5, type: "Verandah" }];
        st.done = { 1: true, 2: true, 3: true, 4: true, 5: false };
        localStorage.setItem("sumv.state.v020", JSON.stringify(st));
      });
      await page.reload();
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator('input[name="rm"][value="all"]').check({ force: true });
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Image and walls removed");
      const st = await page.evaluate(() => JSON.parse(localStorage.getItem("sumv.state.v020")));
      expect(st.rooms).toEqual({});
      expect(st.bathsOk).toBe(false);
      expect(st.stairs).toEqual([]);
      expect(st.outdoor).toEqual([]);
      expect(st.roomsOk).toBe(false);
      expect(st.stairsOk).toBe(false);
      expect(st.outdoorOk).toBe(false);
      expect(st.done[3]).toBe(false);
      expect(st.done[4]).toBe(false);
    });
  });
}
