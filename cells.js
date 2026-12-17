/* Project SUMV, version 0.2.0. Change ID: SUMV-0.2.0-cells. Date 2026-12-17.
   Purpose: find the closed ROOM CELLS formed by the traced walls. The plan square (0..size) is
   rasterised into a grid; wall lines are marked; empty cells connected to the outside are
   "outside"; the remaining connected empty areas are the rooms. Pure logic, unit tested in node. */
(function (root) {
  const GRID = 4;               // grid cell size in plan units (400 / 4 = 100 cells per side)

  // Mark the cells touched by each wall segment as blocked.
  function rasterise(walls, size) {
    const n = Math.ceil(size / GRID);
    const blocked = new Uint8Array(n * n);
    walls.forEach(w => {
      const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
      const steps = Math.max(1, Math.ceil(len / (GRID / 2)));
      for (let s = 0; s <= steps; s++) {
        const x = w.a.x + (w.b.x - w.a.x) * s / steps;
        const y = w.a.y + (w.b.y - w.a.y) * s / steps;
        const cx = Math.floor(x / GRID), cy = Math.floor(y / GRID);
        if (cx >= 0 && cy >= 0 && cx < n && cy < n) blocked[cy * n + cx] = 1;
      }
    });
    return { n, blocked };
  }

  // Flood fill from every free border cell (those are OUTSIDE, id 0). Each remaining free
  // connected area is a room. Returns { n, label, rooms }.
  // label: -1 = wall cell, 0 = outside, k > 0 = room k.
  function detectCells(walls, size) {
    size = size || 400;
    const { n, blocked } = rasterise(walls, size);
    const label = new Int16Array(n * n).fill(-2);   // -2 = free and not yet visited
    for (let i = 0; i < n * n; i++) if (blocked[i]) label[i] = -1;

    const fill = (start, id) => {
      const stack = [start], cells = [];
      label[start] = id;
      while (stack.length) {
        const c = stack.pop();
        cells.push(c);
        const x = c % n, y = (c - x) / n;
        const nbrs = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
        for (const [nx, ny] of nbrs) {
          if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
          const j = ny * n + nx;
          if (label[j] === -2) { label[j] = id; stack.push(j); }
        }
      }
      return cells;
    };

    // Outside first: fill from every free border cell.
    for (let i = 0; i < n * n; i++) {
      const x = i % n, y = (i - x) / n;
      const onBorder = x === 0 || y === 0 || x === n - 1 || y === n - 1;
      if (onBorder && label[i] === -2) fill(i, 0);
    }

    // Then every remaining free area is a closed room.
    const rooms = [];
    for (let i = 0; i < n * n; i++) {
      if (label[i] !== -2) continue;
      const id = rooms.length + 1;
      const cells = fill(i, id);
      let sx = 0, sy = 0;
      cells.forEach(c => { const x = c % n; sx += x; sy += (c - x) / n; });
      rooms.push({
        id, cells: cells.length,
        cx: (sx / cells.length + 0.5) * GRID, cy: (sy / cells.length + 0.5) * GRID,
        area: cells.length * GRID * GRID
      });
    }
    return { n, label, rooms };
  }

  // Room id under a plan point: k > 0 = room k, 0 = outside (or off the plan), -1 = on a wall.
  function roomAt(res, p) {
    const x = Math.floor(p.x / GRID), y = Math.floor(p.y / GRID);
    if (x < 0 || y < 0 || x >= res.n || y >= res.n) return 0;
    return res.label[y * res.n + x];
  }

  const api = { GRID, rasterise, detectCells, roomAt };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_CELLS = api;
})(typeof window !== "undefined" ? window : globalThis);
