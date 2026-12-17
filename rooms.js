/* Project SUMV, version 0.2.7. Change ID: SUMV-0.2.7-rooms. Date 2026-12-17.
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
  // Gaps that stop rooms from closing (audit A3 M2, graph level). Two kinds:
  //  'end'  : a wall end that meets no other wall.
  //  'leak' : two nodes that lie on the boundary of the same face, are not joined, and are joined by a free
  //           straight segment that runs along a wall at both ends: the wall between them is missing, so the
  //           room on its two sides has merged with its neighbour or with the outside. Reported as the segment.
  // A closed plan has no gaps. Doors are gaps too: the user says so (intended), as the audit asks.
  const LEAK_MAX = 1000;
  function gaps(walls) {
    const segs = splitSegments(walls || []);
    const { pts, nbr } = graph(segs);
    const out = [];
    for (let i = 0; i < pts.length; i++) if ((nbr[i] || []).length === 1) out.push({ kind: "end", a: pts[i], b: pts[i] });
    const faces = allFaces(pts, nbr);
    const onFace = pts.map(() => new Set());
    faces.forEach((ring, f) => ring.forEach(n => onFace[n].add(f)));
    const adjacent = (u, v) => (nbr[u] || []).indexOf(v) >= 0;
    const parallelAt = (u, v) => (nbr[u] || []).some(w => {
      const d1 = { x: pts[w].x - pts[u].x, y: pts[w].y - pts[u].y }, d2 = { x: pts[v].x - pts[u].x, y: pts[v].y - pts[u].y };
      const l1 = Math.hypot(d1.x, d1.y), l2 = Math.hypot(d2.x, d2.y);
      // collinear with the wall at u, either way round (the wall may run past u on the far side of the gap)
      return l1 > 0 && l2 > 0 && Math.abs((d1.x * d2.y - d1.y * d2.x) / (l1 * l2)) < 1e-3;
    });
    const crossesWall = (u, v) => segs.some(([p, q]) => {
      const A = pts[u], B = pts[v];
      if (onSegment(p, A, B) || onSegment(q, A, B)) return false;      // a wall that only touches the segment at an end
      const d = (B.x - A.x) * (q.y - p.y) - (B.y - A.y) * (q.x - p.x);
      if (Math.abs(d) < 1e-12) return false;
      const t = ((p.x - A.x) * (q.y - p.y) - (p.y - A.y) * (q.x - p.x)) / d;
      const r = ((p.x - A.x) * (B.y - A.y) - (p.y - A.y) * (B.x - A.x)) / d;
      return t > 1e-6 && t < 1 - 1e-6 && r > 1e-6 && r < 1 - 1e-6;
    });
    for (let u = 0; u < pts.length; u++) {
      for (let v = u + 1; v < pts.length; v++) {
        const len = Math.hypot(pts[v].x - pts[u].x, pts[v].y - pts[u].y);
        if (len < 1e-6 || len > LEAK_MAX || adjacent(u, v)) continue;
        if (![...onFace[u]].some(f => onFace[v].has(f))) continue;
        if (!parallelAt(u, v) && !parallelAt(v, u)) continue;
        if (crossesWall(u, v)) continue;
        // the segment is not a gap if walls already run along it (two nodes joined by a wall path, not a missing piece)
        const covered = [0.1, 0.3, 0.5, 0.7, 0.9].some(t => {
          const p = { x: pts[u].x + t * (pts[v].x - pts[u].x), y: pts[u].y + t * (pts[v].y - pts[u].y) };
          return segs.some(([p1, p2]) => onSegment(p, p1, p2));
        });
        if (covered) continue;
        out.push({ kind: "leak", a: pts[u], b: pts[v], len });
      }
    }
    // A wall that stops at a node, with the wall line continuing on the other side (a T or a crossing whose
    // branch is missing): cast the missing branch; if a wall is hit within LEAK_MAX, the branch is the gap.
    // This finds a missing piece that ends on an outer wall or on a wall where no node exists (audit A3 M2).
    const seen = new Set();
    const keyOf = (p, q) => [p.x.toFixed(6), p.y.toFixed(6), q.x.toFixed(6), q.y.toFixed(6)].sort().join("|");
    out.filter(g => g.kind === "leak").forEach(g => seen.add(keyOf(g.a, g.b)));
    for (let u = 0; u < pts.length; u++) {
      const nb = nbr[u] || [];
      if (nb.length < 2) continue;
      nb.forEach(w => {
        // the direction of this branch, and the opposite (where the branch would be missing)
        const e = { x: pts[w].x - pts[u].x, y: pts[w].y - pts[u].y }, le = Math.hypot(e.x, e.y);
        if (le < 1e-9) return;
        const m = { x: -e.x / le, y: -e.y / le };
        // is there already a branch of u in direction m? then nothing is missing there
        const has = nb.some(z => { const d = { x: pts[z].x - pts[u].x, y: pts[z].y - pts[u].y }, ld = Math.hypot(d.x, d.y); return ld > 0 && Math.abs((d.x * m.y - d.y * m.x) / ld) < 1e-3 && (d.x * m.x + d.y * m.y) > 0; });
        if (has) return;
        // the first wall hit along m, not one that touches u
        let best = null, bt = LEAK_MAX;
        segs.forEach(([p1, p2]) => {
          if (onSegment(pts[u], p1, p2)) return;
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const den = m.x * dy - m.y * dx;
          if (Math.abs(den) < 1e-12) return;
          const t = ((p1.x - pts[u].x) * dy - (p1.y - pts[u].y) * dx) / den;
          const r = ((p1.x - pts[u].x) * m.y - (p1.y - pts[u].y) * m.x) / den;
          if (t > 1e-6 && t < bt && r >= -1e-9 && r <= 1 + 1e-9) { bt = t; best = { x: pts[u].x + t * m.x, y: pts[u].y + t * m.y }; }
        });
        if (!best) return;
        const k = keyOf(pts[u], best);
        if (seen.has(k)) return;
        seen.add(k);
        out.push({ kind: "leak", a: { x: pts[u].x, y: pts[u].y }, b: best, len: bt });
      });
    }
    // report each missing piece once, the shortest first
    out.sort((x, y) => (x.len || 0) - (y.len || 0));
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

  const api = { roomFaces, inside, roomAt, signedArea, splitSegments, centroid, openEnds, gaps, allFaces, snapEnds, roomKeyOf, isNestedIn, onSegment };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ROOMS = api;
})(typeof window !== "undefined" ? window : globalThis);
