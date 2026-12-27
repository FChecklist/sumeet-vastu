// Project SUMV, version 0.2.14. Table-driven tests for invalidate.js (audit B3 MJ-B3-2): every change clears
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

// ---- A6 MJ-A6-1: the class fix. One table of user-made state; every trigger is checked generically. ----
const FULL = () => ({
  img: { href: "x", w: 100, h: 80 }, walls: [{ a: { x: 1, y: 1 }, b: { x: 2, y: 2 } }, { a: { x: 2, y: 2 }, b: { x: 3, y: 3 } }],
  rooms: { "1_1": { type: "Bedroom" } }, holes: { "1_1": "hole" }, stairs: [{ x0: 1, y0: 1, x1: 5, y1: 5, kind: "Stairs" }],
  outdoor: [{ x0: 1, y0: 1, x1: 5, y1: 5, type: "Verandah" }], leaveOut: { Verandah: false }, measured: true, perFt: 20,
  rot: { map: 10, c16: 5, c12: 0 }, manualCentre: { x: 9, y: 9 }, centreSig: "s", sel: "1_1",
  done: { 1: true, 2: true, 3: true, 4: true, 5: true }, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true,
  outdoorOk: true, centreOk: true, openIntended: true
});
// the trigger name -> the confirmation kind the app applies
const KIND = { "new-picture-keep": "picture-replace-keep", "new-picture": "picture-replace-restart", "pdf-page": "pdf-page-restart", "remove-keep": "picture-remove-keep", "remove-all": "picture-remove-all", "start-over": "start-over" };
const countOf = (S) => Object.fromEntries(I.ORDER.map(k => [k, I.ITEMS[k].count(S)]));

for (const trigger of Object.keys(I.TRIGGERS)) {
  test(`generic: '${trigger}' removes exactly what its question lists, keeps the rest, and names each removal`, () => {
    const S = FULL();
    const before = countOf(S);
    const d = I.describeTrigger(S, trigger);
    const text = I.removalText(S, trigger);
    I.applyInvalidation(S, KIND[trigger]);
    const after = countOf(S);
    const cleared = I.ORDER.filter(k => before[k] > 0 && after[k] === 0);
    const listed = d.removes.map(r => r.key);
    assert.deepEqual(cleared.slice().sort(), listed.slice().sort(), "cleared equals listed");
    for (const r of d.removes) assert.ok(text.includes(r.label), "the question names " + r.label);
    for (const k of d.keeps) assert.equal(after[k], before[k], "kept: " + k);
  });
}
test("every item is either cleared or kept by each trigger (none is silently left out of the table)", () => {
  for (const trigger of Object.keys(I.TRIGGERS)) {
    const t = I.TRIGGERS[trigger];
    const covered = new Set([...t.clears, ...t.keeps]);
    for (const k of I.ORDER) if (k !== "picture") assert.ok(covered.has(k), trigger + " does not say what happens to " + k);
  }
});
test("a new picture with only stairs drawn still asks (no walls needed), and names the stairs", () => {
  const S = FULL(); S.walls = []; S.rooms = {}; S.holes = {}; S.outdoor = []; S.stairs = [{ x0: 1, y0: 1, x1: 5, y1: 5, kind: "Stairs" }];
  assert.equal(I.describeTrigger(S, "new-picture").asks, true);
  assert.ok(I.removalText(S, "new-picture").includes("stairs and lifts"));
});
test("nothing user-made: no question", () => {
  const S = FULL(); S.walls = []; S.rooms = {}; S.holes = {}; S.stairs = []; S.outdoor = []; S.manualCentre = null;
  assert.equal(I.describeTrigger(S, "new-picture").asks, false);
  assert.equal(I.removalText(S, "new-picture"), "");
});

// ---- A8 F1 (0.2.12): the what-counts choices are user-made state: Start over names them, undo restores them ----
test("the default what-counts choices are not a change (Stairs stored as false is the same as not stored)", () => {
  const S = FULL(); S.leaveOut = Object.assign({}, I.DEFAULT_LEAVE, { Stairs: false, Shaft: false, Lift: false });
  assert.equal(I.ITEMS.leaveOut.count(S), 0);
  S.walls = []; S.rooms = {}; S.holes = {}; S.stairs = []; S.outdoor = []; S.manualCentre = null; S.img = null;
  assert.equal(I.describeTrigger(S, "start-over").removes.some(r => r.key === "leaveOut"), false);
});
test("Start over names a changed what-counts choice, with the names of the choices", () => {
  const S = FULL(); S.leaveOut = Object.assign({}, I.DEFAULT_LEAVE, { Balcony: false, Lift: true });
  const d = I.describeTrigger(S, "start-over");
  const r = d.removes.find(x => x.key === "leaveOut");
  assert.ok(r, "leaveOut is listed");
  assert.equal(r.text, "what counts in the zone area (Balcony counted, Lift left out)");
  assert.ok(I.removalText(S, "start-over").includes("Balcony counted"));
});
test("the default what-counts choices equal area.js (the zone-area rule)", () => {
  const A = require("./area.js");
  assert.deepEqual(I.DEFAULT_LEAVE, A.DEFAULT_LEAVE_OUT);
});
test("Start over resets the what-counts choices to the defaults (undo is tested in e2e/audit-b8.spec.js)", () => {
  const S = FULL(); S.leaveOut = Object.assign({}, I.DEFAULT_LEAVE, { Balcony: false });
  I.applyInvalidation(S, "start-over");
  assert.deepEqual(S.leaveOut, I.DEFAULT_LEAVE);
  assert.equal(I.ITEMS.leaveOut.count(S), 0);
});

