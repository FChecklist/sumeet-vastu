// Project SUMV, version 0.5.0. The PDF writer: a real header, one page per picture, and offsets that point at objects.
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./report.js");

test("pdfFromJpegs writes two pages with a correct table of offsets", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const text = Buffer.from(R.pdfFromJpegs([{ jpeg, w: 10, h: 14 }, { jpeg, w: 10, h: 14 }])).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.trim().endsWith("%%EOF"));
  assert.match(text, /\/Type \/Pages \/Count 2 /);
  const xref = +text.match(/startxref\n(\d+)/)[1];
  assert.equal(text.slice(xref, xref + 4), "xref");
  const offsets = [...text.matchAll(/^(\d{10}) 00000 n /gm)].map(m => +m[1]);
  assert.equal(offsets.length, 8);
  offsets.forEach((o, i) => assert.ok(text.slice(o).startsWith((i + 1) + " 0 obj"), "object " + (i + 1)));
});
