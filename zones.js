/* Project SUMV, version 0.1.0. Change ID: SUMV-0.1.0-zones. Date 2026-12-17.
   Purpose: zone tables as DATA. Each zone is a sector of the plan, measured in degrees
   clockwise from NORTH (0 = up on the screen). The 16-zone table is the standard
   22.5-degree Mahavastu layout. The 12-zone table is a PLACEHOLDER (12 x 30 degrees,
   names TBD). The owner must supply the real 12-zone names and angles. Do not treat the
   12-zone names as final. */
(function (root) {
  // Plain-English: 16 zones, each 22.5 degrees wide, starting at north.
  const ZONES_16 = Array.from({ length: 16 }, (_, i) => ({
    id: "M" + (i + 1), name: "Mahavastu zone " + (i + 1) + " (name TBD)",
    start: i * 22.5, end: (i + 1) * 22.5
  }));
  // PLACEHOLDER: 12 equal 30-degree sectors. Names and angles NOT yet confirmed by owner.
  const ZONES_12_PLACEHOLDER = Array.from({ length: 12 }, (_, i) => ({
    id: "S" + (i + 1), name: "PLACEHOLDER 12-zone " + (i + 1) + " (name TBD)",
    start: i * 30, end: (i + 1) * 30
  }));
  const api = { ZONES_16, ZONES_12_PLACEHOLDER };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ZONES = api;
})(typeof window !== "undefined" ? window : globalThis);
