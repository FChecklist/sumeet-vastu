/* Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25.
   Purpose: score automatic detection against a hand-marked truth file, following the accuracy definition:
   tolerance T = 1.5% of the true outline's diagonal; outline = overlap (IoU); walls = F1 by LENGTH covered;
   doors, windows, stairs = F1 by count. Pure maths, no files, so it can be tested on made-up shapes. */
const len = l => Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]);
const f1 = (p, r) => (p + r ? 2 * p * r / (p + r) : 0);
function tolerance(truth) {
  const xs = truth.outline.map(p => p[0]), ys = truth.outline.map(p => p[1]);
  return 0.015 * Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}
function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// Overlap of two polygons, counted on a grid of sample points.
function polyIoU(a, b, grid = 400) {
  if (!a || a.length < 3 || !b || b.length < 3) return 0;
  const all = a.concat(b);
  const x0 = Math.min(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1]));
  const step = Math.max(Math.max(...all.map(p => p[0])) - x0, Math.max(...all.map(p => p[1])) - y0) / grid;
  let both = 0, any = 0;
  for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) {
    const x = x0 + (i + 0.5) * step, y = y0 + (j + 0.5) * step, p = inPoly(x, y, a), q = inPoly(x, y, b);
    if (p && q) both++;
    if (p || q) any++;
  }
  return any ? both / any : 0;
}
// Length of `lines` that lies within T and 5 degrees of some line in `others`.
function covered(lines, others, T) {
  let hit = 0, total = 0;
  const angle = l => Math.atan2(l[1][1] - l[0][1], l[1][0] - l[0][0]) * 180 / Math.PI;
  const apart = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
  const dist = (x, y, l) => {
    const dx = l[1][0] - l[0][0], dy = l[1][1] - l[0][1], L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - l[0][0]) * dx + (y - l[0][1]) * dy) / L));
    return Math.hypot(x - l[0][0] - t * dx, y - l[0][1] - t * dy);
  };
  for (const l of lines) {
    const L = len(l), n = Math.max(1, Math.ceil(L / 2)), a = angle(l);
    const near = others.filter(o => apart(a, angle(o)) <= 5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = l[0][0] + t * (l[1][0] - l[0][0]), y = l[0][1] + t * (l[1][1] - l[0][1]);
      total += L / n;
      if (near.some(o => dist(x, y, o) <= T)) hit += L / n;
    }
  }
  return total ? hit / total : 0;
}
// Doors and windows: centre within 2T and width within 25%, each true one used once.
function openingF1(found, truth, T) {
  const mid = l => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2];
  const used = new Set();
  let hit = 0;
  for (const d of found) {
    const i = truth.findIndex((t, k) => !used.has(k) && Math.hypot(mid(d)[0] - mid(t)[0], mid(d)[1] - mid(t)[1]) <= 2 * T && Math.abs(len(d) - len(t)) <= 0.25 * len(t));
    if (i >= 0) { used.add(i); hit++; }
  }
  return f1(found.length ? hit / found.length : 0, truth.length ? hit / truth.length : 0);
}
function boxF1(found, truth) {
  const iou = (a, b) => {
    const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    return w * h / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - w * h || 1);
  };
  const used = new Set();
  let hit = 0;
  for (const d of found) {
    const i = truth.findIndex((t, k) => !used.has(k) && d.kind === t.kind && iou(d.box, t.box) >= 0.5);
    if (i >= 0) { used.add(i); hit++; }
  }
  return f1(found.length ? hit / found.length : 0, truth.length ? hit / truth.length : 0);
}
// found = { outline: [[x,y]] or null, walls: [line], doors, windows, boxes } in the truth file's pixels.
// A part the drawing does not have is null and left out of the STRUCTURE average.
function score(found, truth) {
  const T = tolerance(truth);
  const walls = (truth.walls || []).map(w => w.line);
  const boxes = ["stairs", "lifts", "shafts"].flatMap(kind => (truth[kind] || []).map(b => ({ kind, box: b.box })));
  const out = {
    outline: polyIoU(found.outline, truth.outline),
    walls: walls.length ? f1(covered(found.walls || [], walls, T), covered(walls, found.walls || [], T)) : null,
    doors: (truth.doors || []).length ? openingF1(found.doors || [], truth.doors.map(d => d.line), T) : null,
    windows: (truth.windows || []).length ? openingF1(found.windows || [], truth.windows.map(d => d.line), T) : null,
    boxes: boxes.length ? boxF1(found.boxes || [], boxes) : null
  };
  const parts = Object.values(out).filter(v => v !== null);
  out.structure = parts.reduce((s, v) => s + v, 0) / parts.length;
  // SPACES: right type and box overlap 0.5 or more. 'rooms' ignores the type; it is for information only.
  const spaces = truth.spaces || [], mine = found.spaces || [];
  const typed = list => list.map(r => ({ kind: r.type, box: r.box })), untyped = list => list.map(r => ({ kind: "room", box: r.box }));
  out.spaces = spaces.length ? boxF1(typed(mine), typed(spaces)) : null;
  out.rooms = spaces.length ? boxF1(untyped(mine), untyped(spaces)) : null;
  return out;
}
module.exports = { score, polyIoU, covered, openingF1, boxF1, tolerance };
