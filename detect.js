/* Project SUMV, version 0.2.14. Change ID: SUMV-0.1.3-detect. Date 2026-12-17.
   Purpose: find WALLS in a plan image. A wall is a long run of dark pixels, horizontal or vertical.
   Runs on the same row/column are merged into one segment. Pure function on pixel data, so it can be
   unit-tested in node. Coordinates returned are in IMAGE pixels. Own implementation (no code copied). */
(function (root) {
  // gray: Uint8Array of length w*h, 1 = dark (a line pixel), 0 = light.
  function darkMask(rgba, w, h, threshold) {
    const m = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const g = (rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 3;
      m[i] = g < (threshold || 110) ? 1 : 0;
    }
    return m;
  }
  // Runs of 1s along lines. minRun = shortest run that counts as a wall (pixels).
  function runs(mask, w, h, minRun, horizontal) {
    const out = [];
    const lines = horizontal ? h : w, len = horizontal ? w : h;
    for (let l = 0; l < lines; l++) {
      let start = -1;
      for (let p = 0; p <= len; p++) {
        const on = p < len && (horizontal ? mask[l * w + p] : mask[p * w + l]) === 1;
        if (on && start < 0) start = p;
        if (!on && start >= 0) {
          if (p - start >= minRun) out.push({ line: l, a: start, b: p - 1 });
          start = -1;
        }
      }
    }
    return out;
  }
  // Merge runs on adjacent lines (within 2 pixels) that overlap in position into one segment.
  function merge(rs, horizontal) {
    rs.sort((x, y) => x.line - y.line || x.a - y.a);
    const segs = [];
    const open = [];
    let lastLine = -10;
    for (const r of rs) {
      if (r.line - lastLine > 2) { open.length = 0; }
      const hit = open.find(s => r.a <= s.b + 2 && r.b >= s.a - 2 && r.line - s.endLine <= 2);
      if (hit) { hit.a = Math.min(hit.a, r.a); hit.b = Math.max(hit.b, r.b); hit.endLine = r.line; hit.sumLine += r.line; hit.n++; }
      else { const s = { a: r.a, b: r.b, start: r.line, endLine: r.line, sumLine: r.line, n: 1 }; segs.push(s); open.push(s); }
      lastLine = r.line;
    }
    return segs.map(s => {
      const c = Math.round(s.sumLine / s.n);
      return horizontal ? { x1: s.a, y1: c, x2: s.b, y2: c } : { x1: c, y1: s.a, x2: c, y2: s.b };
    });
  }
  // How far the drawing is tilted, in degrees. The right angle is the one at which the dark pixels line up
  // best in rows and columns. Tried within 20 degrees each way; under 1 degree counts as level.
  function skewAngle(mask, w, h) {
    const pts = [];
    let dark = 0;
    for (let i = 0; i < w * h; i++) if (mask[i]) dark++;
    const step = Math.max(1, Math.floor(dark / 6000));
    for (let i = 0, n = 0; i < w * h; i++) if (mask[i] && n++ % step === 0) pts.push(i % w, (i / w) | 0);
    if (pts.length < 40) return 0;
    const size = 2 * (w + h);
    const score = deg => {
      const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
      const rows = new Float64Array(size), cols = new Float64Array(size);
      for (let k = 0; k < pts.length; k += 2) {
        cols[Math.round(pts[k] * c + pts[k + 1] * s) + w + h]++;
        rows[Math.round(pts[k + 1] * c - pts[k] * s) + w + h]++;
      }
      let t = 0;
      for (let i = 0; i < size; i++) t += rows[i] * rows[i] + cols[i] * cols[i];
      return t;
    };
    let best = 0, top = score(0);
    for (let d = -20; d <= 20; d += 0.5) { const v = score(d); if (v > top * 1.02) { top = v; best = d; } }
    return Math.abs(best) < 1 ? 0 : best;
  }
  // Turn the mask level (about its middle). A pixel is dark when any neighbour of its source is, so thin
  // lines do not break up. Returns the new mask and a function that takes a point back to the picture.
  function level(mask, w, h, deg) {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    const W = Math.ceil(w * Math.abs(c) + h * Math.abs(s)), H = Math.ceil(h * Math.abs(c) + w * Math.abs(s));
    const back = (x, y) => ({ x: w / 2 + (x - W / 2) * c - (y - H / 2) * s, y: h / 2 + (x - W / 2) * s + (y - H / 2) * c });
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = back(x, y), x0 = Math.floor(p.x), y0 = Math.floor(p.y);
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const sx = x0 + dx, sy = y0 + dy;
        if (sx >= 0 && sy >= 0 && sx < w && sy < h && mask[sy * w + sx]) out[y * W + x] = 1;
      }
    }
    return { mask: out, w: W, h: H, back };
  }
  // ---------- version 2 of the reader (25 Dec 2026): own code, classical methods ----------
  // Dark = clearly darker than the paper AROUND it, so shadows on a photo do not count and faint grid lines drop out.
  function localMask(rgba, w, h, o) {
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
      // strong colour (chakra rings, coloured pen) is not a wall: treat it as paper
      gray[i] = o.sat && hi - lo > o.sat && hi > 90 ? 255 : (r + g + b) / 3;
    }
    const sum = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) { row += gray[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; }
    }
    const half = Math.max(7, Math.round(Math.max(w, h) / o.window)), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - half), y1 = Math.min(h, y + half + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - half), x1 = Math.min(w, x + half + 1);
        const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        const g = gray[y * w + x];
        m[y * w + x] = g < mean - o.contrast || g < 70 ? 1 : 0;
      }
    }
    return m;
  }
  // Widen every dark pixel up and down (for level lines) or left and right (for upright ones), so a
  // wobbly hand-drawn stroke stays one run.
  function widen(mask, w, h, r, horizontal) {
    if (!r) return mask;
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let d = -r; d <= r; d++) {
        const xx = horizontal ? x : x + d, yy = horizontal ? y + d : y;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h) out[yy * w + xx] = 1;
      }
    }
    return out;
  }
  // Join runs on one line that are only a small break apart, then drop the ones too short to be a wall.
  function bridged(mask, w, h, minRun, gap, horizontal) {
    const all = runs(mask, w, h, 2, horizontal), out = [];
    let last = null;
    for (const r of all) {
      if (last && last.line === r.line && r.a - last.b <= gap) last.b = r.b;
      else { last = { line: r.line, a: r.a, b: r.b }; out.push(last); }
    }
    return out.filter(r => r.b - r.a + 1 >= minRun);
  }
  const length = s => Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  // Do two level/upright segments come within tol of each other?
  function near(p, q, tol) {
    return Math.min(p.x1, p.x2) - tol <= Math.max(q.x1, q.x2) && Math.min(q.x1, q.x2) - tol <= Math.max(p.x1, p.x2) &&
      Math.min(p.y1, p.y2) - tol <= Math.max(q.y1, q.y2) && Math.min(q.y1, q.y2) - tol <= Math.max(p.y1, p.y2);
  }
  const boxOf = list => ({
    x0: Math.min(...list.map(s => Math.min(s.x1, s.x2))), y0: Math.min(...list.map(s => Math.min(s.y1, s.y2))),
    x1: Math.max(...list.map(s => Math.max(s.x1, s.x2))), y1: Math.max(...list.map(s => Math.max(s.y1, s.y2)))
  });
  // Groups of segments that touch one another.
  function clusters(segs, tol) {
    const seen = new Array(segs.length).fill(false), out = [];
    for (let i = 0; i < segs.length; i++) {
      if (seen[i]) continue;
      const group = [i]; seen[i] = true;
      for (let k = 0; k < group.length; k++) for (let j = 0; j < segs.length; j++) {
        if (!seen[j] && near(segs[group[k]], segs[j], tol)) { seen[j] = true; group.push(j); }
      }
      out.push(group.map(j => segs[j]));
    }
    return out;
  }
  // The drawing is the biggest group of touching walls (and any group nearly as big). A sheet frame is a
  // group whose lines all run along its own outer box while other lines lie inside it: it is dropped.
  function planOnly(segs, w, h, o) {
    // A very long line, or one along the picture's edge, may be a sheet frame or the paper's edge. It is dropped
    // only when the biggest group of ordinary lines does not meet it: on a tightly cropped plan the outer walls
    // are long and near the edge too, but the inner walls meet them. A title block touching a frame does not
    // save the frame. With no ordinary line at all there is nothing to judge by: keep all.
    const edge = o.edge * Math.max(w, h), meet = o.touch * Math.max(w, h);
    const doubtful = s => Math.abs(s.x2 - s.x1) > 0.92 * w || Math.abs(s.y2 - s.y1) > 0.92 * h ||
      Math.max(s.x1, s.x2) < edge || Math.min(s.x1, s.x2) > w - edge || Math.max(s.y1, s.y2) < edge || Math.min(s.y1, s.y2) > h - edge;
    const plain = segs.filter(s => !doubtful(s));
    const sum = g => g.reduce((t, s) => t + length(s), 0);
    const core = clusters(plain, meet).sort((a, b) => sum(b) - sum(a))[0];
    const list = core ? segs.filter(s => !doubtful(s) || core.some(p => near(s, p, meet))) : segs.slice();
    let groups = clusters(list, o.touch * Math.max(w, h));
    const size = g => { const b = boxOf(g); return (b.x1 - b.x0) * (b.y1 - b.y0); };
    const isFrame = g => {
      const b = boxOf(g), t = 0.03 * Math.max(w, h);
      if (size(g) < 0.4 * w * h || groups.length < 2) return false;
      if (!g.every(s => (Math.abs(s.y1 - s.y2) < 1 && (s.y1 - b.y0 < t || b.y1 - s.y1 < t)) || (Math.abs(s.x1 - s.x2) < 1 && (s.x1 - b.x0 < t || b.x1 - s.x1 < t)))) return false;
      // a frame stands well clear of the drawing; the outer wall of a house is met by its own inner walls
      const inner = boxOf([].concat(...groups.filter(x => x !== g))), clear = o.clear * Math.max(w, h);
      return [inner.x0 - b.x0, inner.y0 - b.y0, b.x1 - inner.x1, b.y1 - inner.y1].filter(d => d > clear).length >= 3;
    };
    groups = groups.filter(g => !isFrame(g));
    if (!groups.length) return [];
    const total = g => g.reduce((t, s) => t + length(s), 0);
    const most = Math.max(...groups.map(total));
    const main = boxOf(groups.find(g => total(g) === most));
    const slack = o.touch * Math.max(w, h);
    // a smaller group lying inside the main drawing is an inner wall or a pillar, so it stays
    const within = b => b.x0 >= main.x0 - slack && b.y0 >= main.y0 - slack && b.x1 <= main.x1 + slack && b.y1 <= main.y1 + slack;
    return [].concat(...groups.filter(g => total(g) >= o.keep * most || within(boxOf(g))));
  }
  // Grow the 1s by r pixels in a square, one direction at a time (fast enough for a phone).
  function grow(src, W, H, r) {
    const pass = (from, n, m, step, line) => {
      const out = new Uint8Array(from.length);
      for (let l = 0; l < m; l++) {
        let last = -1e9;
        for (let p = 0; p < n; p++) { const i = l * line + p * step; if (from[i]) last = p; if (p - last <= r) out[i] = 1; }
        last = 1e9;
        for (let p = n - 1; p >= 0; p--) { const i = l * line + p * step; if (from[i]) last = p; if (last - p <= r) out[i] = 1; }
      }
      return out;
    };
    return pass(pass(src, W, H, 1, W), H, W, W, 1);
  }
  // The outer outline: draw the walls thick, pour "outside" in from the picture's edge, and take what the
  // water cannot reach. Gaps narrower than twice the pen are closed. Returns corner points, or null.
  function outlineOf(segs, w, h, o) {
    if (segs.length < 3) return null;
    const r = Math.max(2, Math.round(o.close * Math.max(w, h)));
    const W = w + 2 * r + 2, H = h + 2 * r + 2, thin = new Uint8Array(W * H);
    for (const s of segs) {
      const n = Math.ceil(length(s)) + 1;
      for (let i = 0; i <= n; i++) {
        const x = Math.round(s.x1 + (s.x2 - s.x1) * i / n) + r + 1, y = Math.round(s.y1 + (s.y2 - s.y1) * i / n) + r + 1;
        if (x >= 0 && y >= 0 && x < W && y < H) thin[y * W + x] = 1;
      }
    }
    const wall = grow(thin, W, H, r);
    const flood = (start, ok, seen) => {
      const stack = [start], got = [start]; seen[start] = 1;
      while (stack.length) {
        const i = stack.pop(), x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j >= 0 && j < W * H && !seen[j] && ok(j)) { seen[j] = 1; stack.push(j); got.push(j); }
        }
      }
      return got;
    };
    const out = new Uint8Array(W * H);
    flood(0, i => !wall[i], out);
    // shrink the reached-from-outside test back by the pen width
    const solid = grow(out, W, H, r);
    for (let i = 0; i < W * H; i++) solid[i] = solid[i] ? 0 : 1;
    const seen = new Uint8Array(W * H);
    let best = [];
    for (let i = 0; i < W * H; i++) if (solid[i] && !seen[i]) { const g = flood(i, j => solid[j] === 1, seen); if (g.length > best.length) best = g; }
    const b = boxOf(segs);
    if (best.length < 0.3 * (b.x1 - b.x0) * (b.y1 - b.y0)) return null;     // nothing was closed
    const region = new Uint8Array(W * H);
    best.forEach(i => { region[i] = 1; });
    return simplify(trace(region, W), o.simple * Math.max(w, h)).map(p => ({ x: p.x - r - 1, y: p.y - r - 1 }));
  }
  // Walk round the edge of the region, along pixel borders, keeping the region on the right.
  function trace(region, W) {
    let start = 0;
    while (start < region.length && !region[start]) start++;
    const at = (x, y) => (x >= 0 && y >= 0 && x < W ? region[y * W + x] : 0);
    const sx = start % W, sy = (start / W) | 0, D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    // the two pixels ahead of corner (x,y) when facing d: [left one, right one]
    const AHEAD = [[[0, -1], [0, 0]], [[0, 0], [-1, 0]], [[-1, 0], [-1, -1]], [[-1, -1], [0, -1]]];
    const pts = [];
    let x = sx, y = sy, d = 0, guard = 0;
    do {
      const [l, r] = AHEAD[d];
      let turn = 0;
      if (at(x + l[0], y + l[1])) turn = 3; else if (!at(x + r[0], y + r[1])) turn = 1;
      if (turn) { pts.push({ x, y }); d = (d + turn) % 4; if (turn === 1) continue; }
      x += D4[d][0]; y += D4[d][1];
    } while ((x !== sx || y !== sy || d !== 0) && guard++ < 4 * region.length);
    return pts;
  }
  // Fewer corners (Douglas-Peucker on the closed ring).
  function simplify(pts, tol) {
    if (pts.length < 4) return pts;
    let far = 0;
    pts.forEach((p, i) => { if (Math.hypot(p.x - pts[0].x, p.y - pts[0].y) > Math.hypot(pts[far].x - pts[0].x, pts[far].y - pts[0].y)) far = i; });
    const cut = list => {
      const a = list[0], b = list[list.length - 1], L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      let worst = 0, at = 0;
      for (let i = 1; i < list.length - 1; i++) {
        const d = Math.abs((b.x - a.x) * (a.y - list[i].y) - (a.x - list[i].x) * (b.y - a.y)) / L;
        if (d > worst) { worst = d; at = i; }
      }
      if (worst <= tol) return [a, b];
      return cut(list.slice(0, at + 1)).slice(0, -1).concat(cut(list.slice(at)));
    };
    return cut(pts.slice(0, far + 1)).slice(0, -1).concat(cut(pts.slice(far).concat(pts[0])).slice(0, -1));
  }
  // Words written on the plan (room names in any script) are not walls. A wall belongs to a long solid line; a
  // letter or a word is a small separate shape with several strokes. Those shapes are wiped before lines are read.
  // Own code (connected shapes), no library. A word that touches a wall is one shape with it and stays.
  function dropWords(mask, w, h, o) {
    const long = Math.max(w, h), minRun = Math.max(8, Math.round(long * o.minLen));
    const thin = Math.max(10, Math.round(long * o.thin)), tall = Math.round(long * o.textTall), wide = long * o.textWide;
    const out = Uint8Array.from(mask), seen = new Uint8Array(w * h);
    for (let start = 0; start < w * h; start++) {
      if (!mask[start] || seen[start]) continue;
      const shape = [start]; seen[start] = 1;
      let x0 = w, x1 = 0, y0 = h, y1 = 0;
      for (let k = 0; k < shape.length; k++) {
        const x = shape[k] % w, y = (shape[k] / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy, j = yy * w + xx;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && mask[j] && !seen[j]) { seen[j] = 1; shape.push(j); }
        }
      }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, a = Math.max(bw, bh), b = Math.min(bw, bh);
      let text;
      if (a < minRun) text = !(shape.length >= 0.6 * bw * bh && a >= 2.5 * b);     // a short solid dash stays
      else text = b > thin && b <= tall && a <= wide && strokes(mask, w, x0, y0, bw, bh) >= o.strokes;
      if (text) shape.forEach(i => { out[i] = 0; });
    }
    return out;
  }
  // How many separate ink strokes a line through the middle of a shape crosses, along its long side. A word
  // crosses many; a wall, or two walls side by side, crosses one.
  function strokes(mask, w, x0, y0, bw, bh) {
    const flat = bw >= bh, len = flat ? bw : bh, across = flat ? bh : bw;
    let total = 0, lines = 0;
    for (let l = Math.round(across * 0.25); l < across * 0.8; l++) {
      let runs = 0, on = false;
      for (let p = 0; p < len; p++) {
        const ink = mask[(flat ? y0 + l : y0 + p) * w + (flat ? x0 + p : x0 + l)] === 1;
        if (ink && !on) runs++;
        on = ink;
      }
      if (runs) { total += runs; lines++; }
    }
    return lines ? total / lines : 0;
  }
  // Settings are shares of the picture's long side, never values for one drawing.
  const DEFAULTS = { sat: 90, window: 60, contrast: 22, wobble: 2, minLen: 0.07, gap: 0.008, touch: 0.02, edge: 0.02, clear: 0.05, keep: 0.5, close: 0.04, simple: 0.012, thin: 0.015, textTall: 0.09, textWide: 0.5, strokes: 1.8 };
  // Main entry. Returns walls and the outline in image pixels, and the bounding box of all walls.
  function detectWalls(rgba, w, h, opts) {
    const o = Object.assign({}, DEFAULTS, opts);
    const mask = localMask(rgba, w, h, o);
    const long = Math.max(w, h);
    const deg = skewAngle(mask, w, h);
    const flat = deg ? level(mask, w, h, deg) : { mask, w, h, back: null };
    flat.mask = dropWords(flat.mask, flat.w, flat.h, o);
    const min = Math.max(8, Math.round(long * o.minLen)), gap = Math.round(long * o.gap);
    const hs = merge(bridged(widen(flat.mask, flat.w, flat.h, o.wobble, true), flat.w, flat.h, min, gap, true), true);
    const vs = merge(bridged(widen(flat.mask, flat.w, flat.h, o.wobble, false), flat.w, flat.h, min, gap, false), false);
    const kept = planOnly(hs.concat(vs), flat.w, flat.h, o);
    const ring = outlineOf(kept, flat.w, flat.h, o);
    const back = p => (flat.back ? flat.back(p.x, p.y) : p);
    const walls = kept.map(s => {
      const a = back({ x: s.x1, y: s.y1 }), b = back({ x: s.x2, y: s.y2 });
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    });
    if (!walls.length) return { walls: [], box: null, outline: null };
    return { walls, box: boxOf(walls), outline: ring ? ring.map(back) : null };
  }
  const api = { dropWords, darkMask, localMask, widen, bridged, clusters, planOnly, outlineOf, simplify, runs, merge, skewAngle, level, detectWalls, DEFAULTS };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_DETECT = api;
})(typeof window !== "undefined" ? window : globalThis);
