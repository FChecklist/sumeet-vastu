/* Project SUMV, version 0.2.10. Change ID: SUMV-0.1.3-detect. Date 2026-12-17.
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
  // Main entry. Returns walls in image pixels and the bounding box of all walls.
  function detectWalls(rgba, w, h, opts) {
    const minFrac = (opts && opts.minFrac) || 0.12;
    const mask = darkMask(rgba, w, h, opts && opts.threshold);
    const minH = Math.max(8, Math.round(w * minFrac)), minV = Math.max(8, Math.round(h * minFrac));
    const hs = merge(runs(mask, w, h, minH, true), true);
    const vs = merge(runs(mask, w, h, minV, false), false);
    const walls = hs.concat(vs);
    if (!walls.length) return { walls: [], box: null };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    walls.forEach(s => { x0 = Math.min(x0, s.x1); y0 = Math.min(y0, s.y1); x1 = Math.max(x1, s.x2); y1 = Math.max(y1, s.y2); });
    return { walls, box: { x0, y0, x1, y1 } };
  }
  const api = { darkMask, runs, merge, detectWalls };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_DETECT = api;
})(typeof window !== "undefined" ? window : globalThis);
