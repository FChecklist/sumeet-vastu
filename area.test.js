// Project SUMV, version 0.2.10. Unit tests for area.js: the same numbers as Vastu Draw's engine tests
// (engine.test.js and edit.test.js at commit 3b91503). Run: node --test area.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("./area.js");

const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

// Vastu Draw app.js fresh().leaveOut, copied exactly (true = not counted).
const VD_LEAVE_OUT = { Balcony: true, Terrace: true, "Open area": true, Garage: true, Verandah: true };

test("defaults equal Vastu Draw: 5 left out, 4 counted by default", () => {
  assert.deepEqual(A.DEFAULT_LEAVE_OUT, VD_LEAVE_OUT);
  assert.equal(A.leftOut("Courtyard"), false);
  assert.equal(A.leftOut("Stairs"), false);
  assert.equal(A.leftOut("Shaft"), false);
  assert.equal(A.leftOut("Lift"), false);
  assert.equal(A.leftOut("Balcony"), true);
  assert.equal(A.leftOut("Kitchen"), false);       // rooms always count
});
test("COUNTABLE list equals Vastu Draw's", () => {
  assert.deepEqual(A.COUNTABLE, ["Balcony", "Verandah", "Terrace", "Courtyard", "Stairs", "Shaft", "Lift", "Garage", "Open area"]);
});

// engine.test.js: 'a closed rectangle is one room with its centre in the middle'
test("a closed rectangle (400 x 300) gives centre (200, 150)", () => {
  const c = A.gravity([{ area: 120000, centre: { x: 200, y: 150 } }]);
  near(c.x, 200); near(c.y, 150); near(c.area, 120000);
});
// engine.test.js: 'an inner wall makes two rooms ... centre of gravity'
test("an inner wall at x = 250 gives two rooms and the same centre (200, 150)", () => {
  const faces = [{ area: 75000, centre: { x: 125, y: 150 } }, { area: 45000, centre: { x: 325, y: 150 } }];
  const c = A.gravity(faces);
  near(c.x, 200); near(c.y, 150); near(c.area, 120000);
});
// engine.test.js: 'an L-shaped home has the right area and centre of gravity'
test("an L-shaped home (area 120000) has centre (166.67, 233.33)", () => {
  const faces = [{ area: 40000, centre: { x: 100, y: 100 } }, { area: 80000, centre: { x: 200, y: 300 } }];
  const c = A.gravity(faces);
  near(c.x, 166.67, 0.01); near(c.y, 233.33, 0.01); near(c.area, 120000);
});
test("no counted area gives null, as in Vastu Draw", () => {
  assert.equal(A.gravity([]), null);
  assert.equal(A.gravity([{ area: 100, centre: { x: 1, y: 1 }, name: "Balcony" }], f => f.name === "Balcony"), null);
});
// A left-out face does not move the centre (weight 0).
test("a left-out balcony does not move the centre; counted, it does", () => {
  const room = { area: 120000, centre: { x: 200, y: 150 }, name: "Living" };
  const balcony = { area: 30000, centre: { x: 400, y: 150 }, name: "Balcony" };
  const skip = f => A.leftOut(f.name);
  near(A.gravity([room, balcony], skip).x, 200);
  near(A.gravity([room, balcony], () => false).x, 240);
});

// edit.test.js: 'centreMoved: same centre or no rooms is not a move; a real shift or a lost centre is'
test("centreMoved: same centre or no rooms is not a move; a real shift or a lost centre is", () => {
  assert.equal(A.centreMoved(null, null), false);
  assert.equal(A.centreMoved({ x: 1, y: 1 }, { x: 1, y: 1 }), false);
  assert.equal(A.centreMoved({ x: 1, y: 1 }, { x: 1.01, y: 1 }), false);
  assert.equal(A.centreMoved({ x: 1, y: 1 }, { x: 5, y: 1 }), true);
  assert.equal(A.centreMoved({ x: 1, y: 1 }, null), true);
  assert.equal(A.centreMoved(null, { x: 1, y: 1 }), true);
});
// edit.test.js: renaming leaves the centre; moving a wall moves it (same faces, different names / centre)
test("centreMoved with rooms: renaming leaves the centre; moving a wall moves it", () => {
  const before = A.gravity([{ area: 120000, centre: { x: 200, y: 150 }, name: "" }]);
  const renamed = A.gravity([{ area: 120000, centre: { x: 200, y: 150 }, name: "Study" }]);
  assert.equal(A.centreMoved(before, renamed), false);
  const moved = A.gravity([{ area: 120000, centre: { x: 200, y: 250 }, name: "" }]);
  assert.equal(A.centreMoved(before, moved), true);
});

// Centre tolerance: Vastu Draw's rule when the scale is set, 0.25% of the diagonal when it is not.
test("centre tolerance with the scale set is perFt * 0.05 (Vastu Draw)", () => {
  assert.equal(A.centreTolerance(20, 565.685), 1);          // perFt 20 plan units per foot -> 0.05 ft = 1 unit
  assert.equal(A.centreTolerance(10, 999), 0.5);
});
test("centre tolerance without the scale is 0.25 percent of the plan diagonal", () => {
  const diag = Math.hypot(400, 400);
  near(A.centreTolerance(null, diag), 0.0025 * diag, 1e-9);
  near(A.centreTolerance(null, 400 * Math.SQRT2), 1.41421356, 1e-6);
});

// Audit A2: the scale input is read exactly, or refused.
test("parseFeet reads feet, feet-inches, fractions and inches", () => {
  assert.equal(A.parseFeet("15"), 15);
  assert.equal(A.parseFeet("15.5"), 15.5);
  near(A.parseFeet("15'2"), 15 + 2 / 12, 1e-12);
  near(A.parseFeet("15'2 1/2"), 15 + 2.5 / 12, 1e-12);
  near(A.parseFeet("15 ft"), 15, 1e-12);
  near(A.parseFeet("6 in"), 0.5, 1e-12);
  near(A.parseFeet("6\""), 0.5, 1e-12);
  near(A.parseFeet("15 1/2"), 15.5, 1e-12);
});
test("parseFeet refuses what it cannot read", () => {
  assert.ok(Number.isNaN(A.parseFeet("abc")));
  assert.ok(Number.isNaN(A.parseFeet("15'2 1/0")));
  assert.ok(Number.isNaN(A.parseFeet("")));
});

test("inches of 12 or more are refused, not read as feet-inches", () => {
  assert.ok(Number.isNaN(A.parseFeet("15'14")));
  assert.ok(Number.isNaN(A.parseFeet("15'12")));
  near(A.parseFeet("15'11 1/2"), 15 + 11.5 / 12, 1e-12);
});
