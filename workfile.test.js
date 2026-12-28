// Project SUMV, version 0.6.0. Change CHG-SUMV-20261228-001. The work file: what is saved is what is opened. Run: node --test workfile.test.js
// All data here is made up.
const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("./workfile.js");

const state = () => ({
  step: 3, done: { 1: true, 2: true, 3: false, 4: false, 5: false },
  img: { w: 800, h: 600, name: "made-up.png", f: { s: 0.45, ox: 20, oy: 65 }, id: "a1" },
  walls: [{ a: { x: 20, y: 65 }, b: { x: 380, y: 65 }, src: "traced" }], rooms: { r1: { type: "Kitchen" } }, stairs: [], outdoor: [], rot: { map: 15, c16: 0, c12: 0 }
});
const picture = "data:image/png;base64,iVBORw0KGgo=";

test("round trip: state and picture come back exactly", () => {
  const back = W.unpack(W.pack(state(), picture, "0.6.0"));
  assert.deepEqual(back, { state: state(), picture });
});
test("round trip without a picture", () => {
  const s = Object.assign(state(), { img: null });
  assert.deepEqual(W.unpack(W.pack(s, null, "0.6.0")), { state: s, picture: null });
});
test("anything that is not a whole work file is refused", () => {
  const good = JSON.parse(W.pack(state(), picture, "0.6.0"));
  const bad = [
    "", "not json", "null", "[]", "{}",
    JSON.stringify({ ...good, app: "other" }), JSON.stringify({ ...good, format: 2 }),
    JSON.stringify({ ...good, picture: "https://example.com/x.png" }), JSON.stringify({ ...good, picture: null }),
    JSON.stringify({ ...good, state: { ...good.state, walls: [{ a: { x: 1 }, b: null }] } }),
    JSON.stringify({ ...good, state: { ...good.state, step: 9 } }),
    W.pack(state(), picture, "0.6.0").slice(0, 100)
  ];
  bad.forEach(t => assert.equal(W.unpack(t), null, t.slice(0, 60)));
});
