// Project SUMV, version 0.1.3. Playwright tests for the one-page layout.
// Sizes: 360x740 (side pane), 390x844 (phone), 480x800 (wide side pane). Run: npm run e2e (not run in this session).
const { test, expect } = require("@playwright/test");
const path = require("path");
const URL = process.env.SUMV_URL || "https://preview.sumeet-vastu.pages.dev/";
const SIZES = [[360, 740], [390, 844], [480, 800]];

for (const [w, h] of SIZES) {
  test.describe(`layout ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test("sticky plan stays on top and the bottom bar stays pinned after scrolling", async ({ page }) => {
      await page.goto(URL);
      await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
      await page.locator("#ok-plan").click({ force: true }).catch(() => {});
      const plan = page.locator("#plan-pane");
      const bar = page.locator("#bottom-bar");
      await page.locator("#scroll").evaluate(el => el.scrollTop = 400);
      const top = await plan.evaluate(el => el.getBoundingClientRect().top);
      expect(top).toBeLessThanOrEqual(1);
      const barBox = await bar.boundingBox();
      expect(barBox.y + barBox.height).toBeLessThanOrEqual(h + 1);
    });

    test("uploaded map image is visible with inner walls; add object is absent", async ({ page }) => {
      await page.goto(URL);
      await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
      const img = page.getByTestId("map-image");
      await expect(img).toHaveCount(1);
      const box = await img.boundingBox();
      expect(box.width).toBeGreaterThan(0);
      expect(box.height).toBeGreaterThan(0);
      expect(Number(await page.locator("#plan").getAttribute("data-walls"))).toBeGreaterThan(4);
      await expect(page.locator("#add-object")).toHaveCount(0);
    });

    test("chakra checkboxes toggle the overlays and the common-area box shows the panel", async ({ page }) => {
      await page.goto(URL);
      await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
      await page.evaluate(() => document.getElementById("ok-plan").click());
      const before = await page.locator("#chakra path").count();
      await page.locator("#chk16").check({ force: true });
      const after16 = await page.locator("#chakra path").count();
      expect(after16).toBeGreaterThan(before);
      await page.locator("#chk16").uncheck({ force: true });
      expect(await page.locator("#chakra path").count()).toBeLessThan(after16);
      await page.locator("#chkCommon").check({ force: true });
      await expect(page.locator("#common")).toBeVisible();
    });

    test("bottom bar is compact (<= 110 px) and the middle area has most of the screen", async ({ page }) => {
      await page.goto(URL);
      const bar = await page.locator("#bottom-bar").boundingBox();
      expect(bar.height).toBeLessThanOrEqual(110);
      const scroll = await page.locator("#scroll").boundingBox();
      expect(scroll.height).toBeGreaterThan(h * 0.4);
    });

    test("bar charts render in the middle area after Plan is correct", async ({ page }) => {
      await page.goto(URL);
      await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
      await page.evaluate(() => document.getElementById("ok-plan").click());
      await page.locator("#chk16").check({ force: true });
      const chart = await page.locator("#charts svg").first().boundingBox();
      expect(chart.width).toBeGreaterThan(200);
      await expect(page.locator(".zone-list li").first()).toContainText("%");
    });

    test("element ring draws 10 coloured segments; legend is visible; padas toggle adds 32 labels", async ({ page }) => {
      await page.goto(URL);
      await page.setInputFiles("#file", path.join(__dirname, "fixtures", "plan-inner-walls.png"));
      await page.evaluate(() => document.getElementById("ok-plan").click());
      await page.locator("#chk16").check({ force: true });
      // 16 zones minus 6 uncoloured = 10 coloured ring segments
      await expect(page.locator('[data-ring="element"]')).toHaveCount(10);
      await expect(page.locator("#legend")).toBeVisible();
      await expect(page.locator("#legend")).toContainText("Ring = element, bars = above/below average");
      await expect(page.locator('[data-testid="pada-ring"]')).toHaveCount(0);
      await page.locator("#chkPadas").check({ force: true });
      if ((await page.locator("#plan-pane").evaluate(el => el.clientWidth)) >= 300) {
        await expect(page.locator('[data-testid="pada-ring"] text')).toHaveCount(32);
      }
    });

    test("no text is cut off horizontally", async ({ page }) => {
      await page.goto(URL);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}
