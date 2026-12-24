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
  // Main entry. Returns walls in image pixels and the bounding box of all walls.
  function detectWalls(rgba, w, h, opts) {
    const minFrac = (opts && opts.minFrac) || 0.12;
    const mask = darkMask(rgba, w, h, opts && opts.threshold);
    const minH = Math.max(8, Math.round(w * minFrac)), minV = Math.max(8, Math.round(h * minFrac));
    const deg = skewAngle(mask, w, h);
    const flat = deg ? level(mask, w, h, deg) : { mask, w, h, back: null };
    const hs = merge(runs(flat.mask, flat.w, flat.h, minH, true), true);
    const vs = merge(runs(flat.mask, flat.w, flat.h, minV, false), false);
    const walls = hs.concat(vs).map(s => {
      if (!flat.back) return s;
      const a = flat.back(s.x1, s.y1), b = flat.back(s.x2, s.y2);
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    });
    if (!walls.length) return { walls: [], box: null };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    walls.forEach(s => { x0 = Math.min(x0, s.x1); y0 = Math.min(y0, s.y1); x1 = Math.max(x1, s.x1, s.x2); y1 = Math.max(y1, s.y1, s.y2); x0 = Math.min(x0, s.x2); y0 = Math.min(y0, s.y2); });
    return { walls, box: { x0, y0, x1, y1 } };
  }
  const api = { darkMask, runs, merge, skewAngle, level, detectWalls };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_DETECT = api;
})(typeof window !== "undefined" ? window : globalThis);
