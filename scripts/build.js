// Project SUMV, version 0.2.14. Build: copies ONLY the app files into dist/ (the deploy folder).
// Usage: npm run build (preview) or npm run build:production. Nothing else is published.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "dist");
// The channel written into version.json. Preview unless --production is given; any other argument stops the build.
const args = process.argv.slice(2);
if (args.some(a => a !== "--production")) { console.error("Unknown argument: " + args.join(" ")); process.exit(1); }
const channel = args.length ? "production" : "preview";
// The app assets (21 files, plus version.json) (the app files, the vendored pdf.js pair, 404.html and _headers); version.json is written too.
const ASSETS = [
  "index.html", "styles.css", "app.js", "detect.js", "rooms.js", "zonearea.js", "invalidate.js", "area.js", "core.js", "geometry.js", "zones.js",
  "north.js", "snap.js", "straighten.js", "quality.js", "sample.js", "report.js",
  "vendor/pdf.min.mjs", "vendor/pdf.worker.min.mjs", "404.html", "_headers", "_redirects"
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
console.log("dist/ built: " + (ASSETS.length + 1) + " files (" + ASSETS.length + " copied + version.json), version " + pkg.version + ", commit " + commit + ", channel " + channel);
