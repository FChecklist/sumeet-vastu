// Project SUMV, version 0.2.14. Unit tests for rooms.js: exact room areas from walls (hand-computed).
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./rooms.js");

const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const rect = (x0, y0, x1, y1) => [seg(x0, y0, x1, y0), seg(x1, y0, x1, y1), seg(x1, y1, x0, y1), seg(x0, y1, x0, y0)];
test("tapped corners become the outer wall, and a wall already on that line is replaced", () => {
  const old = [{ a: { x: 2, y: 1 }, b: { x: 398, y: 2 } }, { a: { x: 250, y: 0 }, b: { x: 250, y: 300 } }];
  const walls = R.addOutline(old, [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 0, y: 300 }], 8, "traced");
  assert.equal(walls.length, 5);
  assert.equal(walls.filter(w => w.src === "traced").length, 4);
  assert.equal(R.roomFaces(walls).length, 2);
});
test("inner walls just short of a tapped outline reach it; a real opening stays", () => {
  const ring = [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 0, y: 300 }];
  const inner = [{ a: { x: 250, y: 11 }, b: { x: 250, y: 289 } }, { a: { x: 100, y: 0 }, b: { x: 100, y: 200 } }];
  const walls = R.reachRing(R.addOutline(inner, ring, 8, "traced"), ring, 14);
  assert.equal(R.roomFaces(walls).length, 2);
  assert.equal(walls.find(w => w.a.x === 100).b.y, 200);
});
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

// Audit A2 M1: the room centre is the AREA centroid (Vastu Draw engine.js), not the vertex mean.
test("the L-shaped room centre is the area centroid (166.67, 233.33), as in Vastu Draw", () => {
  const walls = [seg(0, 0, 200, 0), seg(200, 0, 200, 200), seg(200, 200, 400, 200), seg(400, 200, 400, 400), seg(400, 400, 0, 400), seg(0, 400, 0, 0)];
  const r = R.roomFaces(walls)[0];
  assert.ok(Math.abs(r.cx - 166.6667) < 0.01, "cx " + r.cx);
  assert.ok(Math.abs(r.cy - 233.3333) < 0.01, "cy " + r.cy);
});
test("the vertex mean of the same L room is NOT its centre (the old, wrong value)", () => {
  const poly = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 400 }, { x: 0, y: 400 }];
  const mean = { x: poly.reduce((s, p) => s + p.x, 0) / 6, y: poly.reduce((s, p) => s + p.y, 0) / 6 };
  assert.ok(Math.abs(mean.x - 166.67) > 1, "the mean would be " + mean.x);
});
test("the centroid of a 200 x 150 rectangle is its middle", () => {
  const c = R.centroid([{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 150 }, { x: 0, y: 150 }]);
  assert.ok(Math.abs(c.x - 100) < 1e-9 && Math.abs(c.y - 75) < 1e-9);
});
// Audit A2 M2: open walls are found (gaps)
test("a U shape has two open ends (the gap)", () => {
  const walls = [seg(0, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300)];
  const ends = R.openEnds(walls);
  assert.equal(ends.length, 2);
  assert.deepEqual(R.roomFaces(walls).length, 0);
});
test("a closed plan has no open ends", () => {
  assert.equal(R.openEnds(rect(0, 0, 400, 300)).length, 0);
});
test("a gap of 0.002 units is still an open end (not snapped shut)", () => {
  const walls = [seg(0, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 300, 0, 0.002)];
  assert.ok(R.openEnds(walls).length >= 1);
});

// Walls read from a picture are snapped at pixel precision; a real hand-made gap is not.
test("walls from a picture: ends 1.5 units apart snap, so a read room closes", () => {
  const walls = [seg(0, 0, 400, 0), seg(401.5, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 301.2, 0, 0)];
  const snapped = R.snapEnds(walls, 4);
  assert.equal(R.openEnds(snapped).length, 0);
  assert.equal(R.roomFaces(snapped).length, 1);
});
test("a 2-unit hand-drawn gap is not snapped by the picture tolerance when the tolerance is smaller", () => {
  const walls = [seg(0, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 300, 0, 0.002)];
  assert.ok(R.openEnds(R.snapEnds(walls, 0.001)).length >= 1);
});
test("a picture T junction 1 unit off the outer wall joins, so the room closes", () => {
  const walls = [seg(0, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 300, 0, 0), seg(1, 150, 399, 150)];
  const snapped = R.snapEnds(walls, 4);
  assert.equal(R.openEnds(snapped).length, 0);
  assert.equal(R.roomFaces(snapped).length, 2);
});

// Audit A3 M1: nesting by polygon containment, with Vastu Draw's guard (a room that touches its parent wall is a neighbour).
const box = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
test("a closed loop well inside its parent is nested", () => {
  assert.equal(R.isNestedIn(box(150, 100, 250, 200), box(0, 0, 400, 300)), true);
});
test("a U-shaped room that shares wall edges with its parent is NOT nested (Vastu Draw guard)", () => {
  // U hugging the bottom wall of the parent: shares the bottom edge
  const U = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 200 }, { x: 200, y: 200 }, { x: 200, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 300 }, { x: 0, y: 300 }];
  assert.equal(R.isNestedIn(U, box(0, 0, 400, 300)), false);
});
test("a loop that touches the parent at one corner point only is nested (no shared edge)", () => {
  const tri = [{ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 100 }];   // corner (0,0) of the parent, no edge along a wall
  assert.equal(R.isNestedIn(tri, box(0, 0, 400, 300)), true);
  assert.equal(R.isNestedIn(box(0, 0, 100, 100), box(0, 0, 400, 300)), false);   // shares two edges: a neighbour
});
// Audit A3 M3: concentric loops get different keys.
test("three concentric loops have three different room keys", () => {
  const keys = [box(100, 100, 300, 200), box(130, 120, 270, 180), box(160, 140, 240, 160)].map(R.roomKeyOf);
  assert.equal(new Set(keys).size, 3);
});

