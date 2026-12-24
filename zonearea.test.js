// Project SUMV, version 0.2.14. Unit tests for zonearea.js: the inside-room rule (Vastu Draw fixture from
// engine.test.js at 3b91503: 'a courtyard standing inside the house can be left out'), and map rotation.
// Run: node --test zonearea.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const ZA = require("./zonearea.js");
const A = require("./area.js");
const Z = require("./zones.js");
const R = require("./rooms.js");

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const skipWith = left => f => A.leftOut(f.name, left);
const house = () => {
  const poly = [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 400 }, { x: 0, y: 400 }];
  return [{ poly, area: 160000, cx: 200, cy: 200, name: "" }];
};

test("courtyard inside the house, left out: area 150000 and centre x = (200*160000 - 250*10000)/150000", () => {
  const faces = ZA.buildFaces(house(), [{ x0: 200, y0: 100, x1: 300, y1: 200, name: "Courtyard" }], 0);
  const skip = skipWith({ Courtyard: true });
  const pcs = ZA.pieces(faces, skip);
  near(ZA.countedArea(pcs), 150000, 1e-6);
  const g = A.gravity(faces, skip);
  near(Math.round(g.area), 150000, 0);
  near(g.x, (200 * 160000 - 250 * 10000) / 150000, 1e-6);
});
test("courtyard inside the house, counted: the house is not added twice (160000)", () => {
  const faces = ZA.buildFaces(house(), [{ x0: 200, y0: 100, x1: 300, y1: 200, name: "Courtyard" }], 0);
  const skip = skipWith({});
  assert.equal(faces[1].within, faces[0]);             // the courtyard belongs to the house
  near(ZA.countedArea(ZA.pieces(faces, skip)), 160000, 1e-6);
  near(A.gravity(faces, skip).area, 160000, 1e-6);
});
test("stairs inside a counted room are not double-counted; left out they subtract", () => {
  const stairs = { x0: 40, y0: 40, x1: 80, y1: 80, name: "Stairs" };          // 1600 units
  const counted = ZA.countedArea(ZA.pieces(ZA.buildFaces(house(), [stairs], 0), skipWith({})));
  near(counted, 160000, 1e-6);
  const left = ZA.countedArea(ZA.pieces(ZA.buildFaces(house(), [stairs], 0), skipWith({ Stairs: true })));
  near(left, 160000 - 1600, 1e-6);                     // the 1600 difference the audit asked for
});
test("a structure outside every room is counted in full", () => {
  const stairs = { x0: 420, y0: 0, x1: 440, y1: 20, name: "Balcony" };
  const area = ZA.countedArea(ZA.pieces(ZA.buildFaces(house(), [stairs], 0), skipWith({})));
  near(area, 160000 + 400, 1e-6);
});

test("map rotated by 90 degrees permutes the 16 zone areas by four zones (90 degrees = 4 x 22.5)", () => {
  // a plan that is not symmetric: one room 40..200 x 40..120 inside the house square
  const rect = [{ x: 40, y: 40 }, { x: 200, y: 40 }, { x: 200, y: 120 }, { x: 40, y: 120 }];
  const room = [{ poly: rect, area: 160 * 80, cx: 120, cy: 80, name: "" }];
  const zones = Z.ZONES_16;
  const areasAt = deg => ZA.zoneAreas(ZA.pieces(ZA.buildFaces(room, [], deg), skipWith({})), zones, { x: 200, y: 200 }, 0);
  const a0 = areasAt(0), a90 = areasAt(90);
  const total0 = a0.reduce((s, v) => s + v, 0);
  near(total0, 160 * 80, 1e-3);
  for (let i = 0; i < 16; i++) near(a90[(i + 4) % 16], a0[i], 1e-3);   // the zone at bearing b moves to b + 90
});
test("rotating the map does not change the total area", () => {
  const rect = [{ x: 40, y: 40 }, { x: 200, y: 40 }, { x: 200, y: 120 }, { x: 40, y: 120 }];
  const room = [{ poly: rect, area: 160 * 80, cx: 120, cy: 80, name: "" }];
  near(ZA.countedArea(ZA.pieces(ZA.buildFaces(room, [], 33), skipWith({}))), 160 * 80, 1e-6);
});

