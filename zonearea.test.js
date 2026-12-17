// Project SUMV, version 0.2.3. Unit tests for zonearea.js: the inside-room rule (Vastu Draw fixture from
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
