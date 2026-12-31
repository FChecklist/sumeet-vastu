// Project SUMV, version 0.2.14. Provenance (audit B2 MJ6): the built version.json names the commit it was built from.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

test("build writes version.json with the short commit of HEAD", () => {
  execSync("node scripts/build.js", { cwd: __dirname, stdio: "pipe" });
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, "dist", "version.json"), "utf8"));
  const head = execSync("git rev-parse --short HEAD", { cwd: __dirname }).toString().trim();
  assert.equal(v.commit, head);
  assert.equal(v.version, JSON.parse(fs.readFileSync(path.join(__dirname, "package.json"), "utf8")).version);
});

test("build channel is preview by default and production only when asked", () => {
  const channel = args => {
    execSync("node scripts/build.js" + args, { cwd: __dirname, stdio: "pipe" });
    return JSON.parse(fs.readFileSync(path.join(__dirname, "dist", "version.json"), "utf8")).channel;
  };
  assert.equal(channel(" --production"), "production");
  assert.equal(channel(""), "preview");
  assert.throws(() => execSync("node scripts/build.js --prod", { cwd: __dirname, stdio: "pipe" }));
});

// 0.6.0: the offline worker. These tests sit in this file because they build dist/ too (one file runs its tests one at a time).
const harness = require("./sw.harness.js");
function built() {
  execSync("node scripts/build.js", { cwd: __dirname, stdio: "pipe" });
  const dist = path.join(__dirname, "dist");
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(dist, path.join(d, e.name)).split(path.sep).join("/")]);
  return { dist, files: walk(dist), sw: fs.readFileSync(path.join(dist, "sw.js"), "utf8") };
}
test("the offline worker keeps exactly the built files, under this version", () => {
  const { dist, files, sw } = built();
  const shell = harness.constant(sw, "SHELL");
  const notAsked = ["sw.js", "_headers", "_redirects", "404.html"];
  assert.deepEqual([...shell].sort(), files.filter(f => !notAsked.includes(f)).sort());
  const v = JSON.parse(fs.readFileSync(path.join(dist, "version.json"), "utf8"));
  assert.equal(harness.constant(sw, "VERSION"), v.version + "+" + v.commit);
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  assert.ok(html.includes('name="app-version" content="' + v.version + '"'));
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(shell.includes(m[1]), m[1] + " is used by the page but not kept");
  const manifest = JSON.parse(fs.readFileSync(path.join(dist, "manifest.webmanifest"), "utf8"));
  manifest.icons.forEach(i => assert.ok(shell.includes(i.src), i.src));
});
test("the offline worker: kept at install, network first online, the kept copy offline", async () => {
  await harness.behaves(built().sw, "sumv-");
});

// Audit SUM-06: the licence of the bundled pdf.js goes out with the app.
test("the build publishes the pdf.js licence text", () => {
  const { dist } = built();
  assert.match(fs.readFileSync(path.join(dist, "vendor", "PDFJS-LICENSE.txt"), "utf8"), /Apache License/);
});
