// Project SUMV, version 0.3.0. Finger help: wall ends, walls, level and upright lines.
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("./snap.js");
const walls = [{ a: { x: 100, y: 100 }, b: { x: 300, y: 100 } }];

test("a point near a wall end jumps to it", () => {
  assert.deepEqual(P.snap({ x: 106, y: 105 }, walls), { x: 100, y: 100, kind: "end" });
});
test("a point near the middle of a wall jumps onto the wall", () => {
  assert.deepEqual(P.snap({ x: 200, y: 105 }, walls), { x: 200, y: 100, kind: "wall" });
});
test("a skipped wall does not attract", () => {
  assert.equal(P.snap({ x: 106, y: 105 }, walls, new Set([0])).kind, null);
});
test("a nearly level or upright new wall is made exact; a slanted one is kept", () => {
  assert.deepEqual(P.newWall({ x: 20, y: 300 }, { x: 220, y: 310 }, []).b, { x: 220, y: 300 });
  assert.deepEqual(P.newWall({ x: 20, y: 200 }, { x: 28, y: 380 }, []).b, { x: 20, y: 380 });
  assert.deepEqual(P.newWall({ x: 20, y: 200 }, { x: 120, y: 280 }, []).b, { x: 120, y: 280 });
});
test("a wall that snaps onto one point is too short to keep", () => {
  assert.equal(P.tooShort(P.newWall({ x: 95, y: 100 }, { x: 108, y: 103 }, walls)), true);
  assert.equal(P.tooShort(P.newWall({ x: 100, y: 100 }, { x: 100, y: 200 }, walls)), false);
});