// Rooms are exact (rooms.js), so the zone numbers come from exact polygons.
test("exact rooms feed the zone areas: an L-shaped house (120000) totals exactly", () => {
  const walls = [[0, 0, 200, 0], [200, 0, 200, 200], [200, 200, 400, 200], [400, 200, 400, 400], [400, 400, 0, 400], [0, 400, 0, 0]]
    .map(([x1, y1, x2, y2]) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } }));
  const rooms = R.roomFaces(walls).map(r => ({ poly: r.poly, area: r.area, cx: r.cx, cy: r.cy, name: "" }));
  near(ZA.countedArea(ZA.pieces(ZA.buildFaces(rooms, [], 0), skipWith({}))), 120000, 1e-6);
});

// Audit A2 M3: a closed wall loop inside a room. Outline 400 x 300 (120000) with a 100 x 100 loop (10000).
const loopFix = () => {
  const outer = { poly: [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 0, y: 300 }], area: 120000, cx: 200, cy: 150, name: "" };
  const loop = { poly: [{ x: 150, y: 100 }, { x: 250, y: 100 }, { x: 250, y: 200 }, { x: 150, y: 200 }], area: 10000, cx: 200, cy: 150, name: "" };
  return [outer, loop];
};
test("a closed loop inside a room, answered 'Separate room': the outline is counted once (120000)", () => {
  const faces = ZA.buildFaces(loopFix(), [], 0);
  near(ZA.countedArea(ZA.pieces(faces, skipWith({}))), 120000, 1e-6);
});
test("the same loop answered 'Hole' (not counted): 110000", () => {
  const rooms = loopFix(); rooms[1].name = "Hole";
  near(ZA.countedArea(ZA.pieces(ZA.buildFaces(rooms, [], 0), skipWith({}))), 110000, 1e-6);
});
test("without the answer the loop is never added twice (the audit's 130000 is wrong)", () => {
  const total = ZA.countedArea(ZA.pieces(ZA.buildFaces(loopFix(), [], 0), skipWith({})));
  assert.notEqual(total, 130000);
});
// Audit A2: an item straddling a room edge belongs to the room that holds its first corner (Vastu Draw).
test("a structure belongs to the room with its first corner, not its centre", () => {
  const rooms = [{ poly: [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 300 }, { x: 0, y: 300 }], area: 60000, cx: 100, cy: 150, name: "" },
                 { poly: [{ x: 200, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 200, y: 300 }], area: 60000, cx: 300, cy: 150, name: "" }];
  // first corner (190, 10) is in the left room; the centre (210, 60) is in the right room
  const st = { x0: 190, y0: 10, x1: 230, y1: 110, name: "Stairs" };
  const faces = ZA.buildFaces(rooms, [st], 0);
  assert.equal(faces[2].within, faces[0]);
});
// Requirement 15: the shapes drawn on the plan and the numbers listed under it come from the same list.
test("common regions add up to the common totals, category by category", () => {
  const faces = ZA.buildFaces(house(), [], 0);
  const pcs = ZA.pieces(faces, skipWith({}));
  const c = { x: 200, y: 200 };
  const st16 = Z.ZONES_16.map((z, i) => (i % 2 ? "green" : "red"));
  const st12 = Z.ZONES_12.map((z, i) => (i % 2 ? "green" : "red"));
  const G = require("./geometry.js"), C = require("./core.js");
  const args = [pcs, st16, st12, Z.ZONES_16, Z.ZONES_12, c, 0, 0, C.commonCategory];
  const list = ZA.commonRegions(...args), totals = ZA.commonTotals(...args);
  assert.ok(list.length > 0);
  for (const k of ["green-both", "red-both", "conflict"]) near(list.filter(r => r.key === k).reduce((t, r) => t + r.w * G.area(r.poly), 0), totals[k], 1e-6);
});
