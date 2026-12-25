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
