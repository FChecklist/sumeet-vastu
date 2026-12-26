/* Project SUMV, version 0.4.0. Change ID: CHG-SUMV-20261226-001. Date 2026-12-26.
   Purpose: a made-up practice drawing, drawn here in code. It is not any real or client house.
   Used by 'Try with a sample drawing' on step 1. */
(function (root) {
  // Walls as [x1, y1, x2, y2] on a 1000 x 800 sheet: an outer wall and four simple rooms.
  const WALLS = [
    [140, 110, 860, 110], [860, 110, 860, 650], [860, 650, 140, 650], [140, 650, 140, 110],
    [520, 110, 520, 650], [140, 390, 520, 390], [520, 330, 860, 330]
  ];
  function draw(doc) {
    const c = doc.createElement("canvas"); c.width = 1000; c.height = 800;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#111"; g.lineWidth = 12; g.lineCap = "square";
    WALLS.forEach(w => { g.beginPath(); g.moveTo(w[0], w[1]); g.lineTo(w[2], w[3]); g.stroke(); });
    // the label is part of the picture, so it can never be taken for a real house
    g.fillStyle = "#444"; g.font = "bold 34px system-ui, sans-serif"; g.textAlign = "center";
    g.fillText("SAMPLE DRAWING - practice only", 500, 735);
    return c;
  }
  const api = { WALLS, draw };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_SAMPLE = api;
})(typeof window !== "undefined" ? window : globalThis);
