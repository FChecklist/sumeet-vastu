/* Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25.
   Purpose: turn the private test pictures into raw pixels the same way the phone does (browser canvas,
   shrunk to the app's working size). Run once: node scoring/cache.js <private folder> <long side>.
   The private folder is outside the repository. Uses the installed Microsoft Edge or Chrome. */
const fs = require("fs"), path = require("path");
const { chromium } = require("@playwright/test");
(async () => {
  const dir = path.resolve(process.argv[2]), size = Number(process.argv[3] || 800);
  const cache = path.join(dir, "cache");
  fs.mkdirSync(cache, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.SUMV_BROWSER || "msedge" });
  const page = await browser.newPage();
  for (const f of fs.readdirSync(path.join(dir, "truth")).filter(f => f.endsWith(".json"))) {
    const truth = JSON.parse(fs.readFileSync(path.join(dir, "truth", f), "utf8"));
    const file = path.join(dir, truth.image);
    const type = /png$/i.test(file) ? "image/png" : "image/jpeg";
    const r = await page.evaluate(async ({ url, size }) => {
      const img = new Image(); img.src = url; await img.decode();
      const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let s = "";
      for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode.apply(null, d.subarray(i, i + 32768));
      return { w: c.width, h: c.height, fullW: img.naturalWidth, b64: btoa(s) };
    }, { url: "data:" + type + ";base64," + fs.readFileSync(file).toString("base64"), size });
    const name = f.slice(0, -5) + "-" + size;
    fs.writeFileSync(path.join(cache, name + ".rgba"), Buffer.from(r.b64, "base64"));
    // scale: working pixels to the truth file's pixels
    fs.writeFileSync(path.join(cache, name + ".json"), JSON.stringify({ w: r.w, h: r.h, scale: truth.image_size[0] / r.w }));
    console.log(name, r.w + "x" + r.h);
  }
  await browser.close();
})();
