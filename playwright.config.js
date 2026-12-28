// Project SUMV, version 0.2.14. Playwright config. The tests run against the BUILT dist/ folder served locally
// (the same files that are deployed), so CI tests the pushed head, never the live preview (audit B3 MJ-B3-4).
// `npm run e2e` builds first. Set SUMV_URL only to point at another running copy.
const isWin = process.platform === "win32";
module.exports = {
  testDir: "e2e",
  workers: 1,
  // 0.6.0: the offline worker is off for the other tests; e2e/offline.spec.js turns it on for itself.
  use: { viewport: { width: 375, height: 812 }, serviceWorkers: "block" },
  webServer: process.env.SUMV_URL ? undefined : {
    command: (isWin ? "python" : "python3") + " -m http.server 8766 --bind 127.0.0.1 --directory dist",
    url: "http://127.0.0.1:8766/index.html",
    reuseExistingServer: false,   // never reuse a foreign server on the port (m-B4-5)
    timeout: 20000
  }
};
