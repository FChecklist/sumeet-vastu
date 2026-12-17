// Project SUMV, version 0.2.5. Unit tests for rooms.js: exact room areas from walls (hand-computed).
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./rooms.js");

const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const rect = (x0, y0, x1, y1) => [seg(x0, y0, x1, y0), seg(x1, y0, x1, y1), seg(x1, y1, x0, y1), seg(x0, y1, x0, y0)];
const sorted = rs => rs.map(r => Math.round(r.area * 1e6) / 1e6).sort((a, b) => a - b);

test("a closed rectangle 400 x 300 is one room of exactly 120000", () => {
  const rooms = R.roomFaces(rect(0, 0, 400, 300));
  assert.equal(rooms.length, 1);
  assert.equal(rooms[0].area, 120000);
});
test("an inner wall at x = 250 gives two rooms: exactly 75000 and 45000", () => {
  const walls = rect(0, 0, 400, 300).concat([seg(250, 0, 250, 300)]);
  assert.deepEqual(sorted(R.roomFaces(walls)), [45000, 75000]);
});
test("crossing walls give four rooms with exact areas", () => {
  const walls = rect(0, 0, 400, 300).concat([seg(200, 0, 200, 300), seg(0, 150, 400, 150)]);
  assert.deepEqual(sorted(R.roomFaces(walls)), [30000, 30000, 30000, 30000]);   // four 200 x 150 rooms
});
test("an L-shaped home: exactly 120000 in one room", () => {
  const walls = [seg(0, 0, 200, 0), seg(200, 0, 200, 200), seg(200, 200, 400, 200), seg(400, 200, 400, 400), seg(400, 400, 0, 400), seg(0, 400, 0, 0)];
  const rooms = R.roomFaces(walls);
  assert.equal(rooms.length, 1);
  assert.equal(rooms[0].area, 120000);
});
test("a thick wall (two lines 10 apart): left room 195 x 300, the wall strip 10 x 300, right room 195 x 300", () => {
  const walls = rect(0, 0, 400, 300).concat([seg(195, 0, 195, 300), seg(205, 0, 205, 300)]);
  assert.deepEqual(sorted(R.roomFaces(walls)), [3000, 58500, 58500]);
});
test("an open wall (gap) gives no room", () => {
  const walls = [seg(0, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300)];
  assert.equal(R.roomFaces(walls).length, 0);
});
test("a wall that ends in the middle of a room does not split it", () => {
  const walls = rect(0, 0, 400, 300).concat([seg(100, 100, 200, 100)]);
  const rooms = R.roomFaces(walls);
  assert.equal(rooms.length, 1);
  assert.equal(rooms[0].area, 120000);
});
test("a tap inside a room returns its id; outside returns 0", () => {
  const rooms = R.roomFaces(rect(0, 0, 400, 300).concat([seg(250, 0, 250, 300)]));
  const left = R.roomAt(rooms, { x: 100, y: 150 }), right = R.roomAt(rooms, { x: 350, y: 150 });
  assert.ok(left > 0 && right > 0 && left !== right);
  assert.equal(R.roomAt(rooms, { x: 500, y: 150 }), 0);
});
