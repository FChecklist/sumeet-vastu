// Project SUMV, version 0.2.14. Structural tests: the save rules and the page wiring (M1, M4).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

test("only save() calls localStorage.setItem", () => {
  const calls = src.split("\n").filter(l => /localStorage\.setItem/.test(l) && !/^\s*\/\//.test(l));
  assert.equal(calls.length, 1, "setItem calls: " + calls.length);
  const start = src.indexOf("function save()");
  const at = src.indexOf("localStorage.setItem", start);
  assert.ok(start > 0 && at > start && at < src.indexOf("function sayAfterSave"), "setItem is inside save()");
});
test("success messages after a state change go through sayAfterSave (checked save)", () => {
  // every intake / scale success message is written with sayAfterSave, never with a bare textContent after save()
  assert.equal((src.match(/sayAfterSave\(/g) || []).length >= 4, true);
  assert.ok(!/save\(\);\s*\$\("intake-msg"\)\.textContent\s*=\s*(?!SAVE_FAIL)/.test(src));
  assert.ok(!/save\(\);\s*\$\("scale-msg"\)\.textContent/.test(src));
});
test("two file inputs: 'Choose image or PDF' has no capture; 'Take a photo' has capture", () => {
  const file = html.match(/<input id="file"[^>]*>/)[0], photo = html.match(/<input id="photo"[^>]*>/)[0];
  assert.ok(!/capture=/.test(file), "file input must not have capture: " + file);
  assert.ok(/capture="environment"/.test(photo), "photo input needs capture: " + photo);
  assert.ok(/for="file"/.test(html) && /for="photo"/.test(html));
});
test("a 25 MB cap is in place", () => {
  assert.ok(src.includes("25 * 1024 * 1024"));
});
