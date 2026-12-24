// Project SUMV, version 0.2.14. Unit tests: owner sample (Bar graph.xlsx), geometry, rules. Run: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("./core.js");
const Z = require("./zones.js");
const G = require("./geometry.js");

// Owner sample, sheet 'Bar Graph', zones in sheet order NE..NNE
const SAMPLE = [12047, 39431, 30529, 28770, 10414, 6687, 6194, 5652, 16462, 39405, 39525, 28345, 5520, 1220, 1115, 1313];
const close = (a, b, eps = 0.05) => Math.abs(a - b) < eps;

test("sample total is 272629", () => {
  assert.equal(SAMPLE.reduce((s, v) => s + v, 0), 272629);
});
test("sample AVG 17039.3125, UPPER 28282.15625, LOWER 9077.15625 (sheet values)", () => {
  const s = C.summary(SAMPLE);
  assert.ok(close(s.avg, 17039.3125, 0.001));
  assert.ok(close(s.upper, 28282.15625, 0.001));
  assert.ok(close(s.lower, 9077.15625, 0.001));
  assert.equal(s.max, 39525);
  assert.equal(s.min, 1115);
});
test("sample colours: green above UPPER, red below LOWER, strict", () => {
  const s = C.summary(SAMPLE);
  const col = SAMPLE.map(a => C.classify(a, s).colour);
  // W 39525 and WSW 39405 and ENE 39431 are above upper; SE 10414 is above lower but below avg -> neutral
  assert.equal(col[10], "green"); // W
  assert.equal(col[9], "green");  // WSW
  assert.equal(col[1], "green");  // ENE
  assert.equal(col[4], "neutral"); // SE 10414 between LOWER 9077 and UPPER 28282
  assert.equal(col[14], "red");   // N 1115 < LOWER
  assert.equal(col[13], "red");   // NNW 1220 < LOWER
});
test("borderline within 1 percent of a threshold", () => {
  const s = { upper: 1000, lower: 100 };
  assert.equal(C.classify(1005, s).borderline, true);
  assert.equal(C.classify(1011, s).borderline, false);
  assert.equal(C.classify(1000, s).colour, "neutral"); // equal is not strictly above
});
test("shares add to 100 percent", () => {
  const sh = C.shares(SAMPLE, 272629);
  assert.ok(close(sh.reduce((s, v) => s + v, 0), 100, 1e-6));
});
test("common category: green-green, red-red, conflict", () => {
  assert.equal(C.commonCategory("green", "green"), "green-both");
  assert.equal(C.commonCategory("red", "red"), "red-both");
  assert.equal(C.commonCategory("green", "red"), "conflict");
  assert.equal(C.commonCategory("red", "green"), "conflict");
  assert.equal(C.commonCategory("neutral", "green"), null);
});

// Zone tables
test("16 zones of 22.5 degrees, centred on named directions, N centred on 0", () => {
  assert.equal(Z.ZONES_16.length, 16);
  const n = Z.ZONES_16.find(z => z.name === "N");
  assert.equal(n.centre, 0);
  assert.equal(n.width, 22.5);
  assert.equal(Z.ZONES_16[0].name, "NE");
  assert.equal(Z.ZONES_16[15].name, "NNE");
});
test("12 zones of 30 degrees, centres every 30 degrees (owner-confirmed)", () => {
  assert.equal(Z.ZONES_12.length, 12);
  Z.ZONES_12.forEach((z, i) => assert.equal(z.centre, i * 30));
});

// Geometry
test("wedge clipping of a square gives exact areas that sum to the square", () => {
  const sq = [{ x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }]; // 100 x 100
  const regions = G.zoneRegions(sq, { x: 0, y: 0 }, Z.ZONES_12, 0, 1e4);
  const total = regions.reduce((s, r) => s + r.area, 0);
  assert.ok(close(total, 10000, 0.5), "sum " + total);
});
test("north zone of a square centred on origin covers the top wedge", () => {
  const sq = [{ x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }];
  const r = G.zoneRegions(sq, { x: 0, y: 0 }, [{ name: "N", centre: 0, width: 90 }], 0, 1e4);
  // Screen y grows downward, so north is the -y side. A 90-degree wedge from centre hits 1/4 of the square.
  assert.ok(close(r[0].area, 2500, 1.0), "area " + r[0].area);
});
test("layer rotation moves the zone: rotating by 90 changes the N zone area", () => {
  const plan = [{ x: 5, y: -60 }, { x: 20, y: -60 }, { x: 20, y: -10 }, { x: 5, y: -10 }]; // thin block, north-leaning (not symmetric)
  const z = [{ name: "N", centre: 0, width: 30 }];
  const a0 = G.zoneRegions(plan, { x: 0, y: 0 }, z, 0, 1e4)[0].area;
  const a90 = G.zoneRegions(plan, { x: 0, y: 0 }, z, 90, 1e4)[0].area;
  assert.ok(a0 > 0 && a90 < a0, `a0 ${a0} a90 ${a90}`);
});
test("centroid of a rectangle is its centre", () => {
  const c = G.centroid([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 }]);
  assert.ok(close(c.x, 2, 1e-9) && close(c.y, 1, 1e-9));
});
test("common region: intersect a zone region with the other chakra's wedge", () => {
  const sq = [{ x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }];
  const r16 = G.zoneRegions(sq, { x: 0, y: 0 }, [{ name: "N", centre: 0, width: 90 }], 0, 1e4)[0];
  const w12 = G.wedge({ x: 0, y: 0 }, -45, 45, 1e4); // 90 degree wedge centred on north
  const common = G.clipByConvex(r16.poly, w12);
  // Both are the same north 90-degree wedge, so the overlap equals the zone area
  assert.ok(close(G.area(common), r16.area, 0.5));
});

// Element colours (owner image, 17 Dec 2026). Data in zones.js; owner to confirm.
test("element table: 3 blue, 3 green, 2 red, 2 yellow, 6 null (NE is the uncertain zone)", () => {
  const count = {};
  Z.ZONES_16.forEach(z => { const k = z.elementColour || "null"; count[k] = (count[k] || 0) + 1; });
  assert.deepEqual(count, { blue: 3, green: 3, red: 2, yellow: 2, null: 6 });
  const ne = Z.ZONES_16.find(z => z.name === "NE");
  assert.equal(ne.uncertain, true);
  assert.equal(ne.elementColour, null);
});
test("element colours are only on the zones the owner image colours", () => {
  const coloured = Z.ZONES_16.filter(z => z.element).map(z => z.name).sort();
  assert.deepEqual(coloured, ["E", "ENE", "ESE", "N", "NNE", "NNW", "SE", "SSE", "SSW", "SW"]);
  assert.equal(Z.ZONES_12.some(z => z.element), false); // 12-zone chakra: no invented colours
});
