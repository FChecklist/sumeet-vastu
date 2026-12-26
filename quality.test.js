// Project SUMV, version 0.4.0. Change CHG-SUMV-20261226-001. The photo clarity check on generated pictures.
const test = require("node:test");
const assert = require("node:assert/strict");
const Q = require("./quality.js");
const D = require("./detect.js");

// A generated drawing: a box with two inner walls, turned by 'deg' about the middle.
function drawing(deg) {
  const w = 400, h = 320, px = new Uint8ClampedArray(w * h * 4);
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  const walls = [[80, 80, 320, 80], [320, 80, 320, 240], [320, 240, 80, 240], [80, 240, 80, 80], [200, 80, 200, 240], [80, 160, 320, 160]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = 200 + (x - 200) * c + (y - 160) * s, v = 160 - (x - 200) * s + (y - 160) * c;
    const ink = walls.some(([a, b, d, e]) => u >= Math.min(a, d) - 3 && u <= Math.max(a, d) + 3 && v >= Math.min(b, e) - 3 && v <= Math.max(b, e) + 3);
    px.set([ink ? 0 : 255, ink ? 0 : 255, ink ? 0 : 255, 255], (y * w + x) * 4);
  }
  return { px, w, h };
}
// A plain box blur, run twice: what an out-of-focus camera does.
function blur(p, r) {
  let src = p.px;
  for (let pass = 0; pass < 2; pass++) {
    const out = new Uint8ClampedArray(src.length);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      let t = 0, n = 0;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < p.w && yy < p.h) { t += src[(yy * p.w + xx) * 4]; n++; }
      }
      out.set([t / n, t / n, t / n, 255], (y * p.w + x) * 4);
    }
    src = out;
  }
  return { px: src, w: p.w, h: p.h };
}
const shade = (p, k) => ({ ...p, px: p.px.map((v, i) => (i % 4 === 3 ? v : v * k)) });
const run = p => Q.check(p.px, p.w, p.h, D.localMask(p.px, p.w, p.h, D.DEFAULTS));

test("a clear drawing has no problem", () => assert.deepEqual(run(drawing(0)), []));
test("a slightly turned drawing has no problem", () => assert.deepEqual(run(drawing(5)), []));
test("a blurred drawing is blurry", () => assert.deepEqual(run(blur(drawing(0), 5)), ["blurry"]));
test("a very dark drawing is dark", () => assert.deepEqual(run(shade(drawing(0), 0.25)), ["dark"]));
test("a strongly turned drawing is tilted", () => assert.deepEqual(run(drawing(25)), ["tilted"]));
test("a blank sheet is faint", () => {
  const p = drawing(0);
  assert.deepEqual(run({ ...p, px: p.px.map(() => 255) }), ["faint"]);
});
test("every problem has words that say what to do", () => {
  for (const k of ["dark", "faint", "blurry", "tilted"]) assert.ok(Q.PROBLEMS[k].length > 20, k);
});

// A clean drawing with thin black lines on a large white sheet: under 1% of it is ink.
function thin(width) {
  const w = 800, h = 640, px = new Uint8ClampedArray(w * h * 4).fill(255);
  const dot = (x, y) => px.set([0, 0, 0, 255], (y * w + x) * 4);
  for (let k = 0; k < width; k++) {
    for (let x = 200; x <= 600; x++) { dot(x, 160 + k); dot(x, 480 + k); }
    for (let y = 160; y <= 480; y++) { dot(200 + k, y); dot(600 + k, y); }
  }
  return { px, w, h };
}
for (const width of [1, 2]) {
  test(`a clean drawing with ${width} px black lines has no problem`, () => assert.deepEqual(run(thin(width)), []));
}
test("a blurred thin-line drawing still gets a warning", () => assert.ok(run(blur(thin(3), 5)).length > 0));