// Audit A3 minor: the snapping does not depend on a grid. A 0.0005 gap closes at every offset, not 8 of 200.
test("a gap under 0.001 units closes at all 200 sizes (distance-based, not grid-based)", () => {
  let closed = 0;
  for (let k = 0; k < 200; k++) {
    const e = 0.0001 + (k / 200) * 0.0008;          // every gap size from 0.0001 to 0.0009
    const walls = [seg(0, 0, 400, 0), seg(400 + e, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 300, 0, 0)];
    if (R.roomFaces(walls).length === 1) closed++;
  }
  assert.equal(closed, 200);
});
test("a gap of 0.002 stays open at every position", () => {
  let open = 0;
  for (let k = 0; k < 200; k++) {
    const x = (k / 200) * 380 + 10;
    const walls = [seg(0, 0, x, 0), seg(x + 0.002, 0, 400, 0), seg(400, 0, 400, 300), seg(400, 300, 0, 300), seg(0, 300, 0, 0)];
    if (R.openEnds(walls).length >= 2) open++;
  }
  assert.equal(open, 200);
});

test("a small closed box beside loose walls covers little of the plan; a whole house covers it all", () => {
  const M = require("./rooms.js");
  const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
  const house = [seg(0, 0, 300, 0), seg(300, 0, 300, 200), seg(300, 200, 0, 200), seg(0, 200, 0, 0)];
  const loose = [seg(0, 0, 300, 0), seg(300, 0, 300, 200), seg(10, 10, 40, 10), seg(40, 10, 40, 40), seg(40, 40, 10, 40), seg(10, 40, 10, 10)];
  assert.ok(M.coverage(house, M.roomFaces(house)) > 0.99);
  assert.ok(M.coverage(loose, M.roomFaces(loose)) < M.MIN_COVER);
});

const J = require("./rooms.js");
const wall = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const fourSides = (x0, y0, x1, y1) => [wall(x0, y0, x1, y0), wall(x1, y0, x1, y1), wall(x1, y1, x0, y1), wall(x0, y1, x0, y0)];
test("a detached toilet and an open compound wall give a small covered share", () => {
  const toilet = fourSides(20, 20, 180, 140).concat(fourSides(320, 320, 370, 370));
  const compound = fourSides(100, 100, 220, 200).concat([wall(20, 20, 380, 20), wall(380, 20, 380, 380), wall(380, 380, 20, 380)]);
  for (const plan of [toilet, compound]) {
    const c = J.coverage(plan, J.roomFaces(plan));
    assert.ok(c > 0 && c < J.MIN_COVER, String(c));
  }
});
// joining must close small misses only, never bridge a real opening or merge two walls
test("joining leaves real openings and separate walls alone", () => {
  const same = list => assert.deepEqual(J.joinEnds(list, 12), list);
  same([wall(0, 0, 100, 0), wall(130, 0, 250, 0)]);        // a doorway in one straight wall
  same([wall(0, 0, 200, 0), wall(0, 10, 200, 10)]);        // two walls of a narrow passage
  same([wall(0, 0, 200, 0), wall(100, 30, 100, 150)]);     // a wall that stops well short of another
  same([wall(0, 0, 100, 0), wall(160, 40, 160, 150)]);     // corners that are far apart
});

test("no automatic room count while picture walls are unchecked", () => {
  const sugg = rect(0, 0, 100, 100).map(w => ({ ...w, src: "suggested" }));
  assert.equal(R.canCountRooms(sugg, false), false);
  assert.equal(R.canCountRooms(sugg.concat(rect(200, 0, 300, 100)), false), false);
  assert.equal(R.canCountRooms(sugg, true), true);
  assert.equal(R.canCountRooms(rect(0, 0, 100, 100).map(w => ({ ...w, src: "traced" })), false), true);
});

// 0.5.0: a tapped outer wall replaces the found one, even when the taps are a little off.
test("replaceAlong drops the found outer wall beside a tapped outline and keeps inner walls", () => {
  const Rm = require("./rooms.js");
  const s = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
  const found = [s(40, 40, 360, 40), s(360, 40, 360, 300), s(360, 300, 40, 300), s(40, 300, 40, 40), s(200, 40, 200, 300)];
  const taps = [{ x: 52, y: 30 }, { x: 348, y: 50 }, { x: 372, y: 312 }, { x: 30, y: 290 }];
  const kept = Rm.replaceAlong(found, taps, 20);
  assert.deepEqual(kept, [found[4]]);
  const walls = Rm.reachRing(Rm.addOutline(kept, taps, 8, "traced"), taps, 20);
  assert.equal(Rm.roomFaces(walls).length, 2);
});
