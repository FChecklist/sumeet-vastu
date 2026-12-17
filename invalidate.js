/* Project SUMV, version 0.2.6. Change ID: SUMV-0.2.6-invalidate. Date 2026-12-17.
   Purpose: ONE table that says what a change makes stale (audit B3 MJ-B3-2). Remove, replace, start over,
   a wall edit and a map turn all go through applyInvalidation, so no path forgets a confirmation.
   Pure logic: tested in invalidate.test.js. */
(function (root) {
  // The confirmations that a wall edit or a new picture can make false.
  const WALL_FLAGS = ["wallsOk", "roomsOk", "bathsOk", "stairsOk", "outdoorOk", "centreOk", "openIntended"];
  const DRAWING = ["walls", "rooms", "stairs", "outdoor", "holes"];
  const EMPTY = { walls: [], rooms: {}, stairs: [], outdoor: [], holes: {} };

  // kind -> what it clears. done: step numbers whose confirmation is dropped. reset: state fields set to a value.
  const TABLE = {
    "wall-edit": { done: [2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel", "centreSig"] },
    "map-turn": { done: [], flags: ["centreOk"], clear: [] },
    "counted-set": { done: [], flags: ["centreOk"], clear: [] },
    "picture-remove-keep": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"] },
    "picture-replace-keep": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"] },
    "picture-replace-restart": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"], drawing: true },
    "picture-remove-all": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"], drawing: true },
    "start-over": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel", "manualCentre"], drawing: true, everything: true }
  };

  // Apply the table to a state object S (mutates S). Returns the list of cleared fields, for tests.
  function applyInvalidation(S, kind) {
    const row = TABLE[kind];
    if (!row) throw new Error("unknown change: " + kind);
    const cleared = [];
    row.done.forEach(n => { S.done[n] = false; cleared.push("done" + n); });
    row.flags.forEach(f => { S[f] = false; cleared.push(f); });
    const blank = { sel: null, centreSig: "", manualCentre: null };
    row.clear.forEach(f => { S[f] = blank[f]; cleared.push(f); });
    if (row.drawing) Object.keys(EMPTY).forEach(k => { S[k] = JSON.parse(JSON.stringify(EMPTY[k])); cleared.push(k); });
    if (row.everything) { S.img = null; cleared.push("img"); }
    return cleared;
  }

  const api = { TABLE, applyInvalidation, WALL_FLAGS, DRAWING };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_INVALIDATE = api;
})(typeof window !== "undefined" ? window : globalThis);
