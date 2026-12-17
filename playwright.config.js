// Project SUMV, version 0.1.3. Playwright config: mobile viewport 375 x 812, one worker (low RAM laptop).
module.exports = {
  testDir: "e2e",
  workers: 1,
  use: { viewport: { width: 375, height: 812 } }
};
