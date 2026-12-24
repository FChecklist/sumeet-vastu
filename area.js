/* Project SUMV, version 0.2.14. Change ID: SUMV-0.2.1-area. Date 2026-12-17.
   Purpose: the shared rules for WHAT COUNTS in the zone area and WHERE THE CENTRE IS.
   Used by this app (app.js) and meant to be reused by the P10 Vastu Draw session.

   SOURCE (ported, not reinvented): Vastu Draw (repo FChecklist/vastu-draw), commit 3b91503, engine.js:
     - gravity(faces, skip)  = centre of gravity of the faces, each weighted by its area and by
       weight(f, skip): 1 counted, 0 left out.  (engine.js lines 156-163 at 3b91503)
     - centreMoved(a, b, tol) = true when the centre moved more than tol, or only one side is missing.
                                (engine.js lines 262-265 at 3b91503)
     - leaveOut defaults = app.js fresh(): Balcony, Terrace, Open area, Garage, Verandah are NOT counted.
     - COUNTABLE list = vastu-draw app.js line 9 (commit 3b91503 / working tree at 17 Dec 2026).
   Rooms and bathrooms always count. Left-out types are skipped from the centre and the zone area.

   Units: plan units (the 400 x 400 editing square). No scale is set in this build, so areas are not
   in square feet yet. */
(function (root) {
  const EPS = 1e-6;

  // Types that can be counted in the zone area (Vastu Draw COUNTABLE).
  const COUNTABLE = ["Balcony", "Verandah", "Terrace", "Courtyard", "Stairs", "Shaft", "Lift", "Garage", "Open area"];

  // Vastu Draw defaults: leaveOut true = NOT counted. Anything not listed here is counted.
  const DEFAULT_LEAVE_OUT = { Balcony: true, Terrace: true, "Open area": true, Garage: true, Verandah: true };

  // Is a face left out (not counted)? leaveOut is an object of { typeName: true }.
  function leftOut(name, leaveOut) {
    if (name === "Hole") return true;          // a closed loop the user marked as a hole is never counted (audit A2 M3)
    return !!(leaveOut || DEFAULT_LEAVE_OUT)[name];
  }
  // Weight of one face: 0 when left out, otherwise 1. (Vastu Draw's -1 for a space left out
  // inside a counted room is kept for the nested case: f.within is set by the caller when used.)
  function weight(f, skip) {
    const around = f.within && !skip(f.within);
    return skip(f) ? (around ? -1 : 0) : around ? 0 : 1;
  }

  // Centre of gravity of faces. Each face: { area, centre:{x,y}, name, within? }.
  // skip(face) returns true when the face is left out. Returns null when nothing counts.
  function gravity(faces, skip) {
    skip = skip || (() => false);
    let A = 0, x = 0, y = 0;
    for (const f of faces) {
      const a = f.area * weight(f, skip);
      A += a; x += f.centre.x * a; y += f.centre.y * a;
    }
    return A > EPS ? { x: x / A, y: y / A, area: A } : null;
  }

  // Did the centre move? Same rule as Vastu Draw (tolerance default 0.05 of a unit, scaled by the caller).
  function centreMoved(a, b, tol) {
    tol = tol === undefined ? 0.05 : tol;
    if (!a || !b) return !!a !== !!b;
    return Math.hypot(a.x - b.x, a.y - b.y) > tol;
  }

  // Centre tolerance in plan units. With the scale set: Vastu Draw's perFt * 0.05 (0.05 ft).
  // Without the scale: 0.25 percent of the plan's diagonal.
  function centreTolerance(perFt, diagonal) {
    if (perFt) return perFt * 0.05;
    return 0.0025 * diagonal;
  }

  // A real length typed by the user (audit A2): 15, 15.5, 15'2, 15'2 1/2, 15 ft, 6 in, 6", 15 1/2.
  // Anything else is NaN, so the caller shows a message instead of guessing.
  function parseFeet(t) {
    const s = String(t).trim().toLowerCase().replace(/\s+/g, " ");
    let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet)\s*(?:(\d+(?:\.\d+)?)(?:\s(\d+)\/(\d+))?\s*(?:"|in|inch|inches)?)?$/);
    if (m) {
      const inch = m[2] ? +m[2] : 0;
      const frac = m[3] ? (+m[4] ? +m[3] / +m[4] : NaN) : 0;
      if (inch >= 12 || frac >= 12) return NaN;           // 15'14 is not a length: refuse (audit A3)
      return +m[1] + (inch + frac) / 12;
    }
    m = s.match(/^(\d+(?:\.\d+)?)\s*(?:in|inch|inches|")$/);
    if (m) return +m[1] / 12;
    m = s.match(/^(\d+) (\d+)\/(\d+)$/);
    if (m) return +m[2] && +m[3] ? +m[1] + +m[2] / +m[3] : NaN;
    if (/^\d+(\.\d+)?$/.test(s)) return +s;
    return NaN;
  }

  const api = { COUNTABLE, DEFAULT_LEAVE_OUT, leftOut, weight, gravity, centreMoved, centreTolerance, parseFeet };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_AREA = api;
})(typeof window !== "undefined" ? window : globalThis);
