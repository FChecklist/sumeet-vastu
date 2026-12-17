// Project SUMV, version 0.2.0. Unit tests for cells.js (room cells from walls).
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("./cells.js");

const box = (x0, y0, x1, y1) => [
  { a: { x: x0, y: y0 }, b: { x: x1, y: y0 } }, { a: { x: x1, y: y0 }, b: { x: x1, y: y1 } },
  { a: { x: x1, y: y1 }, b: { x: x0, y: y1 } }, { a: { x: x0, y: y1 }, b: { x: x0, y: y0 } }
];

test("a closed box gives one room, the inside", () => {
  const r = C.detectCells(box(40, 40, 360, 360), 400);
  assert.equal(r.rooms.length, 1);
  assert.ok(C.roomAt(r, { x: 200, y: 200 }) > 0);
  assert.equal(C.roomAt(r, { x: 10, y: 10 }), 0); // outside
});
test("an inner wall splits the box into two rooms", () => {
  const walls = box(40, 40, 360, 360).concat([{ a: { x: 200, y: 40 }, b: { x: 200, y: 360 } }]);
  const r = C.detectCells(walls, 400);
  assert.equal(r.rooms.length, 2);
  const left = C.roomAt(r, { x: 100, y: 200 }), right = C.roomAt(r, { x: 300, y: 200 });
  assert.ok(left > 0 && right > 0 && left !== right);
});
test("an open wall (gap) does not close a room: it merges with outside", () => {
  const walls = [
    { a: { x: 40, y: 40 }, b: { x: 360, y: 40 } }, { a: { x: 360, y: 40 }, b: { x: 360, y: 360 } },
    { a: { x: 360, y: 360 }, b: { x: 40, y: 360 } }   // left side open
  ];
  const r = C.detectCells(walls, 400);
  assert.equal(r.rooms.length, 0);
});
test("cell area is a multiple of the grid cell", () => {
  const r = C.detectCells(box(40, 40, 360, 360), 400);
  assert.equal(r.rooms[0].area % (C.GRID * C.GRID), 0);
});
