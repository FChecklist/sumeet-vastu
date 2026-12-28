/* Project SUMV, version 0.6.1. Change CHG-SUMV-20261228-001. Date 2026-12-28.
   Purpose: "Save my work file" and "Open my work file". One file holds the whole work and the plan picture, so the user has a
   backup the browser cannot clear. It is made and read on the phone; nothing is sent anywhere. */
(function (root) {
  const isNum = v => typeof v === "number" && isFinite(v);
  const isPoint = p => !!p && isNum(p.x) && isNum(p.y);
  const isObject = v => !!v && typeof v === "object" && !Array.isArray(v);
  function pack(state, picture, appVersion) {
    return JSON.stringify({ app: "SUMV", kind: "work", format: 1, version: appVersion, saved: new Date().toISOString(), state, picture: picture || null });
  }
  // Returns { state, picture }, or null when the text is not a usable work file (then nothing is changed).
  function unpack(text) {
    let f;
    try { f = JSON.parse(text); } catch (e) { return null; }
    if (!isObject(f) || f.app !== "SUMV" || f.kind !== "work" || f.format !== 1) return null;
    const s = f.state, picture = f.picture;
    if (!isObject(s) || !Array.isArray(s.walls) || !s.walls.every(w => !!w && isPoint(w.a) && isPoint(w.b))) return null;
    if (![1, 2, 3, 4, 5].includes(s.step) || !isObject(s.done) || !isObject(s.rooms)) return null;
    if (!Array.isArray(s.stairs) || !Array.isArray(s.outdoor)) return null;
    if (picture !== null && !(typeof picture === "string" && /^data:image\/[a-z+]+;base64,/.test(picture))) return null;
    if (s.img && !(isObject(s.img) && isNum(s.img.w) && isNum(s.img.h) && s.img.w > 0 && s.img.h > 0 && isObject(s.img.f) && picture)) return null;
    return { state: s, picture };
  }
  // The largest work file that can be opened again. Whatever is saved must fit under it (0.6.1).
  const MAX_BYTES = 40 * 1024 * 1024;
  // The same work with a smaller copy of the picture: the picture's size and scale change together, so it sits
  // in exactly the same place on the plan and the walls still line up.
  function withSmallerPicture(state, w, h) {
    const img = state.img, k = img.w / w;
    return Object.assign({}, state, { img: Object.assign({}, img, { w, h, f: Object.assign({}, img.f, { s: img.f.s * k }) }) });
  }
  const api = { pack, unpack, MAX_BYTES, withSmallerPicture };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_WORK = api;
})(typeof window !== "undefined" ? window : globalThis);
