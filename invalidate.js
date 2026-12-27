/* Project SUMV, version 0.2.14. Change ID: SUMV-0.2.13-invalidate. Date 2026-12-17.
   Purpose: ONE source of truth for what the user has made, and for what each trigger removes (audit B3 MJ-B3-2,
   A6 MJ-A6-1). Every question, message and clear comes from these two tables:
     ITEMS    : every kind of user-made state, how to count it, and how to empty it.
     TRIGGERS : for each action (new picture, PDF page, remove picture, start over, ...) what it removes and what it keeps.
   A question is asked only when the trigger would remove something; its text lists exactly those items.
   Pure logic: tested in invalidate.test.js (including a generic test over every trigger). */
(function (root) {
  // The user-made state. count(S) says how much of it exists; empty(S) clears it.
  // Vastu Draw defaults for what counts (true = left out). Same as area.js DEFAULT_LEAVE_OUT; a test checks they agree.
  const DEFAULT_LEAVE = { Balcony: true, Terrace: true, "Open area": true, Garage: true, Verandah: true };
  // Same rule as area.js leftOut(): a name is left out when its value is true (a name not stored counts).
  // Only the stored value of a name can differ from the default, so Stairs, Shaft and Lift stored as false are not a change.
  const leftOutOf = (L, k) => !!(L || DEFAULT_LEAVE)[k];
  function leaveChanges(S) {
    const names = new Set([...Object.keys(DEFAULT_LEAVE), ...Object.keys(S.leaveOut || {})]);
    return [...names].filter(k => leftOutOf(S.leaveOut, k) !== leftOutOf(DEFAULT_LEAVE, k)).sort();
  }
  const ITEMS = {
    // Walls the app read from the picture and the user never kept are not the user's work: they are not counted.
    walls: { label: "drawn walls", count: S => S.walls.filter(w => w.src !== "suggested" || S.wallsOk).length, empty: S => { S.walls = []; } },
    rooms: { label: "room types and bathrooms", count: S => Object.keys(S.rooms || {}).length, empty: S => { S.rooms = {}; } },
    holes: { label: "answers for closed loops", count: S => Object.keys(S.holes || {}).length, empty: S => { S.holes = {}; } },
    stairs: { label: "stairs and lifts", count: S => S.stairs.length, empty: S => { S.stairs = []; } },
    outdoor: { label: "balconies, verandahs and other outdoor areas", count: S => S.outdoor.length, empty: S => { S.outdoor = []; } },
    // The what-counts choices. Only a choice that differs from the default is user-made; each one is named (B8 A8 F1).
    leaveOut: { label: "what counts in the zone area", count: S => leaveChanges(S).length, detail: S => leaveChanges(S).map(k => k + (leftOutOf(S.leaveOut, k) ? " left out" : " counted")).join(", "), empty: S => { S.leaveOut = Object.assign({}, DEFAULT_LEAVE); } },
    scale: { label: "the scale", count: S => (S.measured ? 1 : 0), empty: S => { S.measured = false; S.perFt = null; } },
    rotation: { label: "map and layer rotation", count: S => ((S.rot.map || S.rot.c16 || S.rot.c12) ? 1 : 0), empty: S => { S.rot = { map: 0, c16: 0, c12: 0 }; } },
    centre: { label: "the moved centre", count: S => (S.manualCentre ? 1 : 0), empty: S => { S.manualCentre = null; } },
    picture: { label: "the picture", count: S => (S.img ? 1 : 0), empty: S => { S.img = null; } }
  };
  const ORDER = Object.keys(ITEMS);
  const GEOMETRY = ["walls", "rooms", "holes", "stairs", "outdoor"];

  // What each trigger removes (clears) and keeps. Everything not in `clears` is kept.
  // The centre is worked out from the geometry, so it goes with the geometry; the scale and rotation are kept.
  const TRIGGERS = {
    "new-picture-keep": { clears: [], keeps: [...GEOMETRY, "centre", "leaveOut", "scale", "rotation"] },
    "new-picture": { clears: [...GEOMETRY, "centre"], keeps: ["leaveOut", "scale", "rotation"] },
    "pdf-page": { clears: [...GEOMETRY, "centre"], keeps: ["leaveOut", "scale", "rotation"] },
    "remove-keep": { clears: [], keeps: [...GEOMETRY, "centre", "leaveOut", "scale", "rotation"] },
    "remove-all": { clears: [...GEOMETRY, "centre"], keeps: ["leaveOut", "scale", "rotation"] },
    "start-over": { clears: ORDER, keeps: [] }
  };

  // Confirmations that a change makes false (the done steps and the gate flags). Kept separate from the items.
  const WALL_FLAGS = ["wallsOk", "roomsOk", "bathsOk", "stairsOk", "outdoorOk", "centreOk", "openIntended", "smallOk"];
  const CONFIRM = {
    "wall-edit": { done: [2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel", "centreSig"] },
    "map-turn": { done: [], flags: ["centreOk"], clear: [] },
    "counted-set": { done: [], flags: ["centreOk"], clear: [] },
    "picture-remove-keep": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"] },
    "picture-replace-keep": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"] },
    "picture-replace-restart": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"], trigger: "new-picture" },
    "pdf-page-restart": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"], trigger: "pdf-page" },
    "picture-remove-all": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"], trigger: "remove-all" },
    "start-over": { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel", "manualCentre"], trigger: "start-over" }
  };
  // a picture or page that keeps the walls: its geometry is kept, its confirmations are not
  const KEEP_KIND = { "picture-replace-keep": "new-picture-keep" };

  // What a trigger would remove right now: the items that exist and would be cleared, with their labels.
  // The question text and the message are built from this list only.
  function describeTrigger(S, trigger) {
    const t = TRIGGERS[trigger];
    if (!t) throw new Error("unknown trigger: " + trigger);
    // text = the label plus the detail (e.g. which what-counts choices), for the question and the message
    const removes = t.clears.filter(k => ITEMS[k].count(S) > 0).map(k => {
      const detail = ITEMS[k].detail ? ITEMS[k].detail(S) : "";
      return { key: k, label: ITEMS[k].label, text: ITEMS[k].label + (detail ? " (" + detail + ")" : ""), count: ITEMS[k].count(S) };
    });
    const keeps = t.keeps.filter(k => ITEMS[k].count(S) > 0).map(k => ITEMS[k].label);
    return { removes, keeps, asks: removes.length > 0 };
  }
  // The sentence the user reads before a removal: "This will remove: ..." (empty when nothing user-made would go).
  function removalText(S, trigger) {
    const d = describeTrigger(S, trigger);
    if (!d.asks) return "";
    return "This will remove: " + d.removes.map(r => (r.key === "walls" || r.key === "stairs" || r.key === "outdoor" ? r.count + " " : "") + (r.key === "walls" && r.count === 1 ? "drawn wall" : r.text)).join(", ") + ".";
  }

  // Apply a confirmation kind to a state object S (mutates S). Returns the names of what it cleared.
  function applyInvalidation(S, kind) {
    const row = CONFIRM[kind] || (KEEP_KIND[kind] ? { done: [1, 2, 3, 4, 5], flags: WALL_FLAGS, clear: ["sel"] } : null);
    if (!CONFIRM[kind] && kind !== "picture-replace-keep" && !row) throw new Error("unknown change: " + kind);
    if (!row) throw new Error("unknown change: " + kind);
    const cleared = [];
    // walls the user had accepted stay accepted: without this, one new wall turned them all back into suggestions
    if (kind === "wall-edit" && S.wallsOk) S.walls.forEach(w => { if (w.src === "suggested") w.src = "traced"; });
    row.done.forEach(n => { S.done[n] = false; cleared.push("done" + n); });
    row.flags.forEach(f => { S[f] = false; cleared.push(f); });
    const blank = { sel: null, centreSig: "", manualCentre: null };
    row.clear.forEach(f => { S[f] = blank[f]; cleared.push(f); });
    if (row.trigger) TRIGGERS[row.trigger].clears.forEach(k => { ITEMS[k].empty(S); cleared.push(k); });
    if (kind === "start-over") { S.img = null; cleared.push("img"); }
    return cleared;
  }

  // A step stays "done" only while what was ticked for it is still ticked (audit 21 Dec, SUM-01). A new or changed
  // stair or area, or a removed tick, takes a tick off, and the results would silently leave that item out. So that
  // step and every later step must be confirmed again. Returns the step numbers that were un-done.
  function reconcileDone(S) {
    const step3 = S.roomsOk && S.bathsOk && S.stairsOk;
    let from = 0;
    // a later step never stays done when an earlier one is not (audit of PR 5, finding 2 and the minor left on steps 1 and 2)
    if (!S.done[1]) from = 1;
    // an unticked 'Walls match my plan' drops the suggested walls from the rooms, so step 2 and later must be confirmed again
    else if (!S.done[2] || !S.wallsOk) from = 2;
    else if (!S.done[3] || !step3) from = 3;
    else if (!S.done[4] || !S.outdoorOk) from = 4;
    const undone = [];
    if (from) for (let n = from; n <= 5; n++) if (S.done[n]) { S.done[n] = false; undone.push(n); }
    return undone;
  }

  // The current step is never past the first unconfirmed step, so results are not drawn without unconfirmed items
  // and "Done" is never a dead button (audit of PR 5, finding 1). A plan with nothing drawn has no items to leave
  // out, so it stays where it is and step 5 says there are no walls. Returns true when the step moved back.
  function stepBack(S) {
    if (!(S.walls.length || S.stairs.length || S.outdoor.length)) return false;
    const first = [1, 2, 3, 4].find(n => !S.done[n]);
    if (!first || S.step <= first) return false;
    S.step = first;
    return true;
  }

  const api = { DEFAULT_LEAVE, ITEMS, TRIGGERS, CONFIRM, ORDER, GEOMETRY, WALL_FLAGS, describeTrigger, removalText, applyInvalidation, reconcileDone, stepBack };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_INVALIDATE = api;
})(typeof window !== "undefined" ? window : globalThis);
