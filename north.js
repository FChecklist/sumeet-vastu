/* Project SUMV, version 0.3.0. Change ID: SUMV-0.3.0-north. Date 2026-12-24.
   Purpose: the drawing turns to North and the chakras stay fixed (owner decision). Plain functions:
   turn a drawing, move a dragged centre with it, and open plans saved by older versions. */
(function (root) {
  const DIRS = [["Top", 0], ["Top right", 45], ["Right", 90], ["Bottom right", 135], ["Bottom", 180], ["Bottom left", 225], ["Left", 270], ["Top left", 315]];
  const norm = d => ((d % 360) + 360) % 360;
  // Where North points on the ORIGINAL plan, for a drawing that has been turned by `map` degrees.
  const northFromMap = map => norm(-map);
  // How far to turn the drawing so that North (at `dir` on the original plan) points up.
  const mapFromNorth = dir => norm(-dir);
  // Turn a screen point about the middle of the drawing (200, 200).
  function turnPoint(p, deg) {
    const r = deg * Math.PI / 180, dx = p.x - 200, dy = p.y - 200;
    return { x: 200 + dx * Math.cos(r) - dy * Math.sin(r), y: 200 + dx * Math.sin(r) + dy * Math.cos(r) };
  }
  // Set the drawing turn; a centre the user dragged stays on the same spot of the house.
  function setMap(S, map) {
    const next = norm(map), delta = next - (S.rot.map || 0);
    if (S.manualCentre && delta) S.manualCentre = turnPoint(S.manualCentre, delta);
    S.rot.map = next;
  }
  // Older plans could turn the chakras. When both were turned by the same angle, turning the drawing the
  // opposite way gives the same zone areas, so do that. When they differ, one drawing turn cannot express
  // both: the stored angles are KEPT (results unchanged) and the screen offers to put the chakras straight.
  function migrate(S) {
    const a = norm(S.rot.c16 || 0), b = norm(S.rot.c12 || 0);
    if (!a || a !== b) return false;
    setMap(S, (S.rot.map || 0) - a);
    S.rot.c16 = 0; S.rot.c12 = 0;
    return true;
  }
  // Opening a saved plan from before 0.3.0: both chakras on, photo hidden on the chakra screen.
  function upgrade(S, saved) {
    S.show = Object.assign({ c16: true, c12: true, common: false, padas: false, photo: false, tracePhoto: true }, S.show);
    if (!saved.ui) { S.show.c16 = true; S.show.c12 = true; migrate(S); }
    // a plan whose rooms were confirmed before the small-part warning existed stays confirmed
    if (saved.roomsOk && saved.smallOk === undefined) S.smallOk = true;
    S.ui = 3;
    return S;
  }
  const api = { DIRS, norm, northFromMap, mapFromNorth, turnPoint, setMap, migrate, upgrade };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_NORTH = api;
})(typeof window !== "undefined" ? window : globalThis);
