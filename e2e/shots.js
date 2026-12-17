// Project SUMV, version 0.1.4. Screenshot helper: bar charts at 360, 390, 480 and a laptop width.
const { chromium } = require("@playwright/test");
const path = require("path");
const OUT = process.env.SHOT_DIR;
(async () => {
  const browser = await chromium.launch();
  for (const [name, w, h] of [["360x740", 360, 740], ["390x844", 390, 844], ["480x800", 480, 800], ["laptop-1280x800", 1280, 800]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(process.env.SUMV_URL);
    await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
    await page.evaluate(() => document.getElementById("ok-plan").click());
    await page.locator("#chk16").check({ force: true });
    await page.locator("#chk12").check({ force: true });
    await page.locator("#chkCommon").check({ force: true });
    await page.locator("#charts").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, `charts-${name}.png`), fullPage: false });
    await page.close();
  }
  await browser.close();
  console.log("shots done");
})();
