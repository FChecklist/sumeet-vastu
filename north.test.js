// Project SUMV, version 0.3.0. North turns the drawing; old plans open with the same zone areas.
const test = require("node:test");
const assert = require("node:assert/strict");
const N = require("./north.js");
const G = require("./geometry.js");
const Z = require("./zones.js");

test("north on the right means the drawing turns 270 degrees", () => {
  assert.equal(N.mapFromNorth(90), 270);
  assert.equal(N.northFromMap(270), 90);
});
test("a dragged centre turns with the drawing", () => {
  const S = { rot: { map: 0, c16: 0, c12: 0 }, manualCentre: { x: 300, y: 200 } };
  N.setMap(S, 90);
  assert.ok(Math.abs(S.manualCentre.x - 200) < 1e-9 && Math.abs(S.manualCentre.y - 300) < 1e-9);
});
test("an old plan with both chakras turned alike keeps the same zone areas", () => {
  const house = [{ x: 40, y: 60 }, { x: 330, y: 60 }, { x: 330, y: 200 }, { x: 180, y: 200 }, { x: 180, y: 280 }, { x: 40, y: 280 }];
  const areas = (map, rot) => {
    const poly = house.map(p => N.turnPoint(p, map));
    return G.zoneRegions(poly, G.centroid(poly), Z.ZONES_16, rot).map(r => r.area);
  };
  const S = { rot: { map: 30, c16: 45, c12: 45 }, manualCentre: null };
  assert.equal(N.migrate(S), true);
  assert.deepEqual([S.rot.c16, S.rot.c12, S.rot.map], [0, 0, 345]);
  const after = areas(S.rot.map, 0);
  areas(30, 45).forEach((v, i) => assert.ok(Math.abs(v - after[i]) < 1e-6, "zone " + i));
});
test("different chakra turns are kept, so results do not change", () => {
  const S = { rot: { map: 30, c16: 10, c12: 0 }, manualCentre: null };
  assert.equal(N.migrate(S), false);
  assert.deepEqual(S.rot, { map: 30, c16: 10, c12: 0 });
});
test("upgrade: an old plan shows both chakras; a new plan keeps the user's choice", () => {
  const old = N.upgrade({ rot: { map: 0, c16: 0, c12: 0 }, show: { c16: false, c12: false } }, {});
  assert.deepEqual([old.show.c16, old.show.c12, old.show.photo, old.ui], [true, true, false, 3]);
  const now = N.upgrade({ rot: { map: 0, c16: 0, c12: 0 }, show: { c16: false, c12: true } }, { ui: 3 });
  assert.equal(now.show.c16, false);
});
test("a plan confirmed before the small-part warning stays accepted; a new one does not", () => {
  const rot = () => ({ map: 0, c16: 0, c12: 0 });
  assert.equal(N.upgrade({ rot: rot(), smallOk: false }, { ui: 3, roomsOk: true }).smallOk, true);
  assert.equal(N.upgrade({ rot: rot(), smallOk: false }, { ui: 3, roomsOk: false }).smallOk, false);
  assert.equal(N.upgrade({ rot: rot(), smallOk: false }, { ui: 3, roomsOk: true, smallOk: false }).smallOk, false);
});
