/* Project SUMV, version 0.3.0. Change ID: SUMV-0.3.0-snap. Date 2026-12-24.
   Purpose: help a finger draw neat walls. A point jumps to a nearby wall end, then to a nearby wall;
   a line that is nearly level or upright is made exactly so. Pure functions, tested in snap.test.js. */
(function (root) {
  const END_R = 12, WALL_R = 8, ANGLE = 8;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // The closest point of wall w to p.
  function onWall(p, w) {
    const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - w.a.x) * dx + (p.y - w.a.y) * dy) / L));
    return { x: w.a.x + t * dx, y: w.a.y + t * dy };
  }
  // skip: wall numbers that must not attract the point (the wall being moved).
  function snap(p, walls, skip) {
    let best = null, bd = END_R, kind = "end";
    walls.forEach((w, i) => {
      if (skip && skip.has(i)) return;
      [w.a, w.b].forEach(q => { const d = dist(p, q); if (d < bd) { bd = d; best = q; } });
    });
    if (!best) {
      bd = WALL_R; kind = "wall";
      walls.forEach((w, i) => {
        if (skip && skip.has(i)) return;
        const q = onWall(p, w), d = dist(p, q);
        if (d < bd) { bd = d; best = q; }
      });
    }
    return best ? { x: best.x, y: best.y, kind } : { x: Math.round(p.x), y: Math.round(p.y), kind: null };
  }
  // Keep b level with a, or straight under it, when the line is within ANGLE degrees of that.
  function level(a, b) {
    const deg = Math.abs(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI);
    if (deg < ANGLE || deg > 180 - ANGLE) return { x: b.x, y: a.y };
    if (Math.abs(deg - 90) < ANGLE) return { x: a.x, y: b.y };
    return { x: b.x, y: b.y };
  }
  // A new wall from the finger's start and end points.
  function newWall(start, end, walls) {
    const a = snap(start, walls), s = snap(end, walls);
    const b = s.kind ? s : level(a, s);
    return { a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } };
  }
  // A wall this short is a slip of the finger, not a wall.
  const MIN_LEN = 6;
  const tooShort = w => dist(w.a, w.b) < MIN_LEN;
  const api = { END_R, WALL_R, ANGLE, MIN_LEN, snap, level, onWall, newWall, tooShort };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_SNAP = api;
})(typeof window !== "undefined" ? window : globalThis);
