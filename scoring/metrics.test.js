// Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25. Tests of the scoring rules on made-up shapes.
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("./metrics.js");

const square = [[0, 0], [100, 0], [100, 100], [0, 100]];
test("outline overlap: the same square is 1, half of it is about 0.5, none found is 0", () => {
  assert.ok(M.polyIoU(square, square) > 0.99);
  assert.ok(Math.abs(M.polyIoU([[0, 0], [50, 0], [50, 100], [0, 100]], square) - 0.5) < 0.02);
  assert.equal(M.polyIoU(null, square), 0);
});
test("walls are scored by length, within the tolerance and 5 degrees", () => {
  const truth = [[[0, 0], [100, 0]]];
  assert.equal(M.covered(truth, [[[0, 1], [100, 1]]], 2), 1);
  assert.equal(M.covered(truth, [[[0, 3], [100, 3]]], 2), 0);
  assert.ok(Math.abs(M.covered(truth, [[[0, 0], [50, 0]]], 1) - 0.5) < 0.03);
  assert.equal(M.covered([[[0, 0], [10, 2]]], truth, 5), 0);
});
test("a part the drawing does not have is left out of STRUCTURE; a missed part counts 0", () => {
  const s = M.score({ outline: square, walls: [[[0, 0], [100, 0]]] }, { outline: square, walls: [{ line: [[0, 0], [100, 0]] }], doors: [{ line: [[10, 0], [30, 0]] }], windows: [] });
  assert.equal(s.windows, null);
  assert.equal(s.doors, 0);
  assert.ok(Math.abs(s.structure - 2 / 3) < 0.01);
});
test("spaces need the right type; the room-box figure ignores it", () => {
  const truth = { outline: square, walls: [], spaces: [{ type: "kitchen", box: [0, 0, 10, 10] }] };
  const s = M.score({ outline: square, spaces: [{ type: null, box: [0, 0, 10, 10] }] }, truth);
  assert.equal(s.spaces, 0);
  assert.equal(s.rooms, 1);
});
