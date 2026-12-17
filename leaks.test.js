// Project SUMV, version 0.2.8. Audit A3 M2: graph-level leak detection, with the auditor's random leak generator.
// A plan is a grid of full-length walls inside the outer rectangle. A LEAK removes one wall segment between two
// nodes of the grid: the rooms on its two sides merge. A leak must be reported (never a silent loss).
// Fixed seed, so every run is the same 300 + 300 plans. Run: node --test leaks.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./rooms.js");

// Seeded PRNG (mulberry32): the same plans on every run.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const W = 400, H = 300;

// A grid plan: outer rectangle, full-height verticals at xs, full-width horizontals at ys.
function gridPlan(r) {
  const xs = [100, 200, 300].filter(() => r() < 0.6);
  const ys = [100, 200].filter(() => r() < 0.6);
  if (!xs.length) xs.push(pick(r, [100, 200, 300]));
  if (!ys.length) ys.push(pick(r, [100, 200]));
  const walls = [];
  const s = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
  walls.push(s(0, 0, W, 0), s(W, 0, W, H), s(W, H, 0, H), s(0, H, 0, 0));
  xs.forEach(x => walls.push(s(x, 0, x, H)));
  ys.forEach(y => walls.push(s(0, y, W, y)));
  return { walls, xs, ys };
}
// The interior wall segments of a grid plan, as pairs of points (between neighbouring crossings).
function interiorSegments(plan) {
  const out = [];
  plan.xs.forEach(x => {
    const cuts = [0, ...plan.ys, H].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) out.push({ wall: plan.walls.findIndex(w => w.a.x === x && w.b.x === x), a: { x, y: cuts[i] }, b: { x, y: cuts[i + 1] } });
  });
  plan.ys.forEach(y => {
    const cuts = [0, ...plan.xs, W].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) out.push({ wall: plan.walls.findIndex(w => w.a.y === y && w.b.y === y), a: { x: cuts[i], y }, b: { x: cuts[i + 1], y } });
  });
  return out;
}

test("300 closed grid plans: no gap is reported (no false alarms)", () => {
  const r = rng(20261217);
  let falsePos = 0;
  for (let k = 0; k < 300; k++) {
    const plan = gridPlan(r);
    if (R.gaps(plan.walls).length) falsePos++;
  }
  assert.equal(falsePos, 0);
});

test("300 random leaks: every leak is reported; 0 silent losses", () => {
  const r = rng(424242);
  let flagged = 0, silent = 0, lost = 0;
  for (let k = 0; k < 300; k++) {
    const plan = gridPlan(r);
    const before = R.roomFaces(plan.walls).length;
    const segs = interiorSegments(plan);
    const victim = pick(r, segs);
    // remove the victim's wall segment: cut the wall into the parts that remain
    const cut = [];
    plan.walls.forEach((w, i) => {
      if (i !== victim.wall) { cut.push(w); return; }
      const sx = w.a.x, sy = w.a.y, ex = w.b.x, ey = w.b.y;
      const horizontal = sy === ey;
      const a = horizontal ? victim.a.x : victim.a.y, b = horizontal ? victim.b.x : victim.b.y;
      const from = horizontal ? sx : sy, to = horizontal ? ex : ey;
      const mk = (p, q) => (horizontal ? { a: { x: p, y: sy }, b: { x: q, y: sy } } : { a: { x: sx, y: p }, b: { x: sx, y: q } });
      if (a > from) cut.push(mk(from, a));
      if (b < to) cut.push(mk(b, to));
    });
    const after = R.roomFaces(cut).length;
    const found = R.gaps(cut).length > 0;
    if (found) flagged++;
    if (after < before && !found) silent++;
    if (after < before) lost++;
  }
  assert.equal(silent, 0, "silent room losses");
  assert.equal(flagged, 300, "every leak must be reported (flagged " + flagged + ")");
  assert.ok(lost > 150, "most leaks lose a room (lost " + lost + ")");
});

test("a leak between two T junctions is reported as the missing segment", () => {
  // a 400 x 300 box with one full interior wall at x = 200, then its middle segment removed
  const s = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
  const walls = [s(0, 0, 400, 0), s(400, 0, 400, 300), s(400, 300, 0, 300), s(0, 300, 0, 0), s(200, 0, 200, 100), s(200, 200, 200, 300)];
  const g = R.gaps(walls).filter(x => x.kind === "leak");
  assert.ok(g.length >= 1);
  const seg = g[0];
  assert.ok(Math.abs(seg.a.x - 200) < 1e-9 && Math.abs(seg.b.x - 200) < 1e-9, "the gap is the missing piece at x = 200");
});

// Honest limit (audit A3 M2): an L-shaped single room has a concave corner whose missing branch looks exactly like a
// leak. It is reported as a possible leak; the user confirms it with 'These open walls are intended'.
test("an L-shaped single room is reported as a possible leak (the user confirms it is intended)", () => {
  const s = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
  const L = [s(0, 0, 200, 0), s(200, 0, 200, 200), s(200, 200, 400, 200), s(400, 200, 400, 400), s(400, 400, 0, 400), s(0, 400, 0, 0)];
  assert.ok(R.gaps(L).length >= 1);
});
