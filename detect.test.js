// Project SUMV, version 0.2.14. Unit tests for detect.js (inner walls from synthetic plan pixels).
const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("./detect.js");

// Build RGBA pixels: white background, black lines of 3px thickness.
function plan(w, h, lines) {
  const px = new Uint8Array(w * h * 4).fill(255);
  for (const [x1, y1, x2, y2] of lines) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const inH = y1 === y2 && Math.abs(y - y1) <= 1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
      const inV = x1 === x2 && Math.abs(x - x1) <= 1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
      if (inH || inV) { const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
    }
  }
  return px;
}

test("outer rectangle gives 4 walls", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [[20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20]]);
  const r = D.detectWalls(px, w, h);
  assert.equal(r.walls.length, 4);
});
test("inner walls are found: outer box plus one inner horizontal and one inner vertical gives 6", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [
    [20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20],
    [20, 80, 180, 80],   // inner horizontal
    [100, 20, 100, 140]  // inner vertical
  ]);
  const r = D.detectWalls(px, w, h);
  assert.ok(r.walls.length > 4, "walls " + r.walls.length);
  assert.equal(r.walls.length, 6);
});
test("blank image gives no walls", () => {
  const px = new Uint8Array(100 * 100 * 4).fill(255);
  assert.equal(D.detectWalls(px, 100, 100).walls.length, 0);
});
test("bounding box covers the outer walls", () => {
  const w = 200, h = 160;
  const px = plan(w, h, [[20, 20, 180, 20], [180, 20, 180, 140], [180, 140, 20, 140], [20, 140, 20, 20]]);
  const b = D.detectWalls(px, w, h).box;
  assert.ok(b.x0 <= 21 && b.x1 >= 179 && b.y0 <= 21 && b.y1 >= 139);
});

// A four-room plan with thick lines, optionally tilted, whose inner walls stop short of the outer wall.
function fourRooms(deg, short) {
  const w = 800, h = 640, px = new Uint8Array(w * h * 4).fill(255);
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), g = short || 0;
  const boxes = [[100, 100, 700, 110], [100, 530, 700, 540], [100, 100, 110, 540], [690, 100, 700, 540],
    [395, 110 + g, 405, 530 - g], [110 + g, 315, 690 - g, 325]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = 400 + (x - 400) * c + (y - 320) * s, v = 320 - (x - 400) * s + (y - 320) * c;
    if (boxes.some(b => u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3])) { const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
  }
  return { px, w, h };
}
const R = require("./rooms.js");
// the same steps as the app: read, scale to the drawing, snap ends, join
function roomsOf(deg, short) {
  const p = fourRooms(deg, short), det = D.detectWalls(p.px, p.w, p.h), k = 360 / 800;
  const joined = R.suggestWalls(det, (x, y) => ({ x: 20 + x * k, y: 20 + y * k }));
  return { rooms: R.roomFaces(joined), joined };
}
for (const deg of [0, 3, -7, 12]) {
  test(`four rooms are found on a plan tilted ${deg} degrees`, () => {
    const r = roomsOf(deg, 0);
    assert.equal(r.rooms.length, 4);
    assert.equal(R.openEnds(r.joined).length, 0, "no loose ends");
    assert.ok(R.coverage(r.joined, r.rooms) > 0.9);
  });
}
test("inner walls that stop just short of the outer wall are joined", () => {
  assert.equal(roomsOf(0, 14).rooms.length, 4);
});
// Audit of 593b7b5: a tight crop must not lose the outer walls.
for (const [margin, inner] of [[0.005, true], [0.01, true], [0.025, true], [0.01, false], [0.025, false]]) {
  test(`outer walls are kept on a crop with ${margin * 100}% margin${inner ? "" : ", no inner walls"}`, () => {
    const w = 800, h = 640, x0 = Math.ceil(w * margin), y0 = Math.ceil(h * margin), x1 = w - 1 - x0, y1 = h - 1 - y0;
    const lines = [[x0 + 1, y0 + 1, x1 - 1, y0 + 1], [x1 - 1, y0 + 1, x1 - 1, y1 - 1], [x1 - 1, y1 - 1, x0 + 1, y1 - 1], [x0 + 1, y1 - 1, x0 + 1, y0 + 1]];
    if (inner) lines.push([x0 + 1, 320, x1 - 1, 320], [400, y0 + 1, 400, y1 - 1]);
    const walls = D.detectWalls(plan(w, h, lines), w, h).walls;
    assert.equal(walls.length, lines.length);
  });
}
test("a sheet frame standing clear of the plan is still dropped", () => {
  const px = plan(800, 640, [[8, 8, 791, 8], [791, 8, 791, 631], [791, 631, 8, 631], [8, 631, 8, 8], [200, 160, 600, 160], [600, 160, 600, 480], [600, 480, 200, 480], [200, 480, 200, 160]]);
  assert.equal(D.detectWalls(px, 800, 640).walls.length, 4);
});

// 0.5.0: words written on a plan are not walls. Block letters and a joined-up word with a head line (as in Hindi)
// are drawn as pixel shapes, so the test needs no font.
test("words on the plan are not read as walls", () => {
  const w = 800, h = 640;
  const walls = [[100, 100, 700, 100], [700, 100, 700, 540], [700, 540, 100, 540], [100, 540, 100, 100], [400, 100, 400, 540]];
  const words = [];
  for (let i = 0; i < 7; i++) {                                        // seven letters like 'H', 4 px apart
    const x = 160 + i * 24;
    words.push([x, 200, x, 232], [x + 20, 200, x + 20, 232], [x, 216, x + 20, 216]);
  }
  words.push([470, 300, 640, 300]);                                    // the head line of a Hindi word
  for (let x = 480; x <= 630; x += 25) words.push([x, 300, x, 336]);   // its letters hang from it
  const found = D.detectWalls(plan(w, h, walls.concat(words)), w, h).walls;
  assert.equal(found.length, walls.length, JSON.stringify(found));
});
test("a short dashed wall and two walls side by side are still read", () => {
  const w = 800, h = 640, lines = [[100, 100, 700, 100], [700, 100, 700, 540], [700, 540, 100, 540], [100, 540, 100, 100]];
  for (let x = 110; x < 690; x += 24) lines.push([x, 320, x + 19, 320]);     // dashes
  assert.equal(D.detectWalls(plan(w, h, lines), w, h).walls.length, 5);
  const pair = [[100, 100, 700, 100], [100, 130, 700, 130]];
  assert.equal(D.detectWalls(plan(w, h, pair), w, h).walls.length, 2);
});
