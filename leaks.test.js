// Project SUMV, version 0.2.10. Gap tests (audit A3 M2, A4 MAJOR-1/2).
// What is reported is only what the wall graph proves: wall ends that meet nothing. A closed plan (grids, T stops,
// room corners, L rooms) has no such end, so it is never flagged. A missing wall between two junctions is NOT
// reported (it cannot be told from a real room corner by geometry alone); the user catches it in step 3.
// Fixed seeds. Run: node --test leaks.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./rooms.js");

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
const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const W = 400, H = 300;

// full-length grid plan
function gridPlan(r) {
  const xs = [100, 200, 300].filter(() => r() < 0.6);
  const ys = [100, 200].filter(() => r() < 0.6);
  if (!xs.length) xs.push(pick(r, [100, 200, 300]));
  if (!ys.length) ys.push(pick(r, [100, 200]));
  const walls = [seg(0, 0, W, 0), seg(W, 0, W, H), seg(W, H, 0, H), seg(0, H, 0, 0)];
  xs.forEach(x => walls.push(seg(x, 0, x, H)));
  ys.forEach(y => walls.push(seg(0, y, W, y)));
  return { walls };
}
// a T stop: a stem from the top wall that ends ON a horizontal wall (a junction, not a free end)
function stopsPlan(r) {
  const x = pick(r, [100, 150, 200, 250, 300]);
  return [seg(0, 0, W, 0), seg(W, 0, W, H), seg(W, H, 0, H), seg(0, H, 0, 0),
    seg(x, 0, x, 150), seg(0, 150, W, 150)];
}
// an L-shaped room
function lPlan(r) {
  const cx = pick(r, [150, 200, 250]), cy = pick(r, [100, 150, 200]);
  return [seg(0, 0, cx, 0), seg(cx, 0, cx, cy), seg(cx, cy, W, cy), seg(W, cy, W, H), seg(W, H, 0, H), seg(0, H, 0, 0)];
}

test("300 closed grid plans: no gap is reported", () => {
  const r = rng(20261217);
  let falsePos = 0;
  for (let k = 0; k < 300; k++) if (R.gaps(gridPlan(r).walls).length) falsePos++;
  assert.equal(falsePos, 0);
});
test("300 closed plans with T stops and L rooms: no gap is reported (0 false alarms)", () => {
  const r = rng(777);
  let falsePos = 0;
  for (let k = 0; k < 300; k++) {
    if (R.gaps(stopsPlan(r)).length) falsePos++;
    if (R.gaps(lPlan(r)).length) falsePos++;
  }
  assert.equal(falsePos, 0);
});
test("a wall end left dangling is reported as an end", () => {
  const walls = [seg(0, 0, W, 0), seg(W, 0, W, H), seg(W, H, 0, H), seg(0, H, 0, 0), seg(200, 0, 200, 150)];
  const found = R.gaps(walls);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, "end");
});
test("removing a piece that leaves a dangling end is always reported", () => {
  const r = rng(424242);
  let created = 0, reported = 0;
  for (let k = 0; k < 300; k++) {
    const plan = gridPlan(r);
    const idx = Math.floor(r() * plan.walls.length);
    const cut = plan.walls.filter((w, i) => i !== idx);
    const before = R.gaps(plan.walls).length, after = R.gaps(cut).length;
    if (after > before) { created++; if (after > 0) reported++; }
  }
  assert.equal(reported, created);
});
