/* Project SUMV, version 0.2.14. Change ID: SUMV-0.2.11-rooms. Date 2026-12-17.
   Purpose: EXACT room polygons from the walls. Walls are a planar graph: segments are split where
   they cross or touch, then every bounded face of the graph is a room. Areas are exact polygon areas
   (shoelace), not grid cells (audit A1 M3). Pure logic, tested in node (rooms.test.js).
   Limit: a wall island inside a room is its own loop; the room keeps its outer outline (gross area),
   and the Vastu Draw "inside a room" rule is applied by area.js weights. */
(function (root) {
  const EPS = 1e-7, SNAP = 1e-3;

  const key = p => Math.round(p.x / SNAP) + "," + Math.round(p.y / SNAP);

  // Split every wall where another wall touches or crosses it.
  function splitSegments(walls) {
    const segs = walls.map(w => [{ x: w.a.x, y: w.a.y }, { x: w.b.x, y: w.b.y }]).filter(s => Math.hypot(s[1].x - s[0].x, s[1].y - s[0].y) > EPS);
    const out = [];
    segs.forEach((s, i) => {
      const ts = [0, 1];
      const [a, b] = s, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
      segs.forEach((o, j) => {
        if (i === j) return;
        const [c, d] = o;
        // endpoints of the other wall lying on this wall
        [c, d].forEach(q => {
          const t = ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2;
          const px = a.x + t * dx, py = a.y + t * dy;
          if (t > EPS && t < 1 - EPS && Math.hypot(q.x - px, q.y - py) < SNAP) ts.push(t);
        });
        // proper crossing of the two segments
        const ex = d.x - c.x, ey = d.y - c.y, den = dx * ey - dy * ex;
        if (Math.abs(den) > EPS) {
          const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / den;
          const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / den;
          if (t > EPS && t < 1 - EPS && u > EPS && u < 1 - EPS) ts.push(t);
        }
      });
      ts.sort((p, q) => p - q);
      for (let k = 0; k + 1 < ts.length; k++) {
        if (ts[k + 1] - ts[k] < EPS) continue;
        out.push([{ x: a.x + ts[k] * dx, y: a.y + ts[k] * dy }, { x: a.x + ts[k + 1] * dx, y: a.y + ts[k + 1] * dy }]);
      }
    });
    return out;
  }

  // Planar graph: nodes merged by key, edges unique. Returns { pts, nbr } with neighbours sorted by angle.
  function graph(segs) {
    const pts = [];
    // a point joins an existing node when it is within SNAP by distance (grid-independent, audit A3)
    const id = p => {
      for (let i = 0; i < pts.length; i++) if (Math.hypot(pts[i].x - p.x, pts[i].y - p.y) <= SNAP) return i;
      pts.push({ x: p.x, y: p.y }); return pts.length - 1;
    };
    const nbr = [];
    const edge = new Set();
    segs.forEach(([p, q]) => {
      const u = id(p), v = id(q);
      if (u === v) return;
      const k1 = u + ">" + v, k2 = v + ">" + u;
      if (edge.has(k1) || edge.has(k2)) return;
      edge.add(k1);
      (nbr[u] = nbr[u] || []).push(v);
      (nbr[v] = nbr[v] || []).push(u);
    });
    for (let i = 0; i < pts.length; i++) {
      nbr[i] = (nbr[i] || []).sort((a, b) => Math.atan2(pts[a].y - pts[i].y, pts[a].x - pts[i].x) - Math.atan2(pts[b].y - pts[i].y, pts[b].x - pts[i].x));
    }
    return { pts, nbr };
  }

  // Area centroid of a polygon (Vastu Draw engine.js centroid: signed-area formula), not the vertex mean (audit A2 M1).
  function centroid(poly) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], f = p.x * q.y - q.x * p.y;
      a += f; cx += (p.x + q.x) * f; cy += (p.y + q.y) * f;
    }
    if (Math.abs(a) < 1e-12) return { x: poly.reduce((s, p) => s + p.x, 0) / poly.length, y: poly.reduce((s, p) => s + p.y, 0) / poly.length };
    return { x: cx / (3 * a), y: cy / (3 * a) };
  }
  // Pull wall ends that lie within tol of each other onto one point. Used for walls read from a picture
  // (pixel precision), so that a closed room in the picture is a closed room here. Hand-drawn walls are not snapped
  // by this (their gaps are real gaps, audit A2 M2).
  function snapEnds(walls, tol) {
    const ends = [];
    walls.forEach((w, i) => ["a", "b"].forEach(k => ends.push({ i, k, p: w[k] })));
    const done = new Set(), joined = new Set();
    const out = walls.map(w => ({ ...w, a: { ...w.a }, b: { ...w.b } }));
    ends.forEach((e, n) => {
      if (done.has(n)) return;
      const cluster = [e];
      ends.forEach((f, m) => { if (m !== n && !done.has(m) && Math.hypot(f.p.x - e.p.x, f.p.y - e.p.y) <= tol) cluster.push(f); });
      const cx = cluster.reduce((t, c) => t + c.p.x, 0) / cluster.length, cy = cluster.reduce((t, c) => t + c.p.y, 0) / cluster.length;
      cluster.forEach(c => { out[c.i][c.k] = { x: cx, y: cy }; done.add(ends.indexOf(c)); });
      if (cluster.length > 1) cluster.forEach(c => joined.add(c.i + ":" + c.k));
      done.add(n);
    });
    // A wall end that lies within tol of another wall's middle is moved onto that wall (a T junction read from a picture).
    walls.forEach((w, i) => ["a", "b"].forEach(k => {
      if (joined.has(i + ":" + k)) return;          // already at a shared point
      let best = null, bd = tol;
      walls.forEach((o, j) => {
        if (j === i) return;
        const a = o.a, b = o.b, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
        if (!L2) return;
        const t = ((out[i][k].x - a.x) * dx + (out[i][k].y - a.y) * dy) / L2;
        if (t <= 0 || t >= 1) return;
        const q = { x: a.x + t * dx, y: a.y + t * dy };
        const d = Math.hypot(q.x - out[i][k].x, q.y - out[i][k].y);
        if (d < bd) { bd = d; best = q; }
      });
      if (best) out[i][k] = best;
    }));
    return out;
  }
  // One wall read as two or three overlapping pieces (usual on a tilted or thick line) leaves loose ends:
  // pieces that run the same way, lie within 4 of each other and overlap or nearly touch become one.
  function mergePieces(walls, gap) {
    const out = walls.slice();
    const len = w => Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const [long, short] = len(out[i]) >= len(out[j]) ? [out[i], out[j]] : [out[j], out[i]];
      const L = len(long);
      if (L < EPS) continue;
      const ux = (long.b.x - long.a.x) / L, uy = (long.b.y - long.a.y) / L;
      const along = p => (p.x - long.a.x) * ux + (p.y - long.a.y) * uy;
      const off = p => Math.abs((p.x - long.a.x) * uy - (p.y - long.a.y) * ux);
      if (off(short.a) > 4 || off(short.b) > 4) continue;
      const lo = Math.min(along(short.a), along(short.b)), hi = Math.max(along(short.a), along(short.b));
      if (lo > L + gap || hi < -gap) continue;
      const at = t => ({ x: long.a.x + t * ux, y: long.a.y + t * uy });
      out[i] = Object.assign({}, long, { a: at(Math.min(0, lo)), b: at(Math.max(L, hi)) });
      out.splice(j, 1);
      j = i;
    }
    return out;
  }
  // Walls read from a picture stop a little short of, or past, the wall they should meet. Each end is moved
  // along its own wall to the crossing with a wall that is at most tol away. Used for suggestions only.
  function joinEnds(walls, tol) {
    const out = mergePieces(walls, tol).map(w => Object.assign({}, w, { a: { x: w.a.x, y: w.a.y }, b: { x: w.b.x, y: w.b.y } }));
    for (let pass = 0; pass < 2; pass++) out.forEach((w, i) => ["a", "b"].forEach(k => {
      const e = w[k], o = w[k === "a" ? "b" : "a"];
      const dx = e.x - o.x, dy = e.y - o.y, L = Math.hypot(dx, dy);
      if (L < EPS) return;
      let best = null, bd = tol;
      out.forEach((v, j) => {
        if (i === j) return;
        const ex = v.b.x - v.a.x, ey = v.b.y - v.a.y, M = Math.hypot(ex, ey), den = dx * ey - dy * ex;
        if (M < EPS || Math.abs(den) < 0.3 * L * M) return;          // nearly side by side
        const t = ((v.a.x - o.x) * ey - (v.a.y - o.y) * ex) / den, u = ((v.a.x - o.x) * dy - (v.a.y - o.y) * dx) / den;
        if (u < -tol / M || u > 1 + tol / M || t <= 0) return;
        const p = { x: o.x + t * dx, y: o.y + t * dy }, d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d <= bd) { bd = d; best = p; }
      });
      if (best) w[k] = best;
    }));
    return out;
  }
  // Make the outline's edges the outer walls. A wall that already runs along an edge (both ends within tol of
  // it) is replaced by that edge, so the outer wall is not drawn twice. ring: corner points in order.
  function addOutline(walls, ring, tol, src) {
    if (!ring || ring.length < 3) return walls.slice();
    const edges = ring.map((p, i) => ({ a: { x: p.x, y: p.y }, b: { x: ring[(i + 1) % ring.length].x, y: ring[(i + 1) % ring.length].y } }))
      .filter(e => Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) > EPS);
    const onEdge = (p, e) => {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, L2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((p.x - e.a.x) * dx + (p.y - e.a.y) * dy) / L2));
      return Math.hypot(p.x - e.a.x - t * dx, p.y - e.a.y - t * dy) <= tol;
    };
    return walls.filter(w => !edges.some(e => onEdge(w.a, e) && onEdge(w.b, e))).concat(edges.map(e => Object.assign({ src: src || "suggested" }, e)));
  }
  // For a hand-tapped outline: a wall that runs alongside an edge (nearly the same direction, within tol of it,
  // and mostly inside the edges' length) is the same outer wall read a little differently. It goes, so the outer
  // wall is never drawn twice and no thin false rooms appear.
  function replaceAlong(walls, ring, tol) {
    return walls.filter(w => {
      const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, L = Math.hypot(dx, dy);
      if (L < EPS) return false;
      let covered = 0;
      ring.forEach((c, i) => {
        const d = ring[(i + 1) % ring.length], ex = d.x - c.x, ey = d.y - c.y, M = Math.hypot(ex, ey);
        if (M < EPS || Math.abs(dx * ey - dy * ex) > 0.25 * L * M) return;            // another direction
        const off = p => Math.abs((p.x - c.x) * ey - (p.y - c.y) * ex) / M;
        if (off(w.a) > tol || off(w.b) > tol) return;
        const t = p => ((p.x - c.x) * ex + (p.y - c.y) * ey) / M;
        covered += Math.max(0, Math.min(M, Math.max(t(w.a), t(w.b))) - Math.max(0, Math.min(t(w.a), t(w.b))));
      });
      return covered < 0.6 * L;
    });
  }
  // Inner walls that stop a little short of (or run a little past) a hand-tapped outer wall are moved onto it,
  // each along its own direction, when the crossing is at most tol from the end. Longer gaps are real openings.
  function reachRing(walls, ring, tol) {
    return walls.map(w => {
      const out = Object.assign({}, w, { a: { x: w.a.x, y: w.a.y }, b: { x: w.b.x, y: w.b.y } });
      ["a", "b"].forEach(k => {
        const e = w[k], o = w[k === "a" ? "b" : "a"], dx = e.x - o.x, dy = e.y - o.y, L = Math.hypot(dx, dy);
        if (L < EPS) return;
        let bd = tol;
        ring.forEach((c, i) => {
          const d = ring[(i + 1) % ring.length], ex = d.x - c.x, ey = d.y - c.y, M = Math.hypot(ex, ey), den = dx * ey - dy * ex;
          if (M < EPS || Math.abs(den) < 0.3 * L * M) return;          // nearly side by side
          const t = ((c.x - o.x) * ey - (c.y - o.y) * ex) / den, u = ((c.x - o.x) * dy - (c.y - o.y) * dx) / den;
          if (t <= 0 || u < -tol / M || u > 1 + tol / M) return;
          const p = { x: o.x + t * dx, y: o.y + t * dy }, far = Math.hypot(p.x - e.x, p.y - e.y);
          if (far <= bd) { bd = far; out[k] = p; }
        });
      });
      return out;
    });
  }
  // The walls the app suggests from a picture: what detect.js read, moved onto the drawing by map(x, y),
  // ends joined, and the outer outline added. The scoring harness uses this same function.
  function suggestWalls(det, map) {
    const found = det.walls.map(s => ({ a: map(s.x1, s.y1), b: map(s.x2, s.y2), src: "suggested" }));
    const ring = det.outline && det.outline.map(p => map(p.x, p.y));
    // the outline goes in first, so inner walls are joined to it
    return joinEnds(snapEnds(addOutline(found, ring, 8), 4), 12);
  }
  // The area of the smallest rubber band around all the wall ends.
  function hullArea(walls) {
    const pts = [];
    walls.forEach(w => pts.push(w.a, w.b));
    pts.sort((p, q) => p.x - q.x || p.y - q.y);
    const turn = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const half = list => {
      const h = [];
      list.forEach(p => { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); });
      h.pop();
      return h;
    };
    const hull = half(pts).concat(half(pts.slice().reverse()));
    return hull.length > 2 ? Math.abs(signedArea(hull)) : 0;
  }
  // The share (0 to 1) of the space the walls span that is inside closed rooms. A loop inside a room is not
  // counted twice. A small closed box beside unjoined walls gives a small share: it is not the house.
  function coverage(walls, rooms) {
    const all = hullArea(walls || []);
    if (!all) return 0;
    const outer = rooms.filter(r => !rooms.some(o => o !== r && o.area > r.area && isNestedIn(r.poly, o.poly)));
    return Math.min(1, outer.reduce((s, r) => s + r.area, 0) / all);
  }
  const MIN_COVER = 0.6;
  // Open ends: wall ends that do not meet another wall (the gaps that stop a room from closing). Audit A2 M2.
  function openEnds(walls) {
    return gaps(walls).filter(g => g.kind === "end").map(g => g.a);
  }
  // Every face of the wall graph, as the list of node indices around it (bounded rooms and the outer face).
  function allFaces(pts, nbr) {
    const seen = new Set(), faces = [];
    for (let u = 0; u < pts.length; u++) {
      for (const v of nbr[u] || []) {
        if (seen.has(u + ">" + v)) continue;
        const ring = [];
        let a = u, b = v, guard = 0;
        while (guard++ < 100000) {
          seen.add(a + ">" + b);
          ring.push(a);
          const list = nbr[b], i = list.indexOf(a);
          const c = list[(i - 1 + list.length) % list.length];
          a = b; b = c;
          if (a === u && b === v) break;
        }
        faces.push(ring);
      }
    }
    return faces;
  }
  // Gaps that stop rooms from closing. Only what the wall graph proves is reported (audit A4):
  //  'end': a wall end that meets no other wall. A closed plan has none, and a T stop or a room corner is not one.
  // A missing wall between two junctions cannot be told from a real room corner or an L-shaped room by geometry
  // alone (both are the same graph). Such a loss is caught by the user: step 3 shows each room with its number,
  // and 'All rooms confirmed' is the user's check. This is a known limit, recorded in the CHANGELOG.
  function gaps(walls) {
    const segs = splitSegments(walls || []);
    const { pts, nbr } = graph(segs);
    const out = [];
    for (let i = 0; i < pts.length; i++) if ((nbr[i] || []).length === 1) out.push({ kind: "end", a: pts[i], b: pts[i] });
    return out;
  }
  function signedArea(poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a.x * b.y - b.x * a.y; }
    return s / 2;
  }

  // Bounded faces = rooms. Each face is traced by always turning to the next neighbour; the faces with
  // positive area (the inside of a loop) are rooms; the single outer loop has negative area and is dropped.
  function roomFaces(walls) {
    const { pts, nbr } = graph(splitSegments(walls || []));
    const seen = new Set(), rooms = [];
    for (let u = 0; u < pts.length; u++) {
      for (const v of nbr[u] || []) {
        if (seen.has(u + ">" + v)) continue;
        const poly = [];
        let a = u, b = v, guard = 0;
        while (guard++ < 100000) {
          seen.add(a + ">" + b);
          poly.push(pts[a]);
          const list = nbr[b], i = list.indexOf(a);
          const c = list[(i - 1 + list.length) % list.length];   // next neighbour (one side of the edge)
          a = b; b = c;
          if (a === u && b === v) break;
        }
        const area = signedArea(poly);
        if (area > 1e-6) {
          const c = centroid(poly), cx = c.x, cy = c.y;
          rooms.push({ poly, area, cx, cy });
        }
      }
    }
    // stable order: top to bottom, left to right, by the centroid
    rooms.sort((p, q) => Math.round(p.cy / 10) - Math.round(q.cy / 10) || p.cx - q.cx);
    rooms.forEach((r, i) => { r.id = i + 1; });
    return rooms;
  }

  // Point in polygon (ray casting). Used for taps.
  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  // The room under a point: its id, or 0 when outside every room.
  function roomAt(rooms, p) {
    for (const r of rooms) if (inside(p, r.poly)) return r.id;
    return 0;
  }

  // A key per room POLYGON (audit A3 M3): concentric loops have the same centroid, so the centroid is not a key.
  function roomKeyOf(poly) {
    return poly.map(p => Math.round(p.x * 100) + ":" + Math.round(p.y * 100)).sort().join("|");
  }
  function onSegment(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    if (!L2) return Math.hypot(p.x - a.x, p.y - a.y) < 1e-6;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2;
    if (t < -1e-9 || t > 1 + 1e-9) return false;
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)) < 1e-6;
  }
  // Is `inner` a room INSIDE `parent` (a hole or a loop), by polygon containment (audit A3 M1)?
  // Every corner of inner lies inside or on parent; its centre lies strictly inside; and no edge of inner lies
  // along an edge of parent (a room that touches its parent wall is a neighbour, not a loop: Vastu Draw's group guard).
  function isNestedIn(inner, parent) {
    if (!inner.length || !parent.length) return false;
    if (!inner.every(p => inside(p, parent) || parent.some((a, i) => onSegment(p, a, parent[(i + 1) % parent.length])))) return false;
    const c = centroid(inner);
    if (!inside(c, parent)) return false;
    for (let i = 0; i < inner.length; i++) {
      const a = inner[i], b = inner[(i + 1) % inner.length];
      if (parent.some((pa, j) => { const pb = parent[(j + 1) % parent.length]; return onSegment(a, pa, pb) && onSegment(b, pa, pb); })) return false;
    }
    return true;
  }

  // An automatic room count is trusted only when no wall is still an unchecked suggestion from the picture.
  // Hand sketches were read as dozens of rooms (62 and 25), so before that no number is shown.
  function canCountRooms(walls, wallsOk) { return !!wallsOk || !walls.some(w => w.src === "suggested"); }

  const api = { canCountRooms, roomFaces, inside, roomAt, signedArea, splitSegments, centroid, openEnds, gaps, allFaces, snapEnds, roomKeyOf, isNestedIn, onSegment, joinEnds, mergePieces, replaceAlong, addOutline, reachRing, suggestWalls, coverage, MIN_COVER };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ROOMS = api;
})(typeof window !== "undefined" ? window : globalThis);
