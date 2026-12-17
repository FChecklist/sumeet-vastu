// Project SUMV, version 0.1.0. Unit tests for core.js and zones.js (run: npm test).
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("./core.js");
const Z = require("./zones.js");

test("average is the mean", () => {
  assert.equal(C.average([2, 4, 6]), 4);
  assert.equal(C.average([]), 0);
});
test("above-average formula: (average + highest) / 2", () => {
  // values 2,4,6: average 4, highest 6 -> (4+6)/2 = 5
  assert.equal(C.aboveLevel([2, 4, 6]), 5);
});
test("below-average formula: (average + lowest) / 2", () => {
  // values 2,4,6: average 4, lowest 2 -> (4+2)/2 = 3
  assert.equal(C.belowLevel([2, 4, 6]), 3);
});
test("green above average, red below, even when equal", () => {
  assert.deepEqual(C.statusOf([2, 4, 6]), ["red", "even", "green"]);
});
test("angle is clockwise from north", () => {
  assert.equal(C.angleDeg(0, -1), 0);   // up = north
  assert.equal(C.angleDeg(1, 0), 90);   // right = east
  assert.equal(C.angleDeg(0, 1), 180);  // down = south
});
test("16-zone table covers the full circle in 22.5 degree steps", () => {
  assert.equal(Z.ZONES_16.length, 16);
  assert.equal(Z.ZONES_16[15].end, 360);
});
test("12-zone placeholder covers the full circle in 30 degree steps", () => {
  assert.equal(Z.ZONES_12_PLACEHOLDER.length, 12);
  assert.equal(Z.ZONES_12_PLACEHOLDER[11].end, 360);
});
test("common red/green area: green in 16 and red in 12 is found", () => {
  const z16 = Z.ZONES_16, z12 = Z.ZONES_12_PLACEHOLDER;
  const s16 = z16.map((_, i) => (i === 0 ? "green" : "red"));
  const s12 = z12.map((_, i) => (i === 0 ? "red" : "green"));
  const r = C.commonRedGreen(z16, s16, z12, s12);
  // 16 zone 0 = 0..22.5 deg; 12 zone 0 = 0..30 deg which is red -> overlap 0..22 deg.
  assert.ok(r.greenRed.includes(0) && r.greenRed.includes(22));
  assert.ok(!r.greenRed.includes(23));
  assert.equal(r.redGreen.length > 0, true);
});
