// Project SUMV, version 0.2.11. Unit tests for detect.js (inner walls from synthetic plan pixels).
const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("./detect.js");

// Build RGBA pixels: white background, black lines of 3px thickness.
function plan(w, h, lines) {
  const px = new Uint8Array(w * h * 4).fill(255);
  for (const [x1, y1, x2, y2] of lines) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const inH = y1 === y2 && Math.abs(y - y1) <= 1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
      const inV = x1 === x2 && Math.abs(x - x1) <= 1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
      if (inH || inV) { const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
    }
  }
  return px;
}

test("outer rectangle gives 4 walls", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [[20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20]]);
  const r = D.detectWalls(px, w, h);
  assert.equal(r.walls.length, 4);
});
test("inner walls are found: outer box plus one inner horizontal and one inner vertical gives 6", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [
    [20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20],
    [20, 80, 180, 80],   // inner horizontal
    [100, 20, 100, 140]  // inner vertical
  ]);
  const r = D.detectWalls(px, w, h);
  assert.ok(r.walls.length > 4, "walls " + r.walls.length);
  assert.equal(r.walls.length, 6);
});
test("blank image gives no walls", () => {
  const px = new Uint8Array(100 * 100 * 4).fill(255);
  assert.equal(D.detectWalls(px, 100, 100).walls.length, 0);
});
test("bounding box covers the outer walls", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [[20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20]]);
  const b = D.detectWalls(px, w, h).box;
  assert.ok(b.x0 <= 21 && b.x1 >= 179 && b.y0 <= 21 && b.y1 >= 139);
});
