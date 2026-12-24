/* Project SUMV, version 0.3.0. Change ID: SUMV-0.3.0-straighten. Date 2026-12-24.
   Purpose: make a tilted photo straight from four tapped corners. Plain maths (no library):
   order the corners, pick the output size, and pull each output pixel from the photo. */
(function (root) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Taps in any order become top-left, top-right, bottom-right, bottom-left.
  function orderCorners(pts) {
    const cx = pts.reduce((s, p) => s + p.x, 0) / 4, cy = pts.reduce((s, p) => s + p.y, 0) / 4;
    const round = pts.slice().sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    let first = 0;
    round.forEach((p, i) => { if (p.x + p.y < round[first].x + round[first].y) first = i; });
    return [0, 1, 2, 3].map(i => round[(first + i) % 4]);
  }
  function outputSize(c, max) {
    const w = (dist(c[0], c[1]) + dist(c[3], c[2])) / 2, h = (dist(c[0], c[3]) + dist(c[1], c[2])) / 2;
    const k = Math.min(1, (max || 2000) / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
  }
  // Solve the 3x3 perspective matrix that maps from[i] to to[i] (8 unknowns, Gauss elimination).
  function homography(from, to) {
    const M = [];
    for (let i = 0; i < 4; i++) {
      const { x, y } = from[i], u = to[i].x, v = to[i].y;
      M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
      M.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    }
    for (let c = 0; c < 8; c++) {
      let p = c;
      for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-9) return null;          // the corners are on one line
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < 8; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((row, i) => row[8] / row[i]).concat(1);
  }
  function apply(H, x, y) {
    const d = H[6] * x + H[7] * y + H[8];
    return { x: (H[0] * x + H[1] * y + H[2]) / d, y: (H[3] * x + H[4] * y + H[5]) / d };
  }
  // src: {data, width, height}; returns RGBA pixels of size out.w x out.h (white outside the photo).
  function warp(src, corners, out) {
    const H = homography([{ x: 0, y: 0 }, { x: out.w, y: 0 }, { x: out.w, y: out.h }, { x: 0, y: out.h }], corners);
    if (!H) return null;
    const d = new Uint8ClampedArray(out.w * out.h * 4).fill(255);
    for (let y = 0; y < out.h; y++) {
      for (let x = 0; x < out.w; x++) {
        const p = apply(H, x + 0.5, y + 0.5), sx = Math.floor(p.x), sy = Math.floor(p.y);
        if (sx < 0 || sy < 0 || sx >= src.width || sy >= src.height) continue;
        const i = (y * out.w + x) * 4, j = (sy * src.width + sx) * 4;
        d[i] = src.data[j]; d[i + 1] = src.data[j + 1]; d[i + 2] = src.data[j + 2];
      }
    }
    return d;
  }
  // Four ordered corners make a usable box only when every turn goes the same way (no dent, no straight line).
  function isBox(c) {
    const turns = c.map((p, i) => {
      const q = c[(i + 1) % 4], r = c[(i + 2) % 4];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    });
    return turns.every(t => t > 1e-6) || turns.every(t => t < -1e-6);
  }
  const api = { isBox, orderCorners, outputSize, homography, apply, warp };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_STRAIGHTEN = api;
})(typeof window !== "undefined" ? window : globalThis);
