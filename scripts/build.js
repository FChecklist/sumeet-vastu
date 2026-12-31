// Project SUMV, version 0.6.1 (CHG-SUMV-20261228-001: the offline worker list and version are written here). Build: copies ONLY the app files into dist/ (the deploy folder).
// Usage: npm run build (preview) or npm run build:production. Nothing else is published.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "dist");
// The channel written into version.json. Preview unless --production is given; any other argument stops the build.
const args = process.argv.slice(2);
if (args.some(a => a !== "--production")) { console.error("Unknown argument: " + args.join(" ")); process.exit(1); }
const channel = args.length ? "production" : "preview";
// The app assets: the app files, icons and manifest, the vendored pdf.js pair with its Apache-2.0 licence text (audit SUM-06), 404.html, _headers and _redirects; version.json is written too.
const ASSETS = [
  "index.html", "styles.css", "app.js", "detect.js", "rooms.js", "zonearea.js", "invalidate.js", "area.js", "core.js", "geometry.js", "zones.js",
  "north.js", "snap.js", "straighten.js", "quality.js", "sample.js", "report.js", "workfile.js", "pwa.js", "sw.js",
  "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
  "vendor/pdf.min.mjs", "vendor/pdf.worker.min.mjs", "vendor/PDFJS-LICENSE.txt", "404.html", "_headers", "_redirects"
];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
ASSETS.forEach(f => {
  const dst = path.join(out, f);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(root, f), dst);
});
// version.json is written from package.json so the served version always matches the code
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
// The commit is written too, so the served version.json proves which commit the preview is (audit B2 MJ6).
let commit = "unknown";
try { commit = require("child_process").execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim(); } catch (e) { /* no git: keep unknown */ }
fs.writeFileSync(path.join(out, "version.json"), JSON.stringify({ project: "SUMV", name: "Sumeet Vastu Project", version: pkg.version, commit, channel }, null, 2) + "\n");
// The offline worker: every file a page can ask for, and a version that changes with every commit.
const shell = ASSETS.filter(f => ["sw.js", "_headers", "_redirects", "404.html"].indexOf(f) < 0).concat("version.json");
const sw = fs.readFileSync(path.join(out, "sw.js"), "utf8")
  .replace(/^const VERSION = .*$/m, () => "const VERSION = " + JSON.stringify(pkg.version + "+" + commit) + ";")
  .replace(/^const SHELL = .*$/m, () => "const SHELL = " + JSON.stringify(shell) + ";");
fs.writeFileSync(path.join(out, "sw.js"), sw);
console.log("dist/ built: " + (ASSETS.length + 1) + " files (" + ASSETS.length + " copied + version.json), version " + pkg.version + ", commit " + commit + ", channel " + channel);