// ---- SUM-01 (audit 21 Dec 2026): a step is not "done" once a tick it needs is off ----
test("SUM-01: a changed or new stair un-confirms steps 3, 4 and 5", () => {
  const S = full(); S.stairsOk = false;
  assert.deepEqual(I.reconcileDone(S), [3, 4, 5]);
  assert.deepEqual(S.done, { 1: true, 2: true, 3: false, 4: false, 5: false });
});
test("SUM-01: unticking rooms or bathrooms un-confirms steps 3, 4 and 5", () => {
  for (const flag of ["roomsOk", "bathsOk"]) {
    const S = full(); S[flag] = false;
    assert.deepEqual(I.reconcileDone(S), [3, 4, 5], flag);
  }
});
test("SUM-01: a changed or new outdoor area un-confirms steps 4 and 5 and keeps step 3", () => {
  const S = full(); S.outdoorOk = false;
  assert.deepEqual(I.reconcileDone(S), [4, 5]);
  assert.equal(S.done[3], true);
});
test("SUM-01: with step 1 not done, no later step stays done", () => {
  const S = full(); S.done[1] = false;
  assert.deepEqual(I.reconcileDone(S), [2, 3, 4, 5]);
  assert.deepEqual(S.done, { 1: false, 2: false, 3: false, 4: false, 5: false });
});
test("SUM-01: with step 2 not done, or the walls tick off, steps 2 to 5 do not stay done", () => {
  const A = full(); A.done[2] = false;
  assert.deepEqual(I.reconcileDone(A), [3, 4, 5]);
  const B = full(); B.wallsOk = false;
  assert.deepEqual(I.reconcileDone(B), [2, 3, 4, 5]);
  assert.equal(B.done[1], true);
});
test("SUM-01: nothing changes while every tick is on", () => {
  const S = full();
  assert.deepEqual(I.reconcileDone(S), []);
  assert.deepEqual(S.done, full().done);
});
test("SUM-01: with step 3 not done, steps 4 and 5 do not stay done", () => {
  const S = full(); S.done[3] = false; S.stairsOk = false;
  assert.deepEqual(I.reconcileDone(S), [4, 5]);
});
test("SUM-01: the current step moves back to the first unconfirmed step, only when something is drawn", () => {
  const S = full(); S.step = 5; S.done[3] = S.done[4] = S.done[5] = false;
  assert.equal(I.stepBack(S), true);
  assert.equal(S.step, 3);
  assert.equal(I.stepBack(S), false);
  const E = full(); E.step = 5; E.done[3] = false; E.walls = []; E.stairs = []; E.outdoor = [];
  assert.equal(I.stepBack(E), false);
  assert.equal(E.step, 5);
});

test("a wall edit keeps walls the user had accepted", () => {
  const I2 = require("./invalidate.js");
  const S = { walls: [{ src: "suggested" }, { src: "traced" }], wallsOk: true, done: {} };
  I2.applyInvalidation(S, "wall-edit");
  assert.deepEqual(S.walls.map(w => w.src), ["traced", "traced"]);
  const T = { walls: [{ src: "suggested" }], wallsOk: false, done: {} };
  I2.applyInvalidation(T, "wall-edit");
  assert.equal(T.walls[0].src, "suggested");
});

// 0.5.0: walls the app only suggested are not the user's work, so nothing is asked or listed for them.
test("suggested walls that were never kept are not counted as drawn walls", () => {
  const I = require("./invalidate.js");
  const S = { walls: [{ src: "suggested" }, { src: "suggested" }], rooms: {}, holes: {}, stairs: [], outdoor: [], rot: { map: 0, c16: 0, c12: 0 }, leaveOut: null, wallsOk: false };
  assert.equal(I.describeTrigger(S, "pdf-page").asks, false);
  S.walls.push({ src: "traced" });
  assert.match(I.removalText(S, "pdf-page"), /1 drawn wall\./);
  S.wallsOk = true;
  assert.match(I.removalText(S, "pdf-page"), /3 drawn walls\./);
});
