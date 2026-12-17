// Project SUMV, version 0.2.9. Table-driven tests for invalidate.js (audit B3 MJ-B3-2): every change clears
// the confirmations it makes false, and nothing else. Run: node --test invalidate.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const I = require("./invalidate.js");

const full = () => ({
  img: { href: "x" }, walls: [{ a: { x: 1, y: 1 }, b: { x: 2, y: 2 } }], rooms: { k: { type: "Bedroom" } },
  stairs: [{ x0: 1 }], outdoor: [{ x0: 1 }], holes: { k: "hole" }, sel: "k", manualCentre: { x: 1, y: 1 }, centreSig: "sig",
  done: { 1: true, 2: true, 3: true, 4: true, 5: true },
  wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true, centreOk: true, openIntended: true
});
const FLAGS = ["wallsOk", "roomsOk", "bathsOk", "stairsOk", "outdoorOk", "centreOk", "openIntended"];

const cases = [
  // kind, expected done steps cleared, expected drawing cleared, whether the picture is cleared
  { kind: "wall-edit", done: [2, 3, 4, 5], drawing: false, img: false, keepsDone1: true },
  { kind: "map-turn", done: [], drawing: false, img: false, keepsDone1: true, onlyFlags: ["centreOk"] },
  { kind: "counted-set", done: [], drawing: false, img: false, keepsDone1: true, onlyFlags: ["centreOk"] },
  { kind: "picture-remove-keep", done: [1, 2, 3, 4, 5], drawing: false, img: false },
  { kind: "picture-replace-keep", done: [1, 2, 3, 4, 5], drawing: false, img: false },
  { kind: "picture-replace-restart", done: [1, 2, 3, 4, 5], drawing: true, img: false },
  { kind: "picture-remove-all", done: [1, 2, 3, 4, 5], drawing: true, img: false },
  { kind: "start-over", done: [1, 2, 3, 4, 5], drawing: true, img: true }
];

for (const c of cases) {
  test(`${c.kind} clears the right confirmations`, () => {
    const S = full();
    I.applyInvalidation(S, c.kind);
    for (const n of [1, 2, 3, 4, 5]) {
      assert.equal(!!S.done[n], !c.done.includes(n), `done ${n}`);
    }
    const flagsCleared = c.onlyFlags || FLAGS;
    for (const f of FLAGS) {
      if (flagsCleared.includes(f)) assert.equal(!!S[f], false, f + " should be cleared");
      else assert.equal(!!S[f], true, f + " should be kept");
    }
    if (c.drawing) {
      assert.deepEqual(S.walls, []); assert.deepEqual(S.rooms, {}); assert.deepEqual(S.stairs, []);
      assert.deepEqual(S.outdoor, []); assert.deepEqual(S.holes, {});
    } else {
      assert.equal(S.walls.length, 1, "walls kept");
    }
    if (c.img) assert.equal(S.img, null); else assert.ok(S.img);
  });
}
test("an unknown change is an error, not a silent no-op", () => {
  assert.throws(() => I.applyInvalidation(full(), "made-up"));
});
test("a wall edit keeps the picture and the picture step", () => {
  const S = full(); I.applyInvalidation(S, "wall-edit");
  assert.ok(S.img); assert.equal(S.done[1], true);
});
