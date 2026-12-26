// Project SUMV, version 0.2.14. Message consistency (audit B2 MJ2): docs/MESSAGES.md and the code say the
// same things. Every message in the document appears in the code, and every user message in the code is in
// the document. Run: node --test messages.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
const md = read("docs/MESSAGES.md");
const code = read("app.js") + read("index.html") + read("quality.js");

// Messages in the document: the first column of each table row, text inside double quotes.
function docMessages() {
  const out = [];
  md.split("\n").filter(l => l.startsWith("|")).forEach(l => {
    const first = l.split("|")[1] || "";
    const re = /"([^"]+)"/g; let m;
    while ((m = re.exec(first))) out.push(m[1]);
  });
  return out;
}
// Messages in the code: the text given to a message element (intake, scale, banner, centre and counted lines),
// to sayAfterSave, to the saved notes, and the save-failure text. Button labels are not messages.
function codeMessages() {
  const src = read("app.js");
  const out = new Set();
  const pats = [
    /\$\("(?:intake-msg|scale-msg|centre-line|counted-line)"\)\.textContent\s*=\s*"([^"]+)"/g,
    /sayAfterSave\(\$\("[^"]+"\),\s*"([^"]+)"\)/g,
    /(?:imgNote|centreNote)\s*=\s*"([^"]+)"/g,
    /const SAVE_FAIL = "([^"]+)"/g,
    /\bmsg = "([^"]+)"/g
  ];
  for (const re of pats) { let m; while ((m = re.exec(src))) out.add(m[1]); }
  return [...out];
}

test("every message in docs/MESSAGES.md appears in the code", () => {
  const msgs = docMessages();
  assert.ok(msgs.length >= 8, "found " + msgs.length);
  const missing = msgs.filter(m => !code.includes(m));
  assert.deepEqual(missing, [], "in MESSAGES.md but not in the code");
});
test("every user message in the code appears in docs/MESSAGES.md", () => {
  const doc = md;
  const missing = codeMessages().filter(m => !doc.includes(m));
  assert.deepEqual(missing, [], "in the code but not in MESSAGES.md");
});
