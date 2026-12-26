// Project SUMV, version 0.4.0. Change CHG-SUMV-20261226-001. Date 2026-12-26.
// Purpose: since 0.4.0 a chosen file is shown first and used only after 'Use this'. For the journey tests,
// choosing a file and then tapping 'Use this' (or 'Use it anyway') is one step, as it is for a user.
const base = require("@playwright/test");
const test = base.test.extend({
  page: async ({ page }, use) => {
    const choose = page.setInputFiles.bind(page);
    page.setInputFiles = async (selector, files, options) => {
      await choose(selector, files, options);
      if (!["#file", "#photo", "#pdf"].includes(selector)) return;
      // either the preview appears, or a red message says why the file cannot be used
      await page.waitForFunction(() => !document.getElementById("preview").hidden || document.getElementById("intake-msg").classList.contains("is-error"), null, { timeout: 30000 });
      if (await page.locator("#preview").isVisible()) await page.locator("#use-this").click();
    };
    await use(page);
  }
});
module.exports = { test, expect: base.expect };
