/* Project SUMV, version 0.1.0. Change ID: SUMV-0.1.0-core. Date 2026-12-17.
   Purpose: pure logic (no screen code): averages, above/below levels, red/green status,
   the common red/green area of two chakras, and the angle of a point. Kept separate so the
   unit tests can check the maths without a phone. */
(function (root) {
  // Plain-English: the "average" of the zone values is the usual mean.
  function average(values) {
    if (!values.length) return 0;
    return values.reduce((s, v) => s + v, 0) / values.length;
  }
  // Owner formulas: above = (average + highest) / 2 ; below = (average + lowest) / 2
  function aboveLevel(values) {
    return (average(values) + Math.max(...values)) / 2;
  }
  function belowLevel(values) {
    return (average(values) + Math.min(...values)) / 2;
  }
  // A zone is GREEN when its value is above the average, RED when below (equal = "even").
  function statusOf(values) {
    const avg = average(values);
    return values.map(v => (v > avg ? "green" : v < avg ? "red" : "even"));
  }
  // Angle in degrees clockwise from north (0 = up), for a point relative to a centre.
  function angleDeg(dx, dy) {
    const a = (Math.atan2(dx, -dy) * 180) / Math.PI; // screen y grows downward
    return (a + 360) % 360;
  }
  // Which zone index (0-based) a given angle falls in, for a list of zones {start,end}.
  function zoneIndexOf(zones, angle) {
    for (let i = 0; i < zones.length; i++) {
      if (angle >= zones[i].start && angle < zones[i].end) return i;
    }
    return zones.length - 1;
  }
  // Common area: angles (sampled every 1 degree) where the 16-zone status is green and the
  // 12-zone status is red, and the reverse. Returns the two sample lists so the screen can
  // shade them. ASSUMPTION for owner: "common area of red and green" read as this pairing.
  function commonRedGreen(zones16, status16, zones12, status12) {
    const greenRed = [], redGreen = [];
    for (let a = 0; a < 360; a += 1) {
      const s16 = status16[zoneIndexOf(zones16, a)];
      const s12 = status12[zoneIndexOf(zones12, a)];
      if (s16 === "green" && s12 === "red") greenRed.push(a);
      if (s16 === "red" && s12 === "green") redGreen.push(a);
    }
    return { greenRed, redGreen };
  }
  const api = { average, aboveLevel, belowLevel, statusOf, angleDeg, zoneIndexOf, commonRedGreen };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_CORE = api;
})(typeof window !== "undefined" ? window : globalThis);
