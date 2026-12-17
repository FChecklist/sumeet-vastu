/* Project SUMV, version 0.2.12. Change ID: SUMV-0.1.1-core. Date 2026-12-17.
   Purpose: the owner's rules, as plain functions (tested in core.test.js).
   AVG = total / count; UPPER = (AVG + MAX) / 2; LOWER = (AVG + MIN) / 2.
   GREEN = area > UPPER; RED = area < LOWER; otherwise NEUTRAL.
   BORDERLINE = within 1 percent of either threshold (still shown with its colour). */
(function (root) {
  function summary(areas) {
    const total = areas.reduce((s, v) => s + v, 0);
    const n = areas.length || 1;
    const avg = total / n;
    const max = Math.max(...areas), min = Math.min(...areas);
    return { total, avg, max, min, upper: (avg + max) / 2, lower: (avg + min) / 2 };
  }
  // Colour of one zone. Strict comparisons. Borderline if within 1% of a threshold.
  function classify(area, s) {
    let colour = "neutral";
    if (area > s.upper) colour = "green";
    else if (area < s.lower) colour = "red";
    const near = t => Math.abs(area - t) <= 0.01 * Math.abs(t);
    const borderline = near(s.upper) || near(s.lower);
    return { colour, borderline };
  }
  function shares(areas, total) {
    return areas.map(a => (total > 0 ? (a / total) * 100 : 0));
  }
  // Common area categories (requirement 15). ASSUMPTION confirmed by owner spec: the three
  // results are green-in-both, red-in-both, and conflict (green in one chakra, red in the other).
  function commonCategory(c16, c12) {
    if (c16 === "green" && c12 === "green") return "green-both";
    if (c16 === "red" && c12 === "red") return "red-both";
    if ((c16 === "green" && c12 === "red") || (c16 === "red" && c12 === "green")) return "conflict";
    return null;
  }
  const api = { summary, classify, shares, commonCategory };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_CORE = api;
})(typeof window !== "undefined" ? window : globalThis);
