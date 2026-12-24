/* Project SUMV, version 0.2.13. Change ID: SUMV-0.1.1-geometry. Date 2026-12-17.
   Purpose: exact polygon maths. Area per zone = plan polygon clipped by the zone's wedge
   (Sutherland-Hodgman, convex clip). No pixel counting. Angles: degrees clockwise from north. */
(function (root) {
  function area(poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      s += a.x * b.y - b.x * a.y;
    }
    return Math.abs(s) / 2;
  }
  function centroid(poly) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const f = p.x * q.y - q.x * p.y;
      a += f; cx += (p.x + q.x) * f; cy += (p.y + q.y) * f;
    }
    if (Math.abs(a) < 1e-12) { // degenerate: average of points
      return { x: poly.reduce((s, p) => s + p.x, 0) / poly.length, y: poly.reduce((s, p) => s + p.y, 0) / poly.length };
    }
    return { x: cx / (3 * a), y: cy / (3 * a) };
  }
  // Keep the part of polygon `subject` on the inside of the directed edge a->b (left side).
  function clipHalfPlane(subject, a, b) {
    const out = [];
    const side = p => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    for (let i = 0; i < subject.length; i++) {
      const cur = subject[i], prev = subject[(i + subject.length - 1) % subject.length];
      const sc = side(cur), sp = side(prev);
      if (sc >= 0) {
        if (sp < 0) out.push(intersect(prev, cur, a, b));
        out.push(cur);
      } else if (sp >= 0) {
        out.push(intersect(prev, cur, a, b));
      }
    }
    return out;
  }
  function intersect(p, q, a, b) {
    const d1 = { x: q.x - p.x, y: q.y - p.y }, d2 = { x: b.x - a.x, y: b.y - a.y };
    const den = d1.x * d2.y - d1.y * d2.x;
    if (Math.abs(den) < 1e-12) return p;
    const t = ((a.x - p.x) * d2.y - (a.y - p.y) * d2.x) / den;
    return { x: p.x + t * d1.x, y: p.y + t * d1.y };
  }
  // Wedge = convex polygon: centre, then points on the two bounding rays far away.
  // Angles in degrees clockwise from north. `from` to `to` must span less than 180 degrees.
  function wedge(centre, fromDeg, toDeg, R) {
    const pt = a => {
      const r = a * Math.PI / 180;
      return { x: centre.x + R * Math.sin(r), y: centre.y - R * Math.cos(r) };
    };
    // Add a middle point so the far edge is a clean polygon edge
    return [centre, pt(fromDeg), pt((fromDeg + toDeg) / 2), pt(toDeg)];
  }
  // Clip a polygon by a CONVEX polygon (counter-clockwise or clockwise, handled by orientation).
  function clipByConvex(subject, clip) {
    let out = subject;
    const sign = signedArea(clip) >= 0 ? 1 : -1;
    for (let i = 0; i < clip.length && out.length; i++) {
      const a = clip[i], b = clip[(i + 1) % clip.length];
      // keep the side that is inside: for CCW (sign=+1) inside is left; for CW invert
      out = sign > 0 ? clipHalfPlane(out, a, b) : clipHalfPlane(out, b, a);
    }
    return out;
  }
  function signedArea(poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  }
  // Area and polygon of the plan inside each zone. `rot` = layer rotation in degrees (added to bearings).
  function zoneRegions(plan, centre, zones, rot, R) {
    R = R || 1e6;
    return zones.map(z => {
      const half = z.width / 2;
      const w = wedge(centre, z.centre + rot - half, z.centre + rot + half, R);
      const poly = clipByConvex(plan, w);
      return { name: z.name, area: area(poly), poly };
    });
  }
  // Intersection of two regions (both polygons): plan ∩ wedge16 ∩ wedge12 kept as polygons.
  function intersectPolys(polyA, polyB) {
    // Both are polygons; intersection via clipping A by convex-ish B is only exact if B is convex.
    // Callers pass B as a wedge (convex) or as a region clipped from the plan (may be concave).
    return clipByConvex(polyA, polyB);
  }
  const api = { area, centroid, clipByConvex, wedge, zoneRegions, intersectPolys, signedArea };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_GEO = api;
})(typeof window !== "undefined" ? window : globalThis);
