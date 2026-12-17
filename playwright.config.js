// Project SUMV, version 0.2.4. Playwright config: mobile viewports, one worker (low RAM laptop).
// The tests run against a local static server (python) unless SUMV_URL is set.
const isWin = process.platform === "win32";
module.exports = {
  testDir: "e2e",
  workers: 1,
  use: { viewport: { width: 375, height: 812 } },
  webServer: process.env.SUMV_URL ? undefined : {
    command: (isWin ? "python" : "python3") + " -m http.server 8766 --bind 127.0.0.1",
    url: "http://127.0.0.1:8766/index.html",
    reuseExistingServer: true,
    timeout: 20000
  }
};
