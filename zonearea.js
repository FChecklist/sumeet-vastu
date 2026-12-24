/* Project SUMV, version 0.2.14. Change ID: SUMV-0.2.11-zonearea. Date 2026-12-17.
   Purpose: PURE zone-area logic (no screen code), so it can be unit tested: faces with the Vastu Draw
   "inside a room" rule, weighted pieces, zone areas for a map rotation, and the common-area totals.
   The map rotation turns the polygons before they are clipped by the fixed chakra wedges (audit A1 M1).
   Rules: area.js (weights, gravity) which are ported from Vastu Draw commit 3b91503. */
(function (root) {
  const R_BIG = 1e5;
  const AREA = typeof SUMV_AREA !== "undefined" ? SUMV_AREA : require("./area.js");
  const GEO = typeof SUMV_GEO !== "undefined" ? SUMV_GEO : require("./geometry.js");
  const ROOMS = typeof SUMV_ROOMS !== "undefined" ? SUMV_ROOMS : require("./rooms.js");

  // Rotate a point about (200, 200) by deg, like an SVG rotate(deg) of the map layer.
  function rotPt(p, deg) {
    const a = (deg * Math.PI) / 180, dx = p.x - 200, dy = p.y - 200;
    return { x: 200 + dx * Math.cos(a) - dy * Math.sin(a), y: 200 + dx * Math.sin(a) + dy * Math.cos(a) };
  }
  function rectPoly(r) { return [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }]; }

  // rooms: [{ poly (raw), area, cx, cy, name }]; structs: [{ x0,y0,x1,y1, name }]. Returns faces.
  function buildFaces(rooms, structs, mapDeg) {
    const out = [];
    rooms.forEach(r => out.push({ name: r.name || "", area: r.area, centre: rotPt({ x: r.cx, y: r.cy }, mapDeg), polys: [r.poly.map(p => rotPt(p, mapDeg))], room: true, rawC: { x: r.cx, y: r.cy }, rawPoly: r.poly }));
    structs.forEach(s => {
      const c = { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2 }, raw = rectPoly(s);
      out.push({ name: s.name, area: (s.x1 - s.x0) * (s.y1 - s.y0), centre: rotPt(c, mapDeg), polys: [raw.map(p => rotPt(p, mapDeg))], room: false, rawC: c, rawPoly: raw });
    });
    // Vastu Draw rule: an item belongs to the room that contains its FIRST corner (engine.js: inside(f.pts[0], o.pts)).
    // A room inside another room (a closed loop, audit A2 M3) belongs to the smallest room around it.
    out.forEach(f => {
      if (f.room) {
        const parents = out.filter(g => g.room && g !== f && g.area > f.area && ROOMS.isNestedIn(f.rawPoly, g.rawPoly));
        f.within = parents.sort((a, b) => a.area - b.area)[0] || null;
      } else {
        f.within = out.find(g => g.room && ROOMS.inside(f.rawPoly[0], g.rawPoly)) || null;
      }
    });
    return out;
  }
  // Weighted pieces: each polygon with its weight (+1 counted, 0 inside a counted room, -1 left out inside a counted room).
  function pieces(faces, skip) {
    const out = [];
    faces.forEach(f => { const w = AREA.weight(f, skip); if (w) f.polys.forEach(p => out.push({ poly: p, w })); });
    return out;
  }
  // Area per zone: sum over the weighted pieces of (piece clipped by the zone wedge) x weight.
  function zoneAreas(pcs, zones, c, rot) {
    const out = zones.map(() => 0);
    pcs.forEach(pc => GEO.zoneRegions(pc.poly, c, zones, rot, R_BIG).forEach((r, i) => { out[i] += pc.w * r.area; }));
    return out;
  }
  // Common regions: each weighted piece clipped by each 16-zone wedge and each 12-zone wedge, with its category.
  // The same list is used for the numbers (commonTotals) and for the shapes drawn on the plan, so they always agree.
  function commonRegions(pcs, st16, st12, z16, z12, c, rot16, rot12, commonCategory) {
    const out = [];
    pcs.forEach(pc => {
      z16.forEach((z, i) => {
        if (!st16[i] || st16[i] === "neutral") return;
        const p16 = GEO.clipByConvex(pc.poly, GEO.wedge(c, z.centre + rot16 - z.width / 2, z.centre + rot16 + z.width / 2, R_BIG));
        if (p16.length < 3) return;
        z12.forEach((y, j) => {
          const k = commonCategory(st16[i], st12[j]);
          if (!k) return;
          const w12 = GEO.wedge(c, y.centre + rot12 - y.width / 2, y.centre + rot12 + y.width / 2, R_BIG);
          const poly = GEO.clipByConvex(p16, w12);
          if (poly.length >= 3) out.push({ key: k, w: pc.w, poly });
        });
      });
    });
    return out;
  }
  // Common totals by category (plan units).
  function commonTotals(pcs, st16, st12, z16, z12, c, rot16, rot12, commonCategory) {
    const cat = { "green-both": 0, "red-both": 0, conflict: 0 };
    commonRegions(pcs, st16, st12, z16, z12, c, rot16, rot12, commonCategory).forEach(r => { cat[r.key] += r.w * GEO.area(r.poly); });
    return cat;
  }
  // Counted area (weights applied): plan units.
  function countedArea(pcs) { return pcs.reduce((t, pc) => t + pc.w * GEO.area(pc.poly), 0); }

  const api = { rotPt, buildFaces, pieces, zoneAreas, commonRegions, commonTotals, countedArea };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ZA = api;
})(typeof window !== "undefined" ? window : globalThis);
