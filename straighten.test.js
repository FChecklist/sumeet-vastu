// Project SUMV, version 0.3.0. Four tapped corners make a tilted photo straight.
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("./straighten.js");
const quad = [{ x: 10, y: 8 }, { x: 90, y: 20 }, { x: 84, y: 95 }, { x: 5, y: 80 }];

test("corners tapped in any order are put in order", () => {
  assert.deepEqual(T.orderCorners([quad[2], quad[0], quad[3], quad[1]]), quad);
});
test("the matrix maps every output corner onto the tapped corner", () => {
  const box = [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 70 }, { x: 0, y: 70 }];
  const H = T.homography(box, quad);
  box.forEach((p, i) => {
    const q = T.apply(H, p.x, p.y);
    assert.ok(Math.hypot(q.x - quad[i].x, q.y - quad[i].y) < 1e-6);
  });
});
test("warp copies the chosen part of the picture", () => {
  const data = new Uint8ClampedArray(4 * 4 * 4).fill(255);
  data[(1 * 4 + 1) * 4] = 0;
  const out = T.warp({ data, width: 4, height: 4 }, [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 3 }, { x: 1, y: 3 }], { w: 2, h: 2 });
  assert.equal(out[0], 0);
  assert.equal(out[4], 255);
});
test("corners on one line are refused", () => {
  const line = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
  assert.equal(T.warp({ data: [], width: 1, height: 1 }, line, { w: 2, h: 2 }), null);
});
test("the output is never longer than the limit", () => {
  const s = T.outputSize([{ x: 0, y: 0 }, { x: 4000, y: 0 }, { x: 4000, y: 2000 }, { x: 0, y: 2000 }], 2000);
  assert.deepEqual(s, { w: 2000, h: 1000 });
});
test("a dented or flat set of corners is refused; a tilted box is accepted", () => {
  assert.equal(T.isBox(T.orderCorners(quad)), true);
  const dent = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 40, y: 30 }, { x: 0, y: 100 }];
  assert.equal(T.isBox(T.orderCorners(dent)), false);
  assert.equal(T.isBox([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }]), false);
});
