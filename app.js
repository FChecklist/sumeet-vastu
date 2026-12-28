/* Project SUMV, version 0.3.1. Change ID: SUMV-0.3.0-screens. Date 2026-12-24.
   Purpose: ONE SCREEN, five steps in a bottom sheet, map always pinned.
   1 Add plan (image, photo or PDF page) with remove/replace and start over.
   2 Trace walls with a finger (Trace / Move end / Erase, Undo), suggested walls, confirm.
   3 Rooms (cells from the walls, types), bathrooms, stairs.
   4 Balcony and verandah (optional; count in zone area is OFF by default).
   5 Chakras and results: 16-zone, 12-zone, common area, element ring, bar charts.
   0.3.0: three start buttons, straighten a photo, finger wall editing with magnifier, a chakra screen after
   the walls (chakras fixed, North up, the drawing turns), photo hidden unless 'Show photo' is ticked.
   Everything auto-saves to localStorage. North is fixed UP. Objects are a later release. */
/* 0.4.0 (CHG-SUMV-20261226-001, 2026-12-26): guided screen. Six numbered steps (the chakra screen is step 3,
   'Set North'), one 'What to do now' sentence, a preview before a file is used, a photo clarity warning and a
   practice drawing. The stored step numbers are unchanged, so saved plans open as before. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const KEY = "sumv.state.v020";
  const R_BIG = 1e5;
  const ROOM_TYPES = ["Living", "Bedroom", "Kitchen", "Dining", "Study", "Pooja", "Store", "Other"];
  const $ = id => document.getElementById(id);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const blank = () => ({
    step: 1, done: { 1: false, 2: false, 3: false, 4: false, 5: false },
    img: null, imgNote: "", walls: [], wallsOk: false,
    rooms: {}, roomsOk: false, smallOk: false, bathsOk: false, stairs: [], stairsOk: false,
    outdoor: [], outdoorOk: false,
    leaveOut: Object.assign({}, SUMV_AREA.DEFAULT_LEAVE_OUT), centreOk: false, centreSig: "", lastCentre: null, centreNote: "",
    perFt: null, measured: false, imgVisitOnly: false, selArea: null, sample: false, sampleSig: "", openIntended: false, holes: {}, rotDeg: 0, scaleMode: false, scalePts: [], manualCentre: null,
    sel: null, sub: "3a", rot: { map: 0, c16: 0, c12: 0 }, layer: "map", centre: null, ui: 3, look: false,
    show: { c16: true, c12: true, common: false, padas: false, photo: false, tracePhoto: true }
  });
  let S = blank();
  let history = [];          // undo stack of JSON snapshots (per session, not saved: it is lost on reload, F3)
  let reloadedUndo = false;  // true after a reload that had saved work: the undo said to be gone is then shown (F3)
  // The selection is kept only within the step and sub-step it was made in (B8: cleared on a step change).
  const selCtxNow = () => S.step + "/" + (S.sub || "");
  function setSel(v) { S.selArea = v; S.selCtx = selCtxNow(); }
  let pdfDoc = null, pdfLib = null, pdfFile = null;
  // The number the user sees for a stored step: the chakra screen is step 3, so later steps move up by one.
  const shownNo = n => (n < 3 ? n : n + 1);

  // ---------- persistence ----------
  // ---------- persistence: the ONLY place that calls localStorage.setItem (see the structural test) ----------
  // Returns true when the work is stored; false when the browser refused (storage full, private mode...).
  // A visit-only image is kept in memory and left out of storage on purpose; that still counts as saved.
  const SAVE_FAIL = "Could not save on this phone: storage is full, so your work is only in this tab. Finish, or start over later with less storage in use.";
  let saveOk = true;
  // The work as plain data. The picture is kept out: only its size and name go in (audit A2 M5).
  function storedCopy(keepImg) {
    const { img, ...rest } = S;
    const copy = JSON.parse(JSON.stringify(rest));
    copy.img = img && (keepImg || !S.imgVisitOnly) ? { w: img.w, h: img.h, name: img.name, f: img.f, id: img.id } : null;
    copy.imgVisitLost = img && S.imgVisitOnly && !keepImg ? { name: img.name } : null;   // said again on the next visit
    return copy;
  }
  // 0.6.0: once there is real work, ask the browser not to clear it. A request only; asked once per page load.
  let keepAsked = false;
  function keepWork() {
    if (keepAsked || !(S.img || S.walls.length)) return;
    keepAsked = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* not offered */ }
  }
  function save() {
    const copy = storedCopy(false);
    let ok = true;
    try { localStorage.setItem(KEY, JSON.stringify(copy)); }
    catch (e) { ok = false; }
    saveOk = ok;
    if (ok) keepWork();
    const banner = document.getElementById("save-banner");
    if (banner) { banner.textContent = ok ? "" : SAVE_FAIL; banner.hidden = ok; }
    return ok;
  }
  // Every success message after a state change goes through here: it shows the text only when the save worked.
  function sayAfterSave(el, okText) {
    const ok = save();
    if (el) el.textContent = ok ? okText : SAVE_FAIL;
    return ok;
  }
  function load() {
    try {
      const t = localStorage.getItem(KEY);
      if (t) { const old = JSON.parse(t); S = SUMV_NORTH.upgrade(Object.assign(blank(), old), old); reloadedUndo = SUMV_INVALIDATE.describeTrigger(S, "start-over").asks; }   // undo is not saved (F3)
    } catch (e) { S = blank(); }
  }
  // IndexedDB keeps the picture (a 3 to 8 MB photo does not fit in localStorage). Walls and progress stay in localStorage.
  const IDB_NAME = "sumv", IDB_STORE = "kv", IMG_KEY = "plan-image";
  function idbOpen() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(IDB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function idbPut(value) {
    const db = await idbOpen();
    return new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, IMG_KEY);
      tx.oncomplete = () => { db.close(); res(true); };
      tx.onerror = () => { db.close(); rej(tx.error); }; tx.onabort = () => { db.close(); rej(tx.error); };
    });
  }
  async function idbGet() {
    const db = await idbOpen();
    return new Promise((res, rej) => {
      const r = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(IMG_KEY);
      r.onsuccess = () => { db.close(); res(r.result || null); }; r.onerror = () => { db.close(); rej(r.error); };
    });
  }
  // Delete the picture for good (MJ1). Resolves only when the record is gone; the caller checks the result.
  async function idbDelete() {
    const db = await idbOpen();
    return new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(IMG_KEY);
      tx.oncomplete = () => { db.close(); res(true); };
      tx.onerror = () => { db.close(); rej(tx.error); }; tx.onabort = () => { db.close(); rej(tx.error); };
    });
  }
  // After a refresh: bring the picture back from IndexedDB, or say it is missing.
  async function hydrateImage() {
    if (S.imgVisitLost) {
      $("intake-msg").textContent = "The picture was for this visit only, so it is gone after the refresh. Your walls and steps are kept.";
      S.imgVisitLost = null; save();
    }
    if (!S.img || S.img.href) return;
    try {
      const href = await idbGet();
      if (href) { S.img.href = href; S.img.id = S.img.id || "saved-" + Date.now().toString(36); }
      else { S.img = null; $("intake-msg").textContent = "The plan picture was not found after the refresh. Your walls and steps are kept; add the picture again to see it."; }
    } catch (e) { S.img = null; $("intake-msg").textContent = "The plan picture could not be read after the refresh. Your walls and steps are kept."; }
    refresh();
  }
  // Every picture that a change can replace or remove is remembered for this visit, so Undo can bring it back.
  const pictures = {};
  let undone = false;        // true just after Undo, until the next change
  // Snapshot before a change so Undo can restore it.
  // Undo snapshots every item the user made (invalidate.js ITEMS) and the confirmations. The picture itself is
  // never in a snapshot (it is stored once, in IndexedDB, A1 M6); its identity is, so undo can say when the picture
  // now shown is not the one the snapshot was made with (A7 3).
  const SNAP_KEYS = ["walls", "rooms", "holes", "stairs", "outdoor", "leaveOut", "measured", "perFt", "rot", "manualCentre",
    "done", "wallsOk", "roomsOk", "bathsOk", "stairsOk", "outdoorOk", "centreOk", "openIntended", "smallOk", "selArea", "selCtx", "sel", "centreSig"];
  function mark() {
    const snap = {};
    SNAP_KEYS.forEach(k => { snap[k] = JSON.parse(JSON.stringify(S[k] === undefined ? null : S[k])); });
    snap.imgId = S.img ? S.img.id || null : null;
    if (S.img && S.img.id) pictures[S.img.id] = { img: S.img, visitOnly: S.imgVisitOnly };
    undone = false;
    history.push(JSON.stringify(snap));
    if (history.length > 60) history.shift();
  }
  // Undo one step. A step that removed or replaced the picture brings the picture back too.
  async function undo() {
    if (!history.length) return;
    const prev = JSON.parse(history.pop());
    const have = S.img ? S.img.id || null : null, want = prev.imgId || null;
    let img = S.img, visitOnly = S.imgVisitOnly;
    // 'Start again' is undone as a whole: the screen, step and every choice return as they were
    if (prev.full) S = Object.assign(blank(), JSON.parse(prev.full));
    else SNAP_KEYS.forEach(k => { S[k] = prev[k]; });
    let warning = "";
    if (want !== have) {
      const old = want ? pictures[want] : null;
      img = old ? old.img : null; visitOnly = old ? old.visitOnly : false;
      try {
        if (!old) await idbDelete();
        else if (!old.visitOnly) await idbPut(old.img.href);
      } catch (e) { visitOnly = !!old; warning = " The picture could not be kept after a refresh (the browser refused storage), so it is for this visit only."; }
    }
    S.img = img; S.imgVisitOnly = visitOnly;
    ["struct-msg", "room-msg", "scale-msg"].forEach(id => { $(id).textContent = ""; });
    undone = true;
    refresh();
    sayAfterSave($("intake-msg"), "Undone." + warning);
  }

  // ---------- 0.6.0: the work file (backup and restore), see workfile.js ----------
  const MAX_WORK_BYTES = SUMV_WORK.MAX_BYTES;
  const appVersion = () => (document.querySelector('meta[name="app-version"]') || {}).content || "";
  // 0.6.1: a very large picture (kept for this visit only) could make a file that was too big to open again.
  // The file then carries a smaller copy of the picture; the picture on screen is not changed.
  async function saveWork() {
    $("intake-msg").classList.remove("is-error");
    let state = storedCopy(true), picture = S.img && S.img.href, smaller = false;
    let text = null;
    try { text = SUMV_WORK.pack(state, picture, appVersion()); } catch (e) { /* too big even to write out: the smaller copy is tried */ }
    if (picture && (!text || new Blob([text]).size > MAX_WORK_BYTES)) {
      try {
        const im = new Image(); im.src = picture; await im.decode();
        const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
        c.getContext("2d").drawImage(im, 0, 0);
        const small = shrinkCanvas(c);
        state = SUMV_WORK.withSmallerPicture(state, small.width, small.height);
        picture = small.toDataURL("image/jpeg", 0.85); smaller = true;
        text = SUMV_WORK.pack(state, picture, appVersion());
      } catch (e) { text = null; }
    }
    if (!text || new Blob([text]).size > MAX_WORK_BYTES) {
      $("intake-msg").classList.add("is-error");
      $("intake-msg").textContent = "The work file could not be saved: the picture is too large. Add the picture again and choose 'Shrink to fit'.";
      return;
    }
    download(new File([text], "sumeet-vastu-work-" + new Date().toISOString().slice(0, 10) + ".json", { type: "application/json" }));
    $("intake-msg").textContent = "Work file saved. Look in your Downloads." + (smaller ? " The picture in it is a smaller copy, so the file can be opened again." : "");
  }
  const BAD_WORK = "This is not a Sumeet Vastu work file, or it is damaged. Nothing was changed.";
  function badWork() {
    $("intake-msg").classList.add("is-error");
    $("intake-msg").textContent = BAD_WORK;
    $("intake-msg").scrollIntoView({ block: "nearest" });
  }
  async function openWork(file) {
    let work = null;
    try { if (file.size <= MAX_WORK_BYTES) work = SUMV_WORK.unpack(await file.text()); } catch (e) { work = null; }
    if (!work) { badWork(); return; }
    if ((S.img || S.walls.length) && !confirm("Open this work file? It replaces the work now on this phone. You can undo it.")) return;
    closePreview(); pendingReplace = null; pendingBig = null; wantStraight = false;
    ["replace-choice", "big-choice", "remove-choice"].forEach(id => { $(id).hidden = true; });
    $("intake-msg").classList.remove("is-error");
    const before = S;
    mark();                                                      // so Undo can bring the earlier work back, as after 'Start again'
    const last = JSON.parse(history.pop());
    last.full = JSON.stringify(Object.assign({}, S, { img: null }));
    let note = "";
    const next = SUMV_NORTH.upgrade(Object.assign(blank(), work.state), work.state);
    next.imgVisitOnly = false; next.imgVisitLost = null;
    next.img = next.img && work.picture ? Object.assign({}, next.img, { href: work.picture, id: "file-" + Date.now().toString(36) }) : null;
    try { if (next.img) await idbPut(next.img.href); else await idbDelete(); }
    catch (e) { if (next.img) { next.imgVisitOnly = true; note = " The picture could not be kept after a refresh (the browser refused storage), so it is for this visit only."; } }
    history.push(JSON.stringify(last));
    S = next; lastFile = null; pdfDoc = null; outlinePts = null; reloadedUndo = false;
    try { refresh(); }
    catch (e) {                                                  // a file that cannot be shown: the earlier work comes back
      history.pop(); S = before;
      try { if (S.img && !S.imgVisitOnly) await idbPut(S.img.href); else await idbDelete(); } catch (e2) { /* kept in memory */ }
      refresh(); badWork(); return;
    }
    sayAfterSave($("intake-msg"), "Work file opened." + note);
  }

  // ---------- geometry helpers ----------
  // The svg's own matrix is used, so a finger lands where it touches also when the pane is not square.
  function toScreen(svg, ev) {
    const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  }
  function toPlan(svg, ev) { return SUMV_NORTH.turnPoint(toScreen(svg, ev), -S.rot.map); }
  function fit(w, h) {
    const s = Math.min(360 / w, 360 / h);
    return { s, ox: 20 + (360 - w * s) / 2, oy: 20 + (360 - h * s) / 2 };
  }
  function nearestEnd(p, r) {
    let best = null, bd = r;
    S.walls.forEach((w, i) => {
      ["a", "b"].forEach(k => { const d = Math.hypot(w[k].x - p.x, w[k].y - p.y); if (d < bd) { bd = d; best = { i, k }; } });
    });
    return best;
  }
  function distToSeg(p, w) {
    const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, L = dx * dx + dy * dy || 1;
    let t = ((p.x - w.a.x) * dx + (p.y - w.a.y) * dy) / L; t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (w.a.x + t * dx), p.y - (w.a.y + t * dy));
  }

  // ---------- step 1: intake ----------
  async function toCanvas(file) {
    if (file.type === "application/pdf") return pdfPage(file, 1);
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
    c.getContext("2d").drawImage(bmp, 0, 0);
    return c;
  }
  async function pdfPage(file, no) {
    if (!pdfLib) pdfLib = await import("./vendor/pdf.min.mjs");
    pdfLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.mjs";
    if (!pdfDoc || pdfFile !== file.name) {
      pdfDoc = await pdfLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      pdfFile = file.name;
      const sel = $("pdf-page"); sel.innerHTML = "";
      for (let i = 1; i <= pdfDoc.numPages; i++) { const o = document.createElement("option"); o.value = i; o.textContent = "Page " + i; sel.appendChild(o); }
      $("pdf-picker").hidden = pdfDoc.numPages < 2;
    }
    const page = await pdfDoc.getPage(no);
    const v1 = page.getViewport({ scale: 1 });
    // a page with no usable size cannot be shown: say so instead of drawing nothing (MJ3)
    if (!(v1.width > 0 && v1.height > 0 && isFinite(v1.width) && isFinite(v1.height))) throw new Error("this page has no size");
    const vp = page.getViewport({ scale: 1400 / Math.max(v1.width, v1.height) });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    // a page that renders completely blank was not read: say so instead of showing an empty plan (MJ3)
    const px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 0; i < px.length; i += 4 * 97) if (px[i] + px[i + 1] + px[i + 2] < 720) ink++;
    if (ink === 0) throw new Error("this page has no drawing");
    return c;
  }
  // The file the user chose is kept in memory (not in the input), so a PDF page change still has it. (M3)
  let lastFile = null;
  const TRY_AGAIN = " Please choose another file, or take a new photo.";
  const MAX_FILE_BYTES = 25 * 1024 * 1024;     // reject bigger inputs with a message (cap)
  // A picture bigger than this is asked about first (MJ2): default 'Shrink to fit (2000 px)'.
  const BIG_CHARS = 4e6;
  let pendingBig = null;
  let pendingReplace = null;
  // The question lists exactly what the chosen answer removes (A6 MJ-A6-1): the text comes from invalidate.js.
  function showReplaceQuestion(trigger) {
    const d = SUMV_INVALIDATE.describeTrigger(S, trigger);
    $("replace-what").textContent = SUMV_INVALIDATE.removalText(S, trigger);
    $("replace-keep-text").textContent = "Keep everything I drew" + (d.keeps.length ? " (" + d.keeps.join(", ") + ")" : "");
    $("replace-restart-text").textContent = "Start again: remove what is listed above";
    $("replace-choice").hidden = false;
    refresh();
  }
  async function intake(file) {
    if (file.size > MAX_FILE_BYTES) { $("intake-msg").textContent = "That file is over 25 MB. Please choose a smaller photo or PDF."; return; }
    pendingBig = null; $("big-choice").hidden = true;                 // a newer file replaces an old pending choice (m-B3-5)
    $("pdf-picker").hidden = file.type !== "application/pdf";        // the page picker is for PDFs only (also when we ask first)
    if (SUMV_INVALIDATE.describeTrigger(S, "new-picture").asks) {        // ask before anything the user drew is removed (A6)
      pendingReplace = file; showReplaceQuestion("new-picture");
      $("intake-msg").textContent = "Choose what to keep.";
      return;
    }
    lastFile = file;
    $("pdf-picker").hidden = file.type !== "application/pdf";     // the page picker is for PDFs only
    $("intake-msg").textContent = "Reading the plan...";
    try {
      const canvas = await toCanvas(file);
      if (file.type !== "application/pdf" && canvas.toDataURL("image/png").length > BIG_CHARS) {
        pendingBig = { canvas, name: file.name, bytes: file.size };
        $("big-choice").hidden = false;
        $("intake-msg").textContent = "This picture is large. Choose how to keep it.";
        return;
      }
      await setImage(canvas, file.name);
    } catch (err) { $("intake-msg").textContent = "Could not read this file: " + ((err && err.message) || "the file could not be read.") + TRY_AGAIN; }
  }
  async function resolveBig(choice) {
    $("big-choice").hidden = true;
    const p = pendingBig; pendingBig = null;
    if (!p) return;
    if (choice === "keep") { await setImage(p.canvas, p.name, undefined, undefined, { visitOnly: true }); return; }
    const small = shrinkCanvas(p.canvas);
    const before = (p.bytes / 1e6).toFixed(1);
    const href = small.toDataURL("image/jpeg", 0.85);
    await setImage(small, p.name, "image/jpeg", 0.85, { shrunkNote: "Shrunk to 2000 px (JPEG) before saving. Was " + before + " MB, now " + (href.length * 0.75 / 1e6).toFixed(1) + " MB." });
  }
  // Shrink to a safe size: longest side 2000 px, JPEG quality 0.85 (used when IndexedDB refuses the picture).
  function shrinkCanvas(c) {
    const k = Math.min(1, 2000 / Math.max(c.width, c.height));
    const o = document.createElement("canvas");
    o.width = Math.round(c.width * k); o.height = Math.round(c.height * k);
    const g = o.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height);
    return o;
  }
  // Draw the image into the map layer, find suggested walls, and save.
  async function setImage(canvas, name, mime, quality, opts) {
    opts = opts || {};
    const w = canvas.width, h = canvas.height;
    const k = Math.min(1, 800 / Math.max(w, h));
    const dw = Math.round(w * k), dh = Math.round(h * k);
    const small = document.createElement("canvas"); small.width = dw; small.height = dh;
    small.getContext("2d").drawImage(canvas, 0, 0, dw, dh);
    const det = SUMV_DETECT.detectWalls(small.getContext("2d").getImageData(0, 0, dw, dh).data, dw, dh);
    const f = fit(w, h), sx = (w / dw) * f.s;
    const pt = (x, y) => ({ x: f.ox + x * sx, y: f.oy + y * sx });
    mark();
    let shrunkFallback = false;
    let href = mime ? canvas.toDataURL(mime, quality) : canvas.toDataURL("image/png");
    S.imgVisitOnly = false;
    if (opts.visitOnly) S.imgVisitOnly = true;               // kept in memory for this visit, never stored
    else {
      try { await idbPut(href); }
      catch (e) {
        // IndexedDB refused: try the shrunk copy, then say so in this session (audit A1 M5)
        try { href = shrinkCanvas(canvas).toDataURL("image/jpeg", 0.85); await idbPut(href); shrunkFallback = true; }
        catch (e2) { S.imgVisitOnly = true; }
      }
    }
    outlinePts = null;
    if (!opts.straight) S.sample = !!opts.sample;
    // A new picture: what it clears is the table's job (invalidate.js). Size or shape change: warn (MJ-B3-2).
    const oldImg = S.img;
    let shapeNote = "";
    if (!opts.straight && oldImg && Math.abs(oldImg.w / oldImg.h - w / h) / (oldImg.w / oldImg.h) > 0.05) shapeNote = " The new picture has a different size or shape, so the walls may not line up. Check them in step 2.";
    const hadWalls = SUMV_INVALIDATE.ITEMS.walls.count(S) > 0;       // only walls the user drew or kept
    const goneBefore = SUMV_INVALIDATE.describeTrigger(S, "new-picture").removes;
    if (opts.keepWalls) SUMV_INVALIDATE.applyInvalidation(S, "picture-replace-keep");
    else SUMV_INVALIDATE.applyInvalidation(S, "picture-replace-restart");
    opts.hadWalls = hadWalls && !opts.keepWalls;
    opts.gone = opts.keepWalls ? [] : goneBefore;
    if (opts.straight) {
      // the list the user agreed to; the scale belongs to the old photo, so it goes too
      opts.gone = opts.straight.gone; opts.hadWalls = false;
      S.measured = false; S.perFt = null; S.scaleMode = false; S.scalePts = [];
      S.centreNote = ""; S.lastCentre = null;
    }
    S.img = { href, w, h, name, f, id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36) };   // id: undo can tell pictures apart
    if (!mime) S.imgVisitOnly = !!S.imgVisitOnly;
    // Walls read from the picture are snapped at pixel precision, so a closed room in the picture closes here (audit A2 M2).
    if (!opts.keepWalls) {
      S.walls = SUMV_ROOMS.suggestWalls(det, pt);
    }
    let note = shapeNote;
    if (opts.shrunkNote) note += " " + opts.shrunkNote;
    if (shrunkFallback) note += " The picture was shrunk to fit on this phone (the full size was refused).";
    if (opts.visitOnly) note = " Kept for this visit only. It will not be there after a refresh.";
    if (!opts.visitOnly && S.imgVisitOnly) note = " The picture could not be kept after a refresh (the browser refused storage), so it is for this visit only.";
    let text;
    if (opts.straight) text = "Photo made straight. Now check the walls." + (S.walls.length ? "" : " No walls found.");
    else if (opts.keepWalls === true) text = "Your drawn walls are kept; the new picture is added under them. Check them in step 2.";
    else if (!S.walls.length) text = "No walls found. Try a clearer image, or tap Next: walls and draw the walls yourself." + (opts.hadWalls ? " Your earlier walls were removed." : "");
    else if (!det.outline) text = "Walls suggested, but the outer wall was not found. In step 2, press 'Outer wall: tap its corners'.";
    else text = (opts.hadWalls ? "Your earlier walls were replaced by the walls read from the new picture. " : "") + "Walls suggested from the image. Go to step 2 to check them.";
    const removedNote = opts.gone && opts.gone.length ? " Removed: " + opts.gone.map(r => r.label).join(", ") + "." : "";
    sayAfterSave($("intake-msg"), text + removedNote + note);
    refresh();
    // a camera photo offers to be straightened once it is in place
    if (wantStraight) { wantStraight = false; openStraighten(); }
  }
  // Remove the picture (and, when asked, everything drawn). The picture record is deleted first and checked (MJ1).
  async function removeImage(keepWalls) {
    mark();
    let deleted = true;
    try { await idbDelete(); if (await idbGet() !== null) deleted = false; }
    catch (e) { deleted = false; }
    const gone = SUMV_INVALIDATE.describeTrigger(S, keepWalls ? "remove-keep" : "remove-all").removes;
    // the steps that were confirmed before: the picture change clears them, and the message says which (F2)
    const undone = [1, 2, 3, 4, 5].filter(n => S.done[n]);
    S.img = null; S.imgVisitOnly = false; S.sample = false;
    // 'Keep my walls' makes them the user's own: a later picture asks before they are replaced
    if (keepWalls) S.walls.forEach(w => { w.src = "traced"; });
    SUMV_INVALIDATE.applyInvalidation(S, keepWalls ? "picture-remove-keep" : "picture-remove-all");
    if (!deleted) { $("intake-msg").textContent = "Could not delete the picture from this phone. Please clear this site's data in the browser settings."; refresh(); return; }
    const removedNote = (gone.length ? " Removed: " + gone.map(r => r.text).join(", ") + "." : "") + (undone.length ? " Confirm again: steps " + undone.map(shownNo).join(", ") + "." : "");
    sayAfterSave($("intake-msg"), (keepWalls ? "Image removed. Your drawn walls are kept." : "Image and walls removed.") + removedNote);
    refresh();
  }
  // ---------- straighten a photo: tap its four corners, or skip ----------
  let wantStraight = false, straight = null;
  function drawStraight() {
    const cv = $("straight-canvas"), g = cv.getContext("2d"), k = straight.k;
    g.drawImage(straight.img, 0, 0, cv.width, cv.height);
    straight.pts.forEach((p, i) => {
      g.beginPath(); g.arc(p.x * k, p.y * k, 12, 0, 2 * Math.PI);
      g.fillStyle = "#3b4cca"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke();
      g.fillStyle = "#fff"; g.font = "bold 14px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(i + 1, p.x * k, p.y * k);
    });
    $("straight-ok").disabled = straight.pts.length !== 4;
    $("straight-msg").textContent = straight.pts.length < 4 ? "Tap corner " + (straight.pts.length + 1) + " of 4." : "Good. Now press Make straight.";
  }
  function openStraighten() {
    if (!S.img || !S.img.href) return;
    const img = new Image();
    img.onload = () => {
      const cv = $("straight-canvas");
      $("straight").hidden = false;
      const k = Math.min((Math.min(window.innerWidth, 480) - 16) / img.width, (window.innerHeight - 220) / img.height);
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      straight = { img, k: cv.width / img.width, pts: [] };
      drawStraight();
    };
    img.src = S.img.href;
  }
  function closeStraighten() { straight = null; $("straight").hidden = true; }
  function madeByUser() {
    const own = S.walls.filter(w => S.wallsOk || w.src !== "suggested").length;
    const gone = SUMV_INVALIDATE.describeTrigger(S, "new-picture").removes
      .filter(r => r.key !== "walls").map(r => ({ label: r.text }));
    if (own) gone.unshift({ label: own + " walls you kept or drew" });
    if (S.measured) gone.push({ label: "the scale" });
    return gone;
  }
  async function makeStraight() {
    if (!straight) return;
    const c = SUMV_STRAIGHTEN.orderCorners(straight.pts), img = straight.img;
    if (!SUMV_STRAIGHTEN.isBox(c)) { $("straight-msg").textContent = "Those corners do not make a box. Tap Again."; return; }
    // anything the user confirmed or made would be lost: ask first, and name it
    const gone = madeByUser();
    if (gone.length && !confirm("Make the photo straight? This will remove: " + gone.map(r => r.label).join(", ") + ". You can get it back with Undo.")) return;
    const src = document.createElement("canvas"); src.width = img.width; src.height = img.height;
    const sg = src.getContext("2d"); sg.drawImage(img, 0, 0);
    const size = SUMV_STRAIGHTEN.outputSize(c, 2000);
    const px = SUMV_STRAIGHTEN.warp(sg.getImageData(0, 0, src.width, src.height), c, size);
    if (!px) { $("straight-msg").textContent = "Those corners are in one line. Tap Again."; return; }
    const out = document.createElement("canvas"); out.width = size.w; out.height = size.h;
    out.getContext("2d").putImageData(new ImageData(px, size.w, size.h), 0, 0);
    closeStraighten();
    // setImage writes the message itself, with the removed list and any save or storage warning
    await setImage(out, S.img.name, "image/jpeg", 0.9, { visitOnly: S.imgVisitOnly, straight: { gone } });
  }
  $("straight-canvas").addEventListener("pointerdown", e => {
    if (!straight || straight.pts.length >= 4) return;
    const r = e.target.getBoundingClientRect();
    straight.pts.push({ x: (e.clientX - r.left) / r.width * straight.img.width, y: (e.clientY - r.top) / r.height * straight.img.height });
    drawStraight();
  });
  $("straight-skip").addEventListener("click", closeStraighten);
  $("straight-again").addEventListener("click", () => { straight.pts = []; drawStraight(); });
  $("straight-ok").addEventListener("click", makeStraight);

  // ---------- rooms (from walls): exact polygons from the wall graph (rooms.js, audit A1 M3) ----------
  function wallsForRooms() { return S.walls.filter(w => w.src !== "suggested" || S.wallsOk); }
  function roomKey(r) { return SUMV_ROOMS.roomKeyOf(r.poly); }     // per polygon: concentric loops get their own answers (audit A3 M3)
  let roomCache = { sig: "", rooms: [] };
  function rooms() {
    const sig = JSON.stringify(wallsForRooms());
    if (sig !== roomCache.sig) roomCache = { sig, rooms: SUMV_ROOMS.roomFaces(wallsForRooms()) };
    return roomCache.rooms;
  }
  // Rooms with their stored type and bathroom flag (raw plan coordinates).
  function roomList() { return rooms().map(r => ({ ...r, key: roomKey(r), data: S.rooms[roomKey(r)] || {} })); }

  // ---------- faces and pieces: the pure rules live in zonearea.js (unit tested) ----------
  // The MAP turns (S.rot.map); the chakras stay north up (audit A1 M1).
  function skipFace(f) { return SUMV_AREA.leftOut(f.name, S.leaveOut); }
  function faces() {
    const rs = S.roomsOk ? rooms().map(r => ({ poly: r.poly, area: r.area, cx: r.cx, cy: r.cy, name: S.holes[roomKey(r)] === "hole" ? "Hole" : ((S.rooms[roomKey(r)] || {}).type || "") })) : [];
    const ss = [];
    if (S.stairsOk) S.stairs.forEach(s => ss.push({ x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, name: s.kind || "Stairs" }));
    if (S.outdoorOk) S.outdoor.forEach(o => ss.push({ x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, name: o.type }));
    return SUMV_ZA.buildFaces(rs, ss, S.rot.map);
  }
  function pieces() { return SUMV_ZA.pieces(faces(), skipFace); }
  // Area per zone for the chakra (exact, weighted, map-rotated polygons clipped by fixed wedges).
  function zoneAreas(zones, c, rot) {
    const v = SUMV_ZA.zoneAreas(pieces(), zones, c, rot);
    return zones.map((z, i) => ({ name: z.name, area: v[i], poly: [] }));
  }
  // Centre = centre of gravity of the COUNTED faces (Vastu Draw gravity, see area.js). Fallback 200,200.
  function gravityCentre() {
    let g = SUMV_AREA.gravity(faces(), skipFace);
    // on the chakra screen the rooms are not confirmed yet: use the closed rooms of the walls
    if (!g && chakraScreen()) {
      const closed = rooms().map(r => ({ poly: r.poly, area: r.area, cx: r.cx, cy: r.cy, name: "" }));
      g = SUMV_AREA.gravity(SUMV_ZA.buildFaces(closed, [], S.rot.map), () => false);
    }
    return g ? { x: g.x, y: g.y } : { x: 200, y: 200 };
  }
  // The centre used for the chakra: a manual centre (dragged by the user) or the centre of gravity.
  function centreOf() { return S.manualCentre ? { x: S.manualCentre.x, y: S.manualCentre.y } : gravityCentre(); }
  // Units: plan units until the scale is set; feet when it is (Vastu Draw perFt = plan units per foot).
  // Without a scale there are no feet: distances are a share of the drawing width, and areas are not shown.
  const scaled = () => !!(S.measured && S.perFt);
  function unitsLabel(v) { return scaled() ? (v / S.perFt).toFixed(1) + " ft" : Math.round(v / 4) + "% of the drawing width"; }
  function sqLabel(a) { return scaled() ? Math.round(a / S.perFt / S.perFt) + " sq ft" : ""; }
  // Centre tolerance: Vastu Draw uses perFt * 0.05 (0.05 ft) when the scale is set; otherwise 0.25% of the plan diagonal.
  function centreTol() {
    const b = S.box || { x0: 0, y0: 0, x1: 400, y1: 400 };
    return SUMV_AREA.centreTolerance(S.measured && S.perFt ? S.perFt : null, Math.hypot(b.x1 - b.x0, b.y1 - b.y0));
  }

  // ---------- drawing: map ----------
  // Layers, bottom to top: #under (white sheet and photo), #chakra (16-zone, then 12-zone), #plan (walls).
  const chakraScreen = () => S.look && S.step === 3;
  const photoKey = () => (S.step <= 2 ? "tracePhoto" : "photo");
  function turnedGroup(id) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("id", id); g.setAttribute("transform", `rotate(${S.rot.map} 200 200)`);
    return g;
  }
  // A turned plan can reach past the square: widen all three layers together so nothing is cut off.
  function fitView() {
    let ext = 200;
    S.walls.forEach(w => [w.a, w.b].forEach(p => {
      const q = SUMV_NORTH.turnPoint(p, S.rot.map);
      ext = Math.max(ext, Math.abs(q.x - 200) + 10, Math.abs(q.y - 200) + 10);
    }));
    // where the chakra is drawn, the whole ring stays in view also when the centre is not in the middle
    if (chakraScreen() || (S.step === 5 && S.img)) {
      const c = centreOf();
      ext = Math.max(ext, Math.abs(c.x - 200) + 196, Math.abs(c.y - 200) + 196);
    }
    const box = `${200 - ext} ${200 - ext} ${2 * ext} ${2 * ext}`;
    ["under", "chakra", "plan"].forEach(id => $(id).setAttribute("viewBox", box));
  }
  function drawUnder() {
    const svg = $("under"); svg.innerHTML = "";
    const g = turnedGroup("under-g");
    // a white sheet, so walls can be seen and edited with or without a picture (MJ-B3-1)
    const sheet = document.createElementNS(NS, "rect");
    Object.entries({ x: -200, y: -200, width: 800, height: 800, fill: "#ffffff" }).forEach(([k, v]) => sheet.setAttribute(k, v));
    svg.appendChild(sheet); svg.appendChild(g);
    if (S.img && S.img.href) {
      const im = document.createElementNS(NS, "image");
      im.setAttribute("href", S.img.href); im.setAttribute("x", S.img.f.ox); im.setAttribute("y", S.img.f.oy);
      im.setAttribute("width", S.img.w * S.img.f.s); im.setAttribute("height", S.img.h * S.img.f.s);
      im.setAttribute("preserveAspectRatio", "none"); im.setAttribute("data-testid", "map-image");
      // hidden unless 'Show photo' is ticked; faint under the chakras
      if (S.step !== 1 && !S.show[photoKey()]) im.setAttribute("display", "none");
      im.setAttribute("opacity", S.step <= 2 ? "1" : "0.5");
      g.appendChild(im);
      if (S.step >= 3 && S.show.photo) {
        const tint = document.createElementNS(NS, "rect");
        Object.entries({ x: S.img.f.ox, y: S.img.f.oy, width: S.img.w * S.img.f.s, height: S.img.h * S.img.f.s,
          fill: "#8a6d1d", "fill-opacity": 0.16, stroke: "#8a6d1d", "stroke-width": 2, "stroke-dasharray": "8 5", "data-testid": "photo-tint" })
          .forEach(([k, v]) => tint.setAttribute(k, v));
        g.appendChild(tint);
      }
    }
  }
  function drawMap() {
    const svg = $("plan"); svg.innerHTML = "";
    $("plan-empty").hidden = !!S.img || S.walls.length > 0;
    fitView(); drawUnder();
    const g = turnedGroup("plan-g");
    svg.appendChild(g);
    // rooms: numbered cells (step 3 and later)
    if ((S.step >= 3 || S.done[2]) && !chakraScreen()) {
      const rl = roomList();
      rl.forEach((r, i) => {
        const t = document.createElementNS(NS, "text");
        t.setAttribute("x", r.cx); t.setAttribute("y", r.cy + 4); t.setAttribute("text-anchor", "middle");
        t.setAttribute("font-size", "20"); t.setAttribute("font-weight", "600");
        t.setAttribute("stroke", "#fff"); t.setAttribute("stroke-width", "4"); t.setAttribute("paint-order", "stroke"); t.setAttribute("fill", r.data.type ? "#1d2330" : "#7a2f9a");
        t.setAttribute("data-room", r.key); t.setAttribute("data-testid", "room-label");
        t.setAttribute("transform", `rotate(${-S.rot.map} ${r.cx} ${r.cy})`);   // words stay upright
        t.textContent = String(i + 1);
        const words = [r.data.type, r.data.bath ? "WC" : ""].filter(Boolean).join(" ");
        if (words) {
          const sub = document.createElementNS(NS, "tspan");
          sub.setAttribute("x", r.cx); sub.setAttribute("dy", 15); sub.setAttribute("font-size", "13");
          sub.textContent = words; t.appendChild(sub);
        }
        if (S.sel === r.key) t.setAttribute("font-weight", "700");
        g.appendChild(t);
      });
    }
    // Open wall ends (audit A2 M2): red markers, so the user sees where a room does not close.
    // A leak (a missing piece of wall) is drawn as the red dashed segment itself; a wall end as a red dot (audit A3 M2).
    const drawnDots = new Set();
    if ((S.step === 3 || S.step === 2) && !chakraScreen()) (S.step === 2 ? SUMV_ROOMS.gaps(S.walls) : gapsNow()).forEach(gp => {
      if (gp.kind === "leak") {
        const l = document.createElementNS(NS, "line");
        Object.entries({ x1: gp.a.x, y1: gp.a.y, x2: gp.b.x, y2: gp.b.y, stroke: "#c2332d", "stroke-width": 2.5, "stroke-dasharray": "5 4" }).forEach(([k, v]) => l.setAttribute(k, v));
        l.setAttribute("data-testid", "open-leak"); g.appendChild(l);
      }
      [gp.a, gp.b].forEach(q => {
        // one dot per point: a wall end is also the end of a leak (audit A3 M2)
        if (drawnDots.has(q.x.toFixed(3) + "," + q.y.toFixed(3))) return;
        drawnDots.add(q.x.toFixed(3) + "," + q.y.toFixed(3));
        const m = document.createElementNS(NS, "circle");
        m.setAttribute("cx", q.x); m.setAttribute("cy", q.y); m.setAttribute("r", 6); m.setAttribute("fill", "#c2332d");
        m.setAttribute("data-testid", "open-end"); g.appendChild(m);
      });
    });
    drawOutline(g);
    const seenKinds = {};                       // a lift is called a lift, and each kind is numbered by itself
    S.stairs.forEach(s => {
      const kind = s.kind === "Lift" ? "lift" : "stair";
      seenKinds[kind] = (seenKinds[kind] || 0) + 1;
      rectOutline(g, s, "#b5651d", kind + " " + seenKinds[kind]);
    });
    S.outdoor.forEach((o, i) => rectOutline(g, o, "#2e8b57", o.type + (o.covered ? " covered" : "")));
    // walls: traced solid, suggested dashed
    S.walls.forEach(w => {
      const l = document.createElementNS(NS, "line");
      // dashed = a suggestion the user has not kept yet
      const dashed = w.src === "suggested" && !S.wallsOk;
      Object.entries({ x1: w.a.x, y1: w.a.y, x2: w.b.x, y2: w.b.y, stroke: dashed ? "#e8590c" : "#7a0c0c", "stroke-width": dashed ? 2.5 : 3.5, "stroke-linecap": "round" })
        .forEach(([k, v]) => l.setAttribute(k, v));
      if (dashed) l.setAttribute("stroke-dasharray", "6 4");
      g.appendChild(l);
    });
    // wall ends for step 2 'Move end'
    if (S.step === 2 && currentTool() === "move") {
      S.walls.forEach(w => [w.a, w.b].forEach(p => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", 4); c.setAttribute("fill", "#d00");
        g.appendChild(c);
      }));
    }
  }
  function rectOutline(g, r, col, label) {
    const p = document.createElementNS(NS, "rect");
    p.setAttribute("x", r.x0); p.setAttribute("y", r.y0); p.setAttribute("width", r.x1 - r.x0); p.setAttribute("height", r.y1 - r.y0);
    p.setAttribute("fill", col + "22"); p.setAttribute("stroke", col); p.setAttribute("stroke-width", 1.5);
    g.appendChild(p);
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", r.x0 + 3); t.setAttribute("y", r.y0 + 10); t.setAttribute("font-size", "14"); t.setAttribute("font-weight", "600"); t.setAttribute("fill", col);
    t.textContent = label; g.appendChild(t);
  }
  function currentTool() { const r = document.querySelector('input[name="tool"]:checked'); return r ? r.value : "trace"; }

  // ---------- magnifier: what is under the finger, bigger ----------
  function showLoupe(p) {
    const box = $("loupe"), s = SUMV_NORTH.turnPoint(p, S.rot.map);
    box.setAttribute("viewBox", `${s.x - 35} ${s.y - 35} 70 70`);
    box.innerHTML = '<use href="#under-g"/><use href="#plan-g"/>' +
      `<circle cx="${s.x}" cy="${s.y}" r="4" fill="none" stroke="#3b4cca" stroke-width="1"/>`;
    box.classList.toggle("left", s.x > 200);        // stay on the side away from the finger
    box.removeAttribute("hidden");
  }
  const hideLoupe = () => $("loupe").setAttribute("hidden", "");
  // Which wall (or wall end) a finger in 'Move' is on. Ends that touch move together, so corners stay joined.
  function grab(p) {
    const end = nearestEnd(p, 22);
    let points = [], wall = -1;
    if (end) {
      const at = S.walls[end.i][end.k];
      S.walls.forEach((w, i) => ["a", "b"].forEach(k => { if (Math.hypot(w[k].x - at.x, w[k].y - at.y) < 0.5) points.push({ i, k }); }));
      wall = end.i;
    } else {
      let bd = 14;
      S.walls.forEach((w, i) => { const d = distToSeg(p, w); if (d < bd) { bd = d; wall = i; } });
      if (wall >= 0) points = [{ i: wall, k: "a" }, { i: wall, k: "b" }];
    }
    if (wall < 0) return null;
    return { wall, points: points.map(q => Object.assign({ o: Object.assign({}, S.walls[q.i][q.k]) }, q)) };
  }
  function dragTo(drag, start, p) {
    drag.points.forEach(q => { S.walls[q.i][q.k] = { x: q.o.x + p.x - start.x, y: q.o.y + p.y - start.y }; });
  }
  // Let go: a tap keeps a dashed wall; a drag snaps the moved ends and keeps the walls it touched.
  // Returns true when a wall changed.
  function dropWalls(drag, start, p, moved) {
    const ids = new Set(drag.points.map(q => q.i));
    if (moved < 6) {
      drag.points.forEach(q => { S.walls[q.i][q.k] = q.o; });
      history.pop();
      const w = S.walls[drag.wall];
      if (w.src !== "suggested" || S.wallsOk) return false;
      mark(); w.src = "traced"; return true;
    }
    dragTo(drag, start, p);
    drag.points.forEach(q => {
      const s = SUMV_SNAP.snap(S.walls[q.i][q.k], S.walls, ids);
      if (s.kind) S.walls[q.i][q.k] = { x: s.x, y: s.y };
    });
    // a drag that would squash a wall to nothing is put back
    if (Array.from(ids).some(i => SUMV_SNAP.tooShort(S.walls[i]))) {
      drag.points.forEach(q => { S.walls[q.i][q.k] = q.o; });
      history.pop();
      return false;
    }
    ids.forEach(i => { S.walls[i].src = "traced"; });
    return true;
  }

  // ---------- outer wall by tapping its corners (when the picture did not give a good outline) ----------
  let outlinePts = null;                       // null = not tapping corners
  const OUTLINE_NEAR = 20;                     // drawing units (of 360): how far a found wall or a finger may be off
  function showOutline() {
    $("outline-btn").hidden = !!outlinePts; $("outline-box").hidden = !outlinePts;
    if (!outlinePts) return;
    $("outline-ok").disabled = outlinePts.length < 3;
    $("outline-msg").textContent = outlinePts.length ? outlinePts.length + " corners. Go on round the outer wall, then close the outline." : "Tap the corners of the outer wall, one after the other, going round.";
  }
  function endOutline() { outlinePts = null; refresh(); }
  function tapOutline(p) {
    const s = SUMV_SNAP.snap(p, S.walls);
    outlinePts.push({ x: s.x, y: s.y });
    showOutline(); drawMap();
  }
  function closeOutline() {
    if (!outlinePts || outlinePts.length < 3) return;
    mark();
    // the found outer wall goes first (also when the finger was a little off), then inner walls reach the new one
    const kept = SUMV_ROOMS.replaceAlong(S.walls, outlinePts, OUTLINE_NEAR);
    S.walls = SUMV_ROOMS.reachRing(SUMV_ROOMS.addOutline(kept, outlinePts, 8, "traced"), outlinePts, OUTLINE_NEAR);
    SUMV_INVALIDATE.applyInvalidation(S, "wall-edit");
    outlinePts = null; showOutline(); save(); refresh();
  }
  // The corners tapped so far, joined by a line.
  function drawOutline(g) {
    if (!outlinePts) return;
    const line = document.createElementNS(NS, "polyline");
    Object.entries({ points: outlinePts.map(q => q.x + "," + q.y).join(" "), fill: "none", stroke: "#3b4cca", "stroke-width": 2.5, "data-testid": "outline-line" })
      .forEach(([k, v]) => line.setAttribute(k, v));
    g.appendChild(line);
    outlinePts.forEach(q => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", q.x); c.setAttribute("cy", q.y); c.setAttribute("r", 5); c.setAttribute("fill", "#3b4cca"); g.appendChild(c);
    });
  }

  // ---------- pointer handling on the map ----------
  // Feet are read by area.js parseFeet (audit A2: feet-inches, fractions, or a refusal).
  function parseFeet(t) { return SUMV_AREA.parseFeet(t); }
  function setScaleFromPoints() {
    const v = parseFeet($("scale-len").value);
    if (!(v >= 0.5 && v <= 2000)) { $("scale-msg").textContent = "Type a length from 0.5 to 2000 feet."; return; }
    const [a, b] = S.scalePts, dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (!(dist > 0)) { $("scale-msg").textContent = "Tap two different corners first."; return; }
    mark();
    S.perFt = dist / v; S.measured = true; S.scaleMode = false; S.scalePts = [];
    sayAfterSave($("scale-msg"), "Scale set. Sizes are set from your real length.");
    refresh();
  }
  function mapPointer() {
    const svg = $("plan");
    let down = null, drag = null, move = null;
    svg.addEventListener("pointerdown", e => {
      svg.setPointerCapture(e.pointerId);
      const p = toPlan(svg, e);
      if (chakraScreen()) return;
      e.preventDefault();                 // no text selection or native drag while drawing
      down = { p, t: Date.now() };
      if (S.step === 2 && !outlinePts && currentTool() === "move") {
        drag = grab(p);
        if (drag) mark();
      }
      if (S.step === 2 && !S.scaleMode && currentTool() !== "erase") showLoupe(p);
      // a press inside the SELECTED stair or area moves it; a press anywhere else draws a new one, as before
      const sel = (S.step === 4 || (S.step === 3 && S.sub === "3c")) ? selectedStruct() : null;
      if (sel && inRect(p, sel.item)) { mark(); move = { item: sel.item, kind: sel.kind, orig: Object.assign({}, sel.item) }; }
    });
    svg.addEventListener("pointermove", e => {
      if (!down) return;
      const p = toPlan(svg, e);
      if (drag) { dragTo(drag, down.p, p); drawMap(); }
      else if (move) { shiftRect(move, p.x - down.p.x, p.y - down.p.y); drawMap(); }
      else if (S.step === 2 && !outlinePts && currentTool() === "trace") { const w = SUMV_SNAP.newWall(down.p, p, S.walls); previewLine(w.a, w.b); }
      else if (S.step === 3 || S.step === 4 || (S.step === 3 && S.sub === "3c")) previewRect(down.p, p);
      if (!$("loupe").hasAttribute("hidden")) showLoupe(p);
    });
    svg.addEventListener("pointerup", e => {
      hideLoupe();
      if (!down) return;
      const p = toPlan(svg, e), moved = Math.hypot(p.x - down.p.x, p.y - down.p.y);
      const start = down.p; down = null;
      if (drag) {
        const d = drag; drag = null;
        if (dropWalls(d, start, p, moved)) SUMV_INVALIDATE.applyInvalidation(S, "wall-edit");
        save(); refresh(); return;
      }
      if (move) {
        const m = move; move = null;
        // a tap, not a drag: put it back exactly, drop the undo entry and treat it as a selection tap
        if (moved < 6) { Object.assign(m.item, m.orig); history.pop(); tapStruct(p); return; }
        shiftRect(m, p.x - start.x, p.y - start.y);
        finishMove(m.kind); return;
      }
      if (S.step === 2 && outlinePts) { if (moved < 10) tapOutline(p); return; }
      if (S.step === 2 && currentTool() === "trace" && moved > 10) {
        mark();
        const made = SUMV_SNAP.newWall(start, p, S.walls);
        if (SUMV_SNAP.tooShort(made)) { history.pop(); refresh(); return; }
        S.walls.push(Object.assign(made, { src: "traced" }));
        SUMV_INVALIDATE.applyInvalidation(S, "wall-edit"); save(); refresh(); return;
      }
      if (S.step === 2 && currentTool() === "erase" && moved < 10) {
        let best = -1, bd = 12;
        S.walls.forEach((w, i) => { const d = distToSeg(p, w); if (d < bd) { bd = d; best = i; } });
        if (best >= 0) { mark(); S.walls.splice(best, 1); SUMV_INVALIDATE.applyInvalidation(S, "wall-edit"); save(); refresh(); }
        return;
      }
      if (S.scaleMode && moved < 10) {
        S.scalePts = S.scalePts.concat([{ x: p.x, y: p.y }]).slice(-2);
        if (S.scalePts.length === 2) $("scale-msg").textContent = "Now type the real length of this wall in feet, then press Set scale.";
        else $("scale-msg").textContent = "Tap the second corner of the same wall.";
        save(); refresh(); return;
      }
      if (S.step === 3 && S.sub !== "3c" && moved < 6) { tapRoom(p); return; }
      if (((S.step === 3 && S.sub === "3c") || S.step === 4) && moved < 6) { tapStruct(p); return; }
      if ((S.step === 3 && S.sub === "3c") && moved > 6) { addRect("stairs", start, p); return; }
      if (S.step === 4 && moved > 6) { addRect("outdoor", start, p); return; }
    });
    svg.addEventListener("pointercancel", () => {
      hideLoupe();
      if (drag) { drag.points.forEach(q => { S.walls[q.i][q.k] = q.o; }); history.pop(); }
      if (move) { Object.assign(move.item, move.orig); history.pop(); move = null; }
      down = null; drag = null; drawMap();
    });
  }
  const inRect = (p, r) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
  // Place the item at its starting position plus the finger's travel; its size does not change.
  function shiftRect(m, dx, dy) {
    Object.assign(m.item, { x0: m.orig.x0 + dx, y0: m.orig.y0 + dy, x1: m.orig.x1 + dx, y1: m.orig.y1 + dy });
  }
  // A moved item is a changed item: its tick comes off and the step is confirmed again.
  function finishMove(kind) {
    const isStair = kind === "stairs";
    const wasOk = isStair ? S.stairsOk : S.outdoorOk;
    if (isStair) S.stairsOk = false; else S.outdoorOk = false;
    $("struct-msg").textContent = "Moved the selected " + (isStair ? "stair." : "area.") + (wasOk ? " Confirm step " + (isStair ? "4" : "5") + " again." : "");
    save(); refresh();
  }
  function previewLine(a, b) {
    drawMap();
    const l = document.createElementNS(NS, "line");
    Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#b00000", "stroke-width": 2.2, "stroke-dasharray": "2 2" })
      .forEach(([k, v]) => l.setAttribute(k, v));
    $("plan").querySelector("g").appendChild(l);
  }
  function previewRect(a, b) {
    drawMap();
    rectOutline($("plan").querySelector("g"), { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) }, "#888", "");
  }
  // The controls of a stair or an area (kind, direction, spiral, type, covered). They read from the selected
  // area when there is one, and set the next area when there is none (B7 MJ-B7-1).
  function structControls() {
    return {
      kind: (($$('input[name="sk"]').find(x => x.checked)) || {}).value || "Stairs",
      dir: (($$('input[name="sd"]').find(x => x.checked)) || {}).value || "up",
      spiral: $("spiral").checked,
      type: (($$('input[name="ot"]').find(x => x.checked)) || {}).value || "Verandah",
      covered: $("covered").checked
    };
  }
  function selectedStruct() {
    const sel = S.selArea;
    if (!sel) return null;
    const list = sel.kind === "stairs" ? S.stairs : S.outdoor;
    return list[sel.i] ? { list, item: list[sel.i], kind: sel.kind, i: sel.i } : null;
  }
  // Show the selected area's values in the controls, and say what the controls will do (the label line).
  // Stair controls (kind, direction, spiral) belong to stairs; area controls (type, covered) to areas. A selected
  // stair only sets the stair controls, and a selected area only the area controls (B8 MJ-B8-1).
  function syncStructControls() {
    const sel = selectedStruct();
    const line = $("struct-target");
    if (sel && sel.kind === "stairs") {
      const it = sel.item;
      $$('input[name="sk"]').forEach(i => { i.checked = i.value === (it.kind || "Stairs"); });
      $$('input[name="sd"]').forEach(i => { i.checked = i.value === (it.dir || "up"); });
      $("spiral").checked = !!it.spiral;
      line.textContent = "The stair controls change the selected stair. Tap empty space to draw the next one with these settings. Drag inside it to move it.";
    } else if (sel) {
      const it = sel.item;
      $$('input[name="ot"]').forEach(i => { i.checked = i.value === (it.type || "Verandah"); });
      $("covered").checked = !!it.covered;
      line.textContent = "The area controls change the selected area. Tap empty space to draw the next one with these settings. Drag inside it to move it.";
    } else {
      line.textContent = "No area selected: these controls set the next stair or area you draw. Tap a drawn stair or area to change it.";
    }
  }
  // A control changed: apply it to the selected area, and say so (B7 MJ-B7-1).
  function controlChanged(group) {
    const sel = selectedStruct();
    const c = structControls();
    const isStair = group === "stairs";
    const nextStair = c.kind + (c.dir ? ", going " + c.dir : "") + (c.spiral ? ", spiral" : "");
    const nextArea = c.type + (c.covered ? ", covered" : "");
    // No selection, or a selection of the other kind: the control sets the NEXT item drawn and the selection is
    // cleared. The radio stays as the user chose it (syncStructControls does not touch the other kind).
    if (!sel || sel.kind !== (isStair ? "stairs" : "outdoor")) {
      if (sel) {
        setSel(null);
        $("struct-msg").textContent = isStair ? "Selection cleared: the next stair will be " + nextStair + "." : "Selection cleared: the next area will be " + nextArea + ".";
      } else {
        $("struct-msg").textContent = isStair ? "The next stair will be " + nextStair + "." : "The next area will be " + nextArea + ".";
      }
      save(); refresh(); return;
    }
    // The selected item is of this kind. Only a real change is saved and reported (never "Changed" for no change).
    const same = isStair
      ? (sel.item.kind || "Stairs") === c.kind && (sel.item.dir || "up") === c.dir && !!sel.item.spiral === c.spiral
      : (sel.item.type || "Verandah") === c.type && !!sel.item.covered === c.covered;
    if (same) { refresh(); return; }
    mark();                                        // record before the change, so Undo can bring it back
    const wasOk = isStair ? S.stairsOk : S.outdoorOk;
    if (isStair) { sel.item.kind = c.kind; sel.item.dir = c.dir; sel.item.spiral = c.spiral; S.stairsOk = false; }
    else { sel.item.type = c.type; sel.item.covered = c.covered; S.outdoorOk = false; }
    // a change that resets a confirmed step says so (m-B8-2)
    const again = wasOk ? " Confirm step " + (isStair ? "4" : "5") + " again." : "";
    $("struct-msg").textContent = isStair
      ? "Changed the selected stair: " + c.kind + ", going " + c.dir + (c.spiral ? ", spiral." : ".") + again
      : "Changed the selected area to " + c.type + (c.covered ? ", covered." : ".") + again;
    save(); refresh();
  }
  function addRect(kind, a, b) {
    mark();
    const wasOk = kind === "stairs" ? S.stairsOk : S.outdoorOk;
    const r = { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
    const c = structControls();
    if (kind === "stairs") {
      r.kind = c.kind; r.dir = c.dir; r.spiral = c.spiral;   // Stairs or Lift
      S.stairs.push(r); S.stairsOk = false;
      setSel({ kind: "stairs", i: S.stairs.length - 1 });
    } else {
      r.type = c.type; r.covered = c.covered;
      S.outdoor.push(r); S.outdoorOk = false;
      setSel({ kind: "outdoor", i: S.outdoor.length - 1 });
    }
    $("struct-msg").textContent = "Drawn: the new " + (kind === "stairs" ? "stair" : "area") + " is selected; the controls now change it." + (wasOk ? " Confirm step " + (kind === "stairs" ? "4" : "5") + " again." : "");
    save(); refresh();
  }
  // A tap on a drawn stair or area selects it; a tap on empty space clears the selection (step 3c and step 4).
  function tapStruct(p) {
    const hit = (list, kind) => { for (let i = list.length - 1; i >= 0; i--) { const r = list[i]; if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) return { kind, i }; } return null; };
    const was = S.selArea;
    setSel(hit(S.stairs, "stairs") || hit(S.outdoor, "outdoor") || null);
    if (!S.selArea && was) $("struct-msg").textContent = "";   // a deselected item leaves no stale message (m-B8-1)
    save(); refresh();
  }
  function tapRoom(p) {
    const rl = roomList();
    // a tap picks the SMALLEST room under the finger: a loop inside a room is tapped, not its parent (audit A3)
    const hit = rl.filter(r => SUMV_ROOMS.roomAt([r], p) === r.id).sort((a, b) => a.area - b.area)[0];
    if (!hit) { S.sel = null; }
    else S.sel = hit.key;
    save(); refresh();
  }

  // ---------- sub-step panels ----------
  function selectedRoom() { return S.sel ? roomList().find(r => r.key === S.sel) : null; }
  // Wall ends that do not close (raw plan coordinates), from the walls that count.
  function NEST_RADIOS() { return Array.from(document.querySelectorAll('input[name="nest"]')); }
  function gapsNow() { return SUMV_ROOMS.gaps(wallsForRooms()); }
  // 'All rooms confirmed' is disabled while there are no rooms, or while walls are open and the user has not said they are intended (audit A2 M2).
  function roomGate() {
    const n = rooms().length, gaps = gapsNow().length;
    const small = n > 0 && SUMV_ROOMS.coverage(wallsForRooms(), rooms()) < SUMV_ROOMS.MIN_COVER;
    // a small closed part is a warning the user can accept: a detached toilet or a compound wall is a real plan
    const blocked = n === 0 || (small && !S.smallOk) || (gaps > 0 && !S.openIntended);
    // no closed room is the real reason and takes priority; the intended tick only applies once a room exists (MJ-B6-1)
    let msg = "";
    if (n === 0) msg = "No closed room yet. Draw the walls so that they close.";
    else if (small && !S.smallOk) msg = "Only a small part of your walls is inside a closed room. Check the outer wall of the house. Results count only the closed rooms.";
    else if (gaps > 0) msg = "These walls do not close a room: close the gap or tick 'These open walls are intended'.";
    return { n, gaps, small, blocked, msg, intendedOffered: n > 0 && gaps > 0 };
  }
  // What the walls on screen make, dashed ones included, so a problem is seen before the walls are ticked.
  function wallsFound() {
    if (!S.walls.length) return "";
    // Unchecked picture walls: no room count yet (rooms.js canCountRooms).
    if (!SUMV_ROOMS.canCountRooms(S.walls, S.wallsOk)) return "Correct the dashed walls, then tick 'Walls match my plan'. Rooms are counted after that.";
    const found = SUMV_ROOMS.roomFaces(S.walls), ends = SUMV_ROOMS.openEnds(S.walls).length;
    if (!found.length) return "No closed room yet. Join the walls with Add or Move.";
    let text = "Rooms closed: " + found.length + ". Is that right?";
    if (SUMV_ROOMS.coverage(S.walls, found) < SUMV_ROOMS.MIN_COVER) text += " Only a small part of the walls is inside a room.";
    if (ends) text += " Red dots show " + ends + " wall ends that do not join.";
    return text;
  }
  // A room drawn inside another room (a closed loop): the user says whether it is a separate room or a hole (audit A2 M3).
  function isNested(r) { return rooms().some(o => o !== r && o.area > r.area && SUMV_ROOMS.isNestedIn(r.poly, o.poly)); }
  function renderRoomPanels() {
    const g = roomGate();
    const selR = S.sel ? roomList().find(r => r.key === S.sel) : null;
    const nestedSel = !!selR && isNested(selR);
    $("nested-choice").hidden = !nestedSel;
    if (nestedSel) NEST_RADIOS().forEach(i => { i.checked = (S.holes[selR.key] || "separate") === i.value; });
    $("open-msg").hidden = !g.msg; $("open-msg").textContent = g.msg;
    $("open-intended-row").hidden = !g.intendedOffered;
    $("open-ok").checked = S.openIntended;
    $("small-row").hidden = !g.small;
    $("small-ok").checked = S.smallOk;
    $("rooms-ok").disabled = g.blocked;
    if (g.blocked && S.roomsOk) { S.roomsOk = false; }
    const sel = selectedRoom();
    $("room-sel").textContent = sel ? `Room ${sel.id} selected${scaled() ? " (" + sqLabel(sel.area) + ")" : ""}.` : "No room selected. Tap a room on the plan.";
    $("bath-sel").textContent = sel ? `Room ${sel.id} selected.` : "No room selected. Tap a room on the plan.";
    const box = $("room-type-radios");
    if (!box.children.length) {
      ROOM_TYPES.forEach(t => {
        const l = document.createElement("label"); l.className = "radio";
        const i = document.createElement("input"); i.type = "radio"; i.name = "rt"; i.value = t;
        i.addEventListener("change", () => setRoomField("type", t));
        const s = document.createElement("span"); s.textContent = t;
        l.appendChild(i); l.appendChild(s); box.appendChild(l);
      });
    }
    $$('input[name="rt"]').forEach(i => { i.checked = !!sel && (S.rooms[sel.key] || {}).type === i.value; i.disabled = !sel; });
    const d = sel ? (S.rooms[sel.key] || {}) : {};
    $("bath-on").checked = !!d.bath; $("bath-on").disabled = !sel;
    $("bath-mode").hidden = !d.bath;
    $$('input[name="bm"]').forEach(i => { i.checked = (d.bathMode || "attached") === i.value; i.disabled = !sel; });
  }
  function setRoomField(field, value) {
    const sel = selectedRoom(); if (!sel) return;
    mark();
    S.rooms[sel.key] = Object.assign({}, S.rooms[sel.key] || {}, { [field]: value });
    const what = field === "type" ? "type " + value : field === "bath" ? "bathroom " + (value ? "on" : "off") : "bathroom " + value;
    $("room-msg").textContent = "Changed the selected room: " + what + ".";
    save(); refresh();
  }

  // ---------- steps: gates, header, buttons ----------
  const TITLES = { 1: "Step 1: Upload the drawing", 2: "Step 2: Confirm the walls", 3: "Step 4: Confirm the rooms", 4: "Step 5: Add balcony", 5: "Step 6: See the result" };
  const NORTH_TITLE = "Step 3: Set North";
  // The ticks of the rooms step that are still missing.
  function ticksLeft() {
    return [[S.roomsOk, "'All rooms confirmed'"], [S.bathsOk, "'Bathrooms confirmed'"], [S.stairsOk, "'Stairs confirmed'"]].filter(x => !x[0]).map(x => x[1]);
  }
  // The reason the Next button is off, in words (m-B3-13, m-B4-6). Empty when Next is on.
  function confirmWhy() {
    if (preview) return preview.problems.length ? "Next is off: tap 'Retake' or 'Use it anyway' first." : "Next is off: tap 'Use this' or 'Choose another' first.";
    if (S.step === 1 && ["replace-choice", "big-choice", "remove-choice"].some(id => !$(id).hidden)) return canConfirm() ? "" : "Next is off: answer the question above first.";
    if (chakraScreen() || canConfirm()) return "";
    if (S.step === 1) return "Next is off: add your drawing first. Choose Option 1, 2 or 3.";
    if (S.step === 2) return S.walls.length === 0 ? "Next is off: Draw the walls first." : "Next is off: tick 'Walls match my plan'.";
    if (S.step === 3) return "Next is off. Still to tick: " + ticksLeft().join(", ") + ".";
    if (S.step === 5) {
      if (!S.img) return "Results need a plan picture. Add one in step 1.";
      return [1, 2, 3, 4].every(n => S.done[n]) ? "Finish is off: tick 'Centre is right'." : "No walls drawn. Results are not meaningful yet.";
    }
    return "";
  }
  // One plain sentence for 'What to do now'.
  function nowText() {
    if (preview) {
      if (!preview.problems.length) return "Look at your drawing below, then tap 'Use this'.";
      return "Tap 'Retake' for a clearer photo, or 'Use it anyway'.";
    }
    if (chakraScreen()) return "Choose where North is, then tap 'Next: rooms'.";
    if (S.step === 1) {
      if (!$("replace-choice").hidden) return "Choose what to keep, then tap 'Continue'.";
      if (!$("big-choice").hidden) return "Choose how to keep this large picture, then tap 'Continue'.";
      if (!$("remove-choice").hidden) return "Choose what to remove, then tap 'Remove' or 'Cancel'.";
      return S.img || S.walls.length ? "Your drawing is in. Tap 'Next: walls'." : "Tap one of the buttons below to add your house drawing.";
    }
    if (S.step === 2) {
      if (outlinePts) return "Tap each corner of the outer wall, then 'Close the outline'.";
      if (S.scaleMode) return "Tap two corners of one wall, type its length, then tap 'Set scale'.";
      if (!S.walls.length) return "Draw each wall: slide your finger from one end to the other.";
      return S.wallsOk ? "The walls are confirmed. Tap 'Next: set North'." : "Fix any wrong dashed lines, then tick 'Walls match my plan'.";
    }
    if (S.step === 3) {
      if (!ticksLeft().length) return "All is ticked. Tap 'Next: balcony'.";
      if (S.sub === "3a" && roomsBlocked()) {
        if (roomGate().small && !S.smallOk) return "Check the outer wall (Back), or tick 'Yes, continue anyway'.";
        return "A wall has a gap (red dot). Close it (Back), or tick 'These open walls are intended'.";
      }
      if (S.sub === "3a" && !$("nested-choice").hidden && !S.roomsOk) return "Inner loop: tap 'Separate room' or 'Hole', then tick 'All rooms confirmed'.";
      if (S.sub === "3a") return S.roomsOk ? "Now open the 'Bathrooms' tab below." : "Tap a numbered room, pick its type, then tick 'All rooms confirmed'.";
      if (S.sub === "3b") return S.bathsOk ? "Now open the 'Stairs' tab below." : "Tap each bathroom and mark it, then tick 'Bathrooms confirmed'.";
      return S.stairsOk ? "Now open the tab that is not yet ticked." : "Drag over any stairs or lift, then tick 'Stairs confirmed'.";
    }
    if (S.step === 4) return S.outdoor.length ? "Check the drawn areas, then tap 'Next: result'." : "Drag over each balcony or verandah. If there is none, tap 'Skip'.";
    return S.done[5] ? "All done. Save, print or share your result below." : S.centreOk ? "Tap 'Finish'. You can also save, print or share below." : "Tick 'Centre is right', then tap 'Finish'.";
  }
  function canConfirm() {
    if (S.step === 1) return !!S.img || S.walls.length > 0;
    // results need a picture (B6 MJ-B6-2, B7 m-B7-1) and steps 1 to 4 confirmed, or "Done" would do nothing
    if (S.step === 5) return !!S.img && S.centreOk && [1, 2, 3, 4].every(n => S.done[n]);
    if (S.step === 2) return S.walls.length > 0 && $("walls-ok").checked;
    if (S.step === 3) return S.roomsOk && S.bathsOk && S.stairsOk;
    if (S.step === 4) return true;               // Skip is allowed
    return true;
  }
  function confirmStep() {
    if (chakraScreen()) { S.look = false; save(); refresh(); return; }   // chakra screen to rooms
    if (!canConfirm()) return;
    if (S.step === 2) { S.wallsOk = true; S.look = true; }
    if (S.step === 4) S.outdoorOk = true;
    S.done[S.step] = true;
    if (S.step < 5) S.step += 1;
    save(); refresh();
    if (S.step === 5 && S.done[5] && S.img) { $("results-ok").textContent = "Results confirmed."; $("now-text").textContent = nowText(); }
  }
  function gotoStep(n) {
    if (n === S.step && !S.look) return;
    S.step = n; S.look = false; save(); refresh();
  }
  function showChakraScreen() { S.step = 3; S.look = true; save(); refresh(); }
  function goBack() {
    if (preview) { closePreview(); refresh(); return; }
    if (chakraScreen()) { S.look = false; S.step = 2; }
    else if (S.step > 1) { S.step -= 1; }
    save(); refresh();
  }
  // ---------- North: the drawing turns, the chakras stay ----------
  function turnTo(deg) {
    if (SUMV_NORTH.norm(deg) === S.rot.map) return;
    mark(); SUMV_NORTH.setMap(S, deg); save(); refresh();
  }

  // ---------- chakras and bar charts (step 5) ----------
  function analysis() {
    const z16 = SUMV_ZONES.ZONES_16, z12 = SUMV_ZONES.ZONES_12;
    const c = centreOf();
    const raw16 = zoneAreas(z16, c, S.rot.c16), raw12 = zoneAreas(z12, c, S.rot.c12);
    return { c, reg16: raw16, reg12: raw12, s16: SUMV_CORE.summary(raw16.map(r => r.area)), s12: SUMV_CORE.summary(raw12.map(r => r.area)) };
  }
  function drawChakras(A) {
    const svg = $("chakra"); svg.innerHTML = "";
    if (!S.show.c16 && !S.show.c12) return;
    const g = document.createElementNS(NS, "g"); g.setAttribute("id", "chakra-g"); svg.appendChild(g);
    // 16-zone first (bottom), then 12-zone. The stored turns are 0 except in some older saved plans.
    // Names of one ring only, so they never sit on top of each other. Setting North needs just the 8 main ones.
    const main = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const named = list => list.map(z => z.name).filter(n => !chakraScreen() || main.indexOf(n) >= 0);
    const names16 = named(SUMV_ZONES.ZONES_16), names12 = S.show.c16 ? [] : named(SUMV_ZONES.ZONES_12);
    if (S.show.c16) { drawWedges(g, A.c, SUMV_ZONES.ZONES_16, S.rot.c16, "#4b3bb0", names16, true); drawElementRing(svg, g, A.c, S.rot.c16); }
    if (S.show.c12) drawWedges(g, A.c, SUMV_ZONES.ZONES_12, S.rot.c12, "#a04d00", names12, false);
    if (S.step === 5 && S.show.padas && S.show.c16 && $("plan-pane").clientWidth >= 300) drawPadaRing(g, A.c, S.rot.c16);
    const names = document.createElementNS(NS, "g"); names.setAttribute("data-testid", "zone-names"); names.setAttribute("pointer-events", "none");
    g.querySelectorAll("text[data-zone]").forEach(t => names.appendChild(t));
    $("plan").appendChild(names);
    drawCentre(A.c);
  }
  // Centre marker on the top layer: small dot, large hit area, drag it to move the centre.
  function drawCentre(c) {
    const top = $("plan");
    const hit = document.createElementNS(NS, "circle");
    hit.setAttribute("cx", c.x); hit.setAttribute("cy", c.y); hit.setAttribute("r", 22); hit.setAttribute("fill", "transparent");
    hit.setAttribute("data-testid", "centre-marker");
    hit.addEventListener("pointerdown", e => {
      e.stopPropagation();                               // not a wall or a room tap
      const move = ev => {
        const q = toScreen(top, ev);
        S.manualCentre = q; S.centreOk = false;
        const g = gravityCentre();
        S.centreNote = `Centre moved by hand${scaled() ? " (" + unitsLabel(Math.hypot(q.x - g.x, q.y - g.y)) + ")" : ""}. Tick 'Centre is right' to confirm.`;
        refresh();
      };
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); save(); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    });
    top.appendChild(hit);
    const m = document.createElementNS(NS, "circle");
    m.setAttribute("cx", c.x); m.setAttribute("cy", c.y); m.setAttribute("r", 6); m.setAttribute("fill", "#000");
    m.setAttribute("stroke", "#fff"); m.setAttribute("stroke-width", "2"); m.setAttribute("pointer-events", "none");
    top.appendChild(m);
  }
  // Soft coloured slices (a watermark) with the zone names.
  function drawWedges(g, c, zones, rot, col, names, fill) {
    const big = chakraScreen(), R = 170;
    zones.forEach((z, i) => {
      const half = z.width / 2;
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M" + SUMV_GEO.wedge(c, z.centre + rot - half, z.centre + rot + half, 180).map(q => `${q.x},${q.y}`).join(" L") + " Z");
      p.setAttribute("stroke", col); p.setAttribute("stroke-opacity", "0.6"); p.setAttribute("stroke-width", "1");
      p.setAttribute("fill", fill ? col : "none"); p.setAttribute("fill-opacity", i % 2 ? "0.06" : "0.13");
      g.appendChild(p);
      if (names.indexOf(z.name) < 0) return;
      const a = (z.centre + rot) * Math.PI / 180;
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", c.x + R * Math.sin(a)); t.setAttribute("y", c.y - R * Math.cos(a) + 6);
      t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", big ? "24" : "18"); t.setAttribute("font-weight", "700"); t.setAttribute("fill", col);
      t.setAttribute("stroke", "#fff"); t.setAttribute("stroke-width", "3"); t.setAttribute("paint-order", "stroke");
      t.setAttribute("data-zone", "");
      t.textContent = z.name; g.appendChild(t);
    });
  }
  const RING_IN = 186, RING_OUT = 194;
  function arcPoint(c, r, deg) { const a = deg * Math.PI / 180; return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) }; }
  function bandPath(c, r1, r2, a0, a1) {
    const p1 = arcPoint(c, r2, a0), p2 = arcPoint(c, r2, a1), p3 = arcPoint(c, r1, a1), p4 = arcPoint(c, r1, a0);
    return `M${p1.x},${p1.y} A${r2},${r2} 0 0 1 ${p2.x},${p2.y} L${p3.x},${p3.y} A${r1},${r1} 0 0 0 ${p4.x},${p4.y} Z`;
  }
  function drawElementRing(svg, g, c, rot) {
    const d = document.createElementNS(NS, "defs");
    d.innerHTML = `<pattern id="hatch-water" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="${SUMV_ZONES.ELEMENT_COLOURS.water.hex}"/><line x1="0" y1="0" x2="0" y2="5" stroke="#fff" stroke-width="1.6"/></pattern>`;
    svg.appendChild(d);
    const grp = document.createElementNS(NS, "g"); grp.setAttribute("data-testid", "element-ring");
    SUMV_ZONES.ZONES_16.forEach(z => {
      if (!z.element) return;
      const half = z.width / 2, col = SUMV_ZONES.ELEMENT_COLOURS[z.element];
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", bandPath(c, RING_IN, RING_OUT, z.centre + rot - half, z.centre + rot + half));
      p.setAttribute("fill", col.hatched ? "url(#hatch-water)" : col.hex);
      p.setAttribute("stroke", "#fff"); p.setAttribute("stroke-width", "0.6");
      p.setAttribute("data-ring", "element"); p.setAttribute("data-element", z.element);
      const t = document.createElementNS(NS, "title"); t.textContent = `${z.name}: ${col.name} = ${z.element}`;
      p.appendChild(t); grp.appendChild(p);
    });
    g.appendChild(grp);
  }
  function drawPadaRing(g, c, rot) {
    const grp = document.createElementNS(NS, "g"); grp.setAttribute("data-testid", "pada-ring");
    [["N", -45], ["E", 45], ["S", 135], ["W", 225]].forEach(([lab, start]) => {
      for (let k = 0; k < 8; k++) {
        const a0 = start + k * 11.25 + rot, a1 = a0 + 11.25, mid = a0 + 5.6;
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", bandPath(c, 132, 156, a0, a1)); p.setAttribute("fill", "none");
        p.setAttribute("stroke", "#8a93a3"); p.setAttribute("stroke-width", "0.5"); grp.appendChild(p);
        const q = arcPoint(c, 144, mid), t = document.createElementNS(NS, "text");
        t.setAttribute("x", q.x); t.setAttribute("y", q.y + 5); t.setAttribute("text-anchor", "middle");
        t.setAttribute("font-size", "14"); t.setAttribute("font-weight", "700"); t.setAttribute("fill", "#14213d");
        t.setAttribute("stroke", "#fff"); t.setAttribute("stroke-width", "3"); t.setAttribute("paint-order", "stroke"); t.textContent = lab + (k + 1);
        grp.appendChild(t);
      }
    });
    g.appendChild(grp);
  }
  function drawCharts(A) {
    const box = $("charts"); box.innerHTML = "";
    if (S.show.c16) box.appendChild(chart("16-zone", A.reg16, A.s16));
    if (S.show.c12) box.appendChild(chart("12-zone (Sumeet Vastu)", A.reg12, A.s12));
    const el = $("common"); el.innerHTML = ""; el.hidden = !S.show.common;
    if (!S.show.common) return;
    if (S.show.c16 && S.show.c12) commonList(A, el);
    else el.textContent = "Tick 16-zone and 12-zone to see the common area.";
  }
  function chart(title, regions, s) {
    const wrap = document.createElement("div"); wrap.className = "bar-chart";
    const h = document.createElement("p");
    // sq ft once the scale is set (audit A2); before that, each value is a share of the whole house
    const show = v => scaled() ? sqLabel(v) : (s.total > 0 ? v / s.total * 100 : 0).toFixed(1) + "%";
    h.textContent = `${title}. Average ${show(s.avg)}. Upper ${show(s.upper)}. Lower ${show(s.lower)}.`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 320 156");
    const bw = 272 / regions.length, H = 90, base = 108, max = Math.max(s.max, 1);
    const add = (tag, attrs, words) => {
      const el = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      if (words !== undefined) el.textContent = words;
      svg.appendChild(el);
    };
    add("text", { x: 4, y: 9, "font-size": 9, fill: "#1d2330" }, scaled() ? "Area (sq ft)" : "Share of house (%)");
    add("line", { x1: 40, y1: base - H, x2: 40, y2: base, stroke: "#1d2330" });
    add("line", { x1: 40, y1: base, x2: 314, y2: base, stroke: "#1d2330" });
    [0, max / 2, max].forEach(v => {
      const yy = base - (v / max) * H;
      add("line", { x1: 37, y1: yy, x2: 40, y2: yy, stroke: "#1d2330" });
      add("text", { x: 35, y: yy + 3, "font-size": 9, "text-anchor": "end", fill: "#1d2330" }, show(v).replace(" sq ft", ""));
    });
    regions.forEach((r, i) => {
      const x = 42 + i * bw + bw / 2;
      add("text", { x, y: base + 5, "font-size": 9, "text-anchor": "end", fill: "#1d2330", transform: `rotate(-90 ${x} ${base + 5})`, "dominant-baseline": "middle" }, r.name);
    });
    const shs = SUMV_CORE.shares(regions.map(r => r.area), s.total);
    regions.forEach((r, i) => {
      const cl = SUMV_CORE.classify(r.area, s), bh = (r.area / max) * H;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", 42 + i * bw); rect.setAttribute("y", base - bh); rect.setAttribute("width", bw - 2); rect.setAttribute("height", bh);
      rect.setAttribute("fill", cl.colour === "green" ? "#1f8a4c" : cl.colour === "red" ? "#c2332d" : "#8a93a3");
      svg.appendChild(rect);
    });
    [s.upper, s.lower].forEach(v => {
      const yy = base - (v / max) * H, l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 40); l.setAttribute("x2", 314); l.setAttribute("y1", yy); l.setAttribute("y2", yy);
      l.setAttribute("stroke", "#1d2330"); l.setAttribute("stroke-dasharray", "4 3"); svg.appendChild(l);
    });
    wrap.appendChild(h); wrap.appendChild(svg);
    const ul = document.createElement("ul"); ul.className = "zone-list";
    regions.forEach((r, i) => {
      const cl = SUMV_CORE.classify(r.area, s);
      const sym = cl.colour === "green" ? "▲ green" : cl.colour === "red" ? "▼ red" : "● grey";
      const li = document.createElement("li");
      const zc = SUMV_ZONES.ZONES_16.find(z => z.name === r.name) || {};
      if (zc.elementColour) { const chip = document.createElement("span"); chip.className = "chip-el"; chip.style.background = SUMV_ZONES.ELEMENT_COLOURS[zc.element].hex; chip.title = `${zc.elementColour} = ${zc.element}`; li.appendChild(chip); }
      li.appendChild(document.createTextNode(` ${r.name}: ${shs[i].toFixed(1)}% ${sym}${cl.borderline ? " (borderline)" : ""}`));
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
    return wrap;
  }
  // Common area (requirement 15): for each included polygon, clip by each 16-zone wedge and each
  // 12-zone wedge; sum the pieces by category (green-both, red-both, conflict).
  function commonArgs(A) {
    const st16 = A.reg16.map(r => SUMV_CORE.classify(r.area, A.s16).colour);
    const st12 = A.reg12.map(r => SUMV_CORE.classify(r.area, A.s12).colour);
    return [pieces(), st16, st12, SUMV_ZONES.ZONES_16, SUMV_ZONES.ZONES_12, A.c, S.rot.c16, S.rot.c12, SUMV_CORE.commonCategory];
  }
  function commonTotals(A) { return SUMV_ZA.commonTotals(...commonArgs(A)); }
  // The three common categories: the name of each on/off switch and its colour on the plan (requirement 15).
  const COMMON_LOOK = { "green-both": { show: "green", fill: "#1f8a4c" }, "red-both": { show: "red", fill: "#c2332d" }, conflict: { show: "conflict", fill: "#e0a100" } };
  // Shade the common area on the plan while 'Common' is ticked and both chakras are on.
  function drawCommon(A) {
    if (!(S.show.common && S.show.c16 && S.show.c12)) return;
    const grp = document.createElementNS(NS, "g");
    grp.setAttribute("data-testid", "common-shapes"); grp.setAttribute("pointer-events", "none");
    const list = SUMV_ZA.commonRegions(...commonArgs(A)).filter(r => S.show[COMMON_LOOK[r.key].show] !== false);
    // counted pieces first; then the left-out parts are whitened over them (their weight is negative)
    list.sort((a, b) => b.w - a.w).forEach(r => {
      const p = document.createElementNS(NS, "polygon");
      p.setAttribute("points", r.poly.map(q => `${q.x},${q.y}`).join(" "));
      p.setAttribute("fill", r.w > 0 ? COMMON_LOOK[r.key].fill : "#ffffff");
      p.setAttribute("fill-opacity", r.w > 0 ? "0.45" : "0.85");
      p.setAttribute("data-common", r.key);
      grp.appendChild(p);
    });
    $("chakra").insertBefore(grp, $("chakra").firstChild);
  }
  function commonList(A, el) {
    const cat = commonTotals(A), total = A.s16.total || 1;
    const rows = [["green-both", "Green in both", "green"], ["red-both", "Red in both", "red"], ["conflict", "Conflict (green in one, red in the other)", "conflict"]];
    rows.forEach(([k, label, key]) => {
      const lab = document.createElement("label");
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = S.show[key] !== false;
      cb.addEventListener("change", () => { S.show[key] = cb.checked; save(); refresh(); });
      lab.appendChild(cb);
      const pct = (cat[k] / total * 100).toFixed(1) + "%";
      lab.appendChild(document.createTextNode(` ${label}: ${scaled() ? sqLabel(cat[k]) + " (" + pct + ")" : pct + " of the house"}`));
      el.appendChild(lab);
    });
  }

  // ---------- the result in plain words, and keeping it ----------
  function mainChart(A) { return S.show.c16 || !S.show.c12 ? { zones: A.reg16, s: A.s16 } : { zones: A.reg12, s: A.s12 }; }
  function verdict(A) {
    const m = mainChart(A), of = colour => m.zones.filter(r => SUMV_CORE.classify(r.area, m.s).colour === colour).map(r => r.name);
    const big = of("green"), small = of("red");
    return [`Bigger than usual (green): ${big.length ? big.join(", ") : "none"}.`, `Smaller than usual (red): ${small.length ? small.join(", ") : "none"}.`,
      "The other directions are about average."];
  }
  function reportInfo() {
    const A = analysis();
    const rows = (zones, s) => {
      const sh = SUMV_CORE.shares(zones.map(r => r.area), s.total);
      return zones.map((r, i) => { const c = SUMV_CORE.classify(r.area, s).colour; return [r.name, sh[i].toFixed(1) + "%", c === "green" ? "Big" : c === "red" ? "Small" : "Average"]; });
    };
    const charts = [];
    if (S.show.c16 || !S.show.c12) charts.push({ title: "16 zones", rows: rows(A.reg16, A.s16) });
    if (S.show.c12) charts.push({ title: "12 zones", rows: rows(A.reg12, A.s12) });
    const lines = [new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + ". North is at the top."].concat(verdict(A));
    if (!S.centreOk) lines.push("The centre has not been confirmed yet.");
    return {
      layers: [$("under"), $("chakra"), $("plan")], lines, charts,
      extra: ["Big: clearly more floor area than the other directions. Small: clearly less.", "Each figure is that direction's share of the counted floor area.",
        "Outer ring: blue is water, green is air, red is fire, yellow is earth."]
    };
  }
  // The files are made once per screen state and kept, so Share can start straight from the tap.
  let made = null, madeKey = "";
  async function resultFiles() {
    const key = [$("under").innerHTML.length, $("chakra").innerHTML, $("plan").innerHTML, S.show.c16, S.show.c12, S.centreOk].join("|");
    if (made && key === madeKey) return made;
    made = await SUMV_REPORT.files(reportInfo()); madeKey = key;
    return made;
  }
  function download(file) {
    const a = document.createElement("a"), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function keepResult(how) {
    const say = t => { $("keep-msg").textContent = t; };
    say("Getting your result ready...");
    try {
      const f = await resultFiles();
      if (how === "png") { download(f.png); say("Picture saved. Look in your Downloads."); }
      else if (how === "pdf") { download(f.pdf); say("PDF saved. Look in your Downloads."); }
      else if (how === "print") {
        const area = $("print-area"); area.innerHTML = "";
        for (const p of f.pages) { const im = new Image(); im.src = p.toDataURL("image/png"); await im.decode(); area.appendChild(im); }
        say("Choose your printer on the next screen.");
        window.print();
      } else {
        const data = [f.pdf, f.png].map(x => ({ files: [x] })).find(d => navigator.canShare && navigator.canShare(d));
        if (!data) { say("This browser cannot share. Tap 'Save picture', then send it from your phone."); return; }
        await navigator.share(data);
        say("");
      }
    } catch (e) {
      if (e && e.name === "AbortError") say("");                          // the user closed the share sheet
      else if (e && e.name === "NotAllowedError") say("Your result is ready. Tap 'Share' again.");
      else say("That did not work. Try 'Save picture', or take a screenshot.");
    }
  }

  // ---------- what counts in the zone area (Vastu Draw checkboxes, see area.js) ----------
  // One checkbox per countable type that exists in the plan. Rooms and bathrooms always count.
  function presentTypes() {
    const names = [];
    S.stairs.forEach(s => names.push(s.kind || "Stairs"));
    S.outdoor.forEach(o => names.push(o.type));
    return SUMV_AREA.COUNTABLE.filter(n => names.indexOf(n) >= 0);
  }
  function renderCountList() {
    const box = $("count-list");
    const types = presentTypes();
    box.innerHTML = "";
    const head = document.createElement("p"); head.className = "msg";
    head.textContent = types.length ? "Tick what counts in the zone area. Rooms and bathrooms always count." : "Nothing to count yet: draw a balcony, verandah, stairs and so on first.";
    box.appendChild(head);
    types.forEach(t => {
      const l = document.createElement("label"); l.className = "check";
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !SUMV_AREA.leftOut(t, S.leaveOut);
      cb.addEventListener("change", () => { mark(); S.leaveOut[t] = !cb.checked; save(); refresh(); });
      l.appendChild(cb); l.appendChild(document.createTextNode(` With ${t.toLowerCase()} in the zone area`));
      box.appendChild(l);
    });
  }
  // Live line: counted area now, and the types left out.
  function countedLine() {
    const fs = faces();
    const counted = SUMV_ZA.countedArea(pieces());
    const left = [...new Set(fs.filter(f => skipFace(f) && !f.room).map(f => f.name))];
    const size = scaled() ? sqLabel(counted) : "set the scale to see sq ft";
    return `Counted area: ${size}; not counted: ${left.length ? left.join(", ") : "none"}.`;
  }
  // The centre must be confirmed again whenever the walls or the counted set change (Vastu Draw D.confirmed).
  function centreSignature() {
    return JSON.stringify({ walls: S.walls, rooms: S.rooms, stairs: S.stairs, outdoor: S.outdoor, leaveOut: S.leaveOut, roomsOk: S.roomsOk, stairsOk: S.stairsOk, outdoorOk: S.outdoorOk, rot: S.rot.map, holes: S.holes });
  }
  // Compare with the last centre: a note when it really moved (Vastu Draw centreMoved, tolerance 0.05 units).
  function updateCentreState() {
    if (!S.img) return null;
    const c = centreOf(), sig = centreSignature();
    if (sig !== S.centreSig) {
      const was = S.lastCentre;
      if (was && SUMV_AREA.centreMoved(was, c, centreTol())) {
        S.centreNote = "Your drawing changed, so the black dot moved. Check it again.";
      }
      S.centreOk = false; S.centreSig = sig; S.lastCentre = c;
    }
    return c;
  }

  // ---------- render ----------
  // Redraw everything and save. Sliders use refreshView() and a debounced save (audit A2 M5).
  function refresh() {
    refreshView(); save();
    // a new screen starts at the top of its panel
    const screen = [S.step, S.sub, chakraScreen(), S.scaleMode, !!outlinePts, !!preview, $("app").classList.contains("asking")].join("/");
    if (screen !== shownScreen) { shownScreen = screen; $("sheet-body").scrollTop = 0; }
    fitPane();
  }
  function refreshView() {
    // the "done" marks must agree with the ticks before the dots and results are drawn (SUM-01)
    renderRoomPanels();                        // may take off 'All rooms confirmed' when the walls no longer allow it
    SUMV_INVALIDATE.reconcileDone(S);
    SUMV_INVALIDATE.stepBack(S);
    if (S.step !== 3) S.look = false;          // the chakra screen sits between the walls and the rooms
    const look = chakraScreen();
    // scale taps belong to step 2 only: leaving the step ends scale mode, so a room tap is never swallowed (MJ-B3-3)
    if (S.step !== 2 && S.scaleMode) { S.scaleMode = false; S.scalePts = []; }
    if (S.step !== 2 && outlinePts) { outlinePts = null; }
    showOutline();
    // the selection belongs to the step and sub-step it was made in: leaving them clears it (B8 MJ-B8-1)
    if (S.selArea && S.selCtx !== selCtxNow()) { S.selArea = null; $("struct-msg").textContent = ""; }
    $("set-scale").hidden = S.scaleMode;
    $("scale-cancel").hidden = !S.scaleMode;
    // dots: done = green, current = blue, locked = grey (reachable by tapping a done or current dot)
    $$(".dot").forEach(b => {
      const n = +b.dataset.step;
      b.className = "dot " + (n === S.step && !look ? "current" : S.done[n] ? "done" : "locked");
      b.disabled = !(n <= S.step || S.done[n - 1]);
      if (n === S.step && !look) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    // North counts as done once the walls are confirmed and the user has moved on to the rooms
    const northDone = !look && S.done[2] && (S.step >= 3 || S.done[3]);
    $("look-dot").disabled = !S.done[2];
    $("look-dot").className = "dot-look " + (look ? "current on" : northDone ? "done" : "locked");
    $("step-name").textContent = look ? NORTH_TITLE : TITLES[S.step];
    $$(".step").forEach(p => { p.hidden = p.dataset.for !== (look ? "look" : String(S.step)); });
    $("app").classList.toggle("look", look);
    $("app").classList.toggle("start", S.step === 1 && !S.img && !S.walls.length);
    $("chakra-tools").hidden = !(look || S.step === 5);
    $("straighten-btn").hidden = !S.img;
    // North: the list shows the named side, or 'Other' after small turns
    const north = SUMV_NORTH.northFromMap(S.rot.map);
    $("north").value = SUMV_NORTH.DIRS.some(d => d[1] === north) ? String(north) : "other";
    $("turn-v").textContent = S.rot.map + "°";
    $("legacy-rot").hidden = !(S.rot.c16 || S.rot.c12);
    $("photo-row").hidden = !S.img || S.step === 1;
    const hasPlan = !!S.img || S.walls.length > 0;
    $("app").classList.toggle("hasplan", S.step === 1 && hasPlan);
    $("start-text").textContent = hasPlan ? "Your plan is added. To change it, choose again:" : "";
    $("start-text").hidden = !hasPlan;
    // leaving step 1 drops a file that was chosen but not used
    if (preview && S.step !== 1) closePreview();
    $("app").classList.toggle("previewing", !!preview);
    // a question on step 1 takes the whole screen, so it cannot be missed
    $("app").classList.toggle("asking", !preview && S.step === 1 && ["replace-choice", "big-choice", "remove-choice"].some(id => !$(id).hidden));
    $("app").classList.toggle("results", S.step === 5);
    $("app").classList.toggle("outlining", !!outlinePts);
    $("app").classList.toggle("scaling", !!S.scaleMode);
    $("app").classList.toggle("blocked-rooms", S.step === 3 && roomsBlocked());
    $("sample-btn").hidden = hasPlan;
    $("sample-note").hidden = !(S.sample && hasPlan);
    $("sample-tag").hidden = !(S.sample && hasPlan);
    $("app").classList.toggle("on-step1", S.step === 1);
    $("start-over").hidden = !hasPlan && !preview && !history.length;
    $("show-photo").checked = !!S.show[photoKey()];
    $("app").classList.toggle("sheet-big", S.step === 5 && S.show.common);
    // step 1 controls
    $("work-save").hidden = !hasPlan;
    $("thumb").hidden = !S.img; $("thumb-x").hidden = !S.img; $("remove-img").hidden = !S.img;
    if (S.img && S.img.href) $("thumb").src = S.img.href;
    if (S.img) { $("caption").textContent = S.img.name + " (" + S.img.w + " x " + S.img.h + " px)"; }
    else $("caption").textContent = S.imgNote || "";
    $("walls-ok").checked = S.wallsOk;
    $("walls-found").textContent = S.step === 2 ? wallsFound() : "";
    $("skip-why").hidden = !S.outdoor.length;
    $("skip4").disabled = S.outdoor.length > 0;                       // Skip would delete the drawn areas: disabled until they are removed (m-B3-4)
    $("rooms-ok").checked = S.roomsOk; $("baths-ok").checked = S.bathsOk; $("stairs-ok").checked = S.stairsOk;
    $("covered").checked = $("covered").checked;
    $$(".sub").forEach(b => b.setAttribute("aria-selected", String(b.dataset.sub === S.sub)));
    $$(".sub-panel").forEach(p => { p.hidden = p.dataset.subPanel !== S.sub; });
    // footer
    $("back").disabled = S.step === 1 && !preview;
    $("confirm").disabled = !!preview || (!look && !canConfirm());
    $("confirm-why").textContent = confirmWhy();
    const NEXT = { 1: "Next: walls", 2: "Next: set North", 3: "Next: balcony", 4: "Next: result", 5: "Finish" };
    $("confirm").textContent = look ? "Next: rooms" : NEXT[S.step];
    $("undo2").disabled = !history.length;
    // where Undo is offered, say how long it lasts; after a reload it is gone and the user is told (F3)
    $("undo-note").textContent = undone ? "Undone." + (history.length ? " Tap Undo again to go back further." : "")
      : history.length ? "Undo works until you reload this page."
      : reloadedUndo ? "Undo was cleared by the reload: changes made before it cannot be undone." : "";
    // step 5 controls
    $("chk16").checked = S.show.c16; $("chk12").checked = S.show.c12; $("chkCommon").checked = S.show.common; $("chkPadas").checked = S.show.padas;
    if (S.selArea && !selectedStruct()) S.selArea = null;
    $("struct-box").hidden = !(S.step === 4 || (S.step === 3 && S.sub === "3c"));
    // the hint about what the controls change sits under the instruction, not above it
    const how = document.querySelector(S.step === 4 ? '.step[data-for="4"] > p' : '[data-sub-panel="3c"] > p');
    how.after($("struct-target"));
    $("struct-target").hidden = $("struct-box").hidden;
    syncStructControls();
    $("pdf-restore").hidden = !(S.img && /\.pdf/i.test(S.img.name || "") && !lastFile);
    $("scale-status").textContent = S.measured ? "Sizes are set from your real length." : "approximate: set the scale to see sq ft";
    $("scale-box").hidden = !S.scaleMode;
    // zone-area choices and centre (step 4 and 5)
    renderCountList(); $("counted-line").textContent = S.img ? countedLine() : "";
    if (!look) updateCentreState();
    if (S.centreOk) S.centreNote = "";                 // nothing left to check once it is confirmed
    else if (S.step === 5) S.done[5] = false;          // not finished while the centre is not confirmed
    $("centre-ok").checked = S.centreOk;
    $("centre-line").textContent = S.img ? `Centre of gravity ${S.centreOk ? "(confirmed)" : "(not confirmed)"}. ${S.centreNote || ""}` : "";
    // map and charts
    drawMap();
    const A = ((S.step === 5 && S.img) || (look && (S.img || S.walls.length))) ? analysis() : null;
    // without a picture the results cannot be drawn: say so, and disable the chips that would show them (MJ-B6-2)
    const noPic = !S.img && S.step === 5;
    const noWalls = !noPic && S.step === 5 && S.walls.length === 0;
    const part = !noPic && !noWalls && S.step === 5 && roomGate().small;
    $("results-why").hidden = !(noPic || noWalls || part);
    $("results-why").textContent = noPic ? "Results need a plan picture. Add one in step 1." : (noWalls ? "No walls drawn. Results are not meaningful yet." : (part ? "Only a small part of your walls is inside a closed room. Check the outer wall of the house. Results count only the closed rooms." : ""));
    if (S.step !== 5 || !S.done[5]) $("results-ok").textContent = "";

    ["chk16", "chk12", "chkCommon", "chkPadas"].forEach(id => { $(id).disabled = noPic; });
    $("chakra").innerHTML = ""; $("charts").innerHTML = ""; $("common").hidden = true;
    if (A) drawChakras(A);
    if (A && S.step === 5) { drawCommon(A); drawCharts(A); }
    const shown = !!A && S.step === 5 && S.walls.length > 0;
    $("verdict").hidden = !shown; $("keep").hidden = !shown;
    $("verdict").textContent = shown ? verdict(A).join(" ") : "";
    $("padas-note").hidden = !S.show.padas;
    if (!shown) { $("keep-msg").textContent = ""; $("print-area").innerHTML = ""; }
    $("now-text").textContent = nowText();
  }

  // ---------- 'More below': shown while part of the panel is out of sight ----------
  let shownScreen = "";
  // The controls named in 'What to do now' on this screen.
  function actionNow() {
    if (preview) return ["#choose-again", "#use-this"];
    if (chakraScreen()) return ["#north", ".turns"];
    if (S.step === 1) return !$("replace-choice").hidden ? ["#replace-choice"] : !$("big-choice").hidden ? ["#big-choice"] : !$("remove-choice").hidden ? ["#remove-choice"] : [];
    if (S.step === 2) return outlinePts ? ["#outline-box"] : S.scaleMode ? ["#scale-box"] : [".step[data-for='2'] .chips", "#walls-ok"];
    if (S.step === 3) {
      if (!ticksLeft().length) return [];
      if (S.sub === "3a") return roomsBlocked() ? ["#open-block"] : ["#room-types", "#rooms-ok", "#nested-choice"];
      return S.sub === "3b" ? ["#bath-on", "#bath-mode", "#baths-ok"] : ["#stairs-ok"];
    }
    if (S.step === 4) return S.outdoor.length ? [] : ["#skip4"];
    return S.centreOk ? [".keepbtns"] : ["#centre-ok"];
  }
  const roomsBlocked = () => { const g = roomGate(); return g.n > 0 && g.blocked; };
  // The plan is made shorter when needed, so those controls are seen without scrolling.
  function fitPane() {
    const pane = $("plan-pane"), body = $("sheet-body");
    pane.style.height = pane.style.minHeight = "";
    keepBarRoom();
    moreCue();
    if (!pane.offsetHeight) return;
    const top = body.getBoundingClientRect().top - body.scrollTop;
    let need = 0;
    actionNow().forEach(sel => {
      const el = document.querySelector(sel);
      if (!el || !el.getClientRects().length) return;
      // a tick box is measured with its whole row
      need = Math.max(need, (el.closest("label") || el).getBoundingClientRect().bottom - top + 4);
    });
    // more than once: the row with 'More below' can appear once the plan is shorter
    for (let i = 0; i < 3; i++) {
      const short = Math.ceil(need - body.clientHeight);
      if (short <= 0) break;
      pane.style.minHeight = "0";
      pane.style.height = Math.max(Math.min(110, pane.offsetHeight), pane.offsetHeight - short) + "px";
      moreCue();
    }
  }
  // 0.6.2: Back, Undo and Next must stay on the screen. On a very short screen, or with large phone text, the header,
  // drawing and panel can need more than the screen has: the drawing gives up height first, then the header scrolls.
  const SHEET_ROOM = 120;                      // the same as #sheet's min-height in styles.css
  function keepBarRoom() {
    const app = $("app"), pane = $("plan-pane");
    app.classList.remove("tight");
    const over = () => Math.ceil($("top").offsetHeight + pane.offsetHeight + SHEET_ROOM + $("actions").offsetHeight - (app.clientHeight - parseFloat(getComputedStyle(app).paddingTop)));
    if (pane.offsetHeight && over() > 0) {
      const height = Math.max(80, pane.offsetHeight - over());
      pane.style.minHeight = "0";
      pane.style.height = height + "px";
    }
    if (over() > 0) app.classList.add("tight");
  }
  function moreCue() {
    const b = $("sheet-body"), bar = $("panelbar");
    // the row is kept while the panel overflows, so scrolling never moves what is under the finger
    const overflows = b.scrollHeight - (b.clientHeight + bar.offsetHeight) >= 12;
    bar.hidden = !overflows;
    $("more").classList.toggle("off", !overflows || b.scrollHeight - b.scrollTop - b.clientHeight < 12);
  }
  $("sheet-body").addEventListener("scroll", moreCue);
  window.addEventListener("resize", fitPane);
  $("charts-sheet").addEventListener("toggle", moreCue);
  $("more").addEventListener("click", () => { const b = $("sheet-body"); b.scrollBy(0, b.clientHeight * 0.8); });
  $("grow").addEventListener("click", () => {
    const big = $("app").classList.toggle("panel-big");
    $("grow").textContent = big ? "Bigger plan" : "Bigger panel";
    fitPane();
  });

  // ---------- wiring ----------
  // ---------- preview: the chosen file is shown first; nothing changes until 'Use this' ----------
  let preview = null, previewNo = 0;
  const NOT_A_DRAWING = "This file is not a photo, picture or PDF. Please choose Option 1, 2 or 3 again.";
  const EMPTY_FILE = "This file is empty. Please choose another file, or take a new photo.";
  const BAD_PICTURE = "This picture could not be opened. Take a new photo, or save it as JPG or PNG and try again.";
  const BAD_PDF = "Could not read this file: it is not a PDF that opens. Please choose another file, or take a new photo.";
  // PDF or picture is judged from the file itself, so a PDF chosen under 'image' still works.
  const isPdf = f => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
  const isPicture = f => /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name || "");
  function closePreview() {
    preview = null; previewNo++;
    $("preview").hidden = true; $("preview-img").removeAttribute("src");
  }
  // A smaller copy of the picture, for showing it and for checking how clear it is.
  function copyAt(src, w, h, long) {
    const k = Math.min(1, long / Math.max(w, h));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  // What is wrong with a photo, checked on this phone only (quality.js). The drawing reader is not changed.
  function photoProblems(c) {
    const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const mask = SUMV_DETECT.localMask(data, c.width, c.height, SUMV_DETECT.DEFAULTS);
    return SUMV_QUALITY.check(data, c.width, c.height, mask);
  }
  // Page 1 of a PDF, for the preview only; the plan itself is read later by intake().
  async function pdfPreview(file) {
    if (!pdfLib) pdfLib = await import("./vendor/pdf.min.mjs");
    pdfLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.mjs";
    const doc = await pdfLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const page = await doc.getPage(1), v = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 800 / (Math.max(v.width, v.height) || 800) });
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    return { canvas: c, pages: doc.numPages };
  }
  // A mistake is shown in red, with what to do.
  function fileError(text) {
    $("intake-msg").textContent = text;
    $("intake-msg").classList.add("is-error");
    refresh();
    $("intake-msg").scrollIntoView({ block: "nearest" });
  }
  async function choose(file, from) {
    closePreview();
    const mine = previewNo;
    $("intake-msg").classList.remove("is-error");
    $("replace-choice").hidden = true; pendingReplace = null; $("big-choice").hidden = true; pendingBig = null;
    if (file.size > MAX_FILE_BYTES) { fileError("That file is over 25 MB. Please choose a smaller photo or PDF."); return; }
    if (!file.size) { fileError(EMPTY_FILE); return; }
    const pdf = isPdf(file);
    if (!pdf && !isPicture(file)) { fileError(NOT_A_DRAWING); return; }
    $("intake-msg").textContent = "Opening your file...";
    let shown, problems = [], pages = 1;
    try {
      if (pdf) { const p = await pdfPreview(file); shown = p.canvas; pages = p.pages; }
      else {
        const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
        shown = copyAt(bmp, bmp.width, bmp.height, 800);
        problems = photoProblems(shown);
      }
    } catch (err) { if (mine === previewNo) fileError(pdf ? BAD_PDF : BAD_PICTURE); return; }
    // a newer file was chosen meanwhile
    if (mine !== previewNo) return;
    // a PDF chosen under another button is read as a PDF
    if (pdf && file.type !== "application/pdf") file = new File([file], file.name, { type: "application/pdf" });
    preview = { file, from, problems };
    // the preview lives on step 1, so the screen is there while it is shown
    S.step = 1; S.look = false;
    $("intake-msg").textContent = "";
    $("preview-img").src = shown.toDataURL("image/jpeg", 0.85);
    $("preview-name").textContent = file.name + (pages > 1 ? " (page 1 of " + pages + "; you can change the page after 'Use this')" : "");
    $("quality").hidden = !problems.length;
    $("quality-list").innerHTML = "";
    problems.forEach(k => { const li = document.createElement("li"); li.textContent = SUMV_QUALITY.PROBLEMS[k]; $("quality-list").appendChild(li); });
    $("choose-again").textContent = problems.length ? "Retake" : "Choose another";
    $("use-this").textContent = problems.length ? "Use it anyway" : "Use this";
    $("choose-again").classList.toggle("primary", problems.length > 0);
    $("use-this").classList.toggle("primary", !problems.length);
    $("preview").hidden = false;
    refresh();
    $("sheet-body").scrollTop = 0;
  }
  // Clear the input after reading, so choosing the same photo again still fires 'change'.
  // Three inputs: 'Take a photo' (camera), 'Upload PDF' and 'Upload image'. All read the same way.
  // A camera photo then offers to be straightened.
  ["photo", "pdf", "file"].forEach(id => $(id).addEventListener("change", e => {
    const f = e.target.files[0];
    e.target.value = "";               // so choosing the same file again still fires 'change'
    if (f) choose(f, id);
  }));
  // The three options also work from a keyboard.
  $$("label.btn.big").forEach(l => l.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $(l.htmlFor).click(); }
  }));
  // Retake / Choose another: the same camera or file list opens again.
  $("choose-again").addEventListener("click", () => {
    const from = preview && preview.from;
    closePreview(); refresh();
    if (from) $(from).click();
  });
  // What the user can have made: while this equals what the sample gave, there is nothing of theirs to lose.
  const workSig = () => JSON.stringify([S.walls.map(w => [w.a.x, w.a.y, w.b.x, w.b.y]), S.rooms, S.holes, S.stairs, S.outdoor].map(v => v || null));
  const untouchedSample = () => S.sample && !!S.img && workSig() === S.sampleSig;
  // Remove the practice drawing and everything made on it, so the user's own drawing starts clean.
  async function dropSample() {
    try { await idbDelete(); } catch (e) { /* the next picture overwrites it */ }
    S = blank(); history = []; outlinePts = null; reloadedUndo = false;
    $("intake-msg").textContent = "";
    save();
  }
  $("use-this").addEventListener("click", async () => {
    if (!preview) return;
    const { file, from } = preview;
    closePreview();
    if (untouchedSample()) await dropSample();
    wantStraight = from === "photo";
    await intake(file);
    refresh();
  });
  $("sample-btn").addEventListener("click", async () => {
    closePreview();
    wantStraight = false;
    $("intake-msg").classList.remove("is-error");
    await setImage(SUMV_SAMPLE.draw(document), "Sample drawing", undefined, undefined, { sample: true });
    S.sampleSig = workSig(); save();
  });
  $("own-btn").addEventListener("click", async () => {
    if (!confirm("Remove the sample drawing and add your own drawing?")) return;
    // the button says what happens; anything made on the practice drawing goes with it
    closePreview();
    await dropSample();
    refresh();
  });
  $("pdf-page").addEventListener("change", async e => {
    if (!lastFile) return;
    const page = +e.target.value;
    // a page change replaces the picture just like a new file does, so it asks first when walls exist (MJ-B5-1)
    if (SUMV_INVALIDATE.describeTrigger(S, "pdf-page").asks) {
      pendingReplace = { page }; showReplaceQuestion("pdf-page");
      $("intake-msg").textContent = "Choose what to keep.";
      return;
    }
    await showPage(page, false);
  });
  async function showPage(page, keep) {
    try {
      const c = await pdfPage(lastFile, page);
      await setImage(c, pdfFile + " p" + page, undefined, undefined, { keepWalls: keep });
    } catch (err) {
      $("intake-msg").textContent = "This page could not be shown. Choose another page, or a different file.";
    }
  }
  $("thumb-x").addEventListener("click", () => { $("remove-choice").hidden = false; refresh(); });
  $("remove-img").addEventListener("click", () => { $("remove-choice").hidden = false; refresh(); });
  $("rm-cancel").addEventListener("click", () => { $("remove-choice").hidden = true; refresh(); });
  $("big-ok").addEventListener("click", () => resolveBig(document.querySelector('input[name="big"]:checked').value));
  $("replace-cancel").addEventListener("click", () => { const was = pendingReplace; pendingReplace = null; wantStraight = false; $("replace-choice").hidden = true; if (was && was.page && S.img && S.img.name) { $("pdf-page").value = String(S.img.name.match(/ p(\d+)$/) ? S.img.name.match(/ p(\d+)$/)[1] : 1); } if (was) $("intake-msg").textContent = ""; refresh(); });
  $("replace-ok").addEventListener("click", async () => {
    const f = pendingReplace; pendingReplace = null; $("replace-choice").hidden = true;
    if (!f) return;
    const keep = document.querySelector('input[name="replace"]:checked').value === "keep";
    if (f.page) { await showPage(f.page, keep); return; }             // a PDF page chosen earlier
    lastFile = f; $("intake-msg").textContent = "Reading the plan...";
    try { const canvas = await toCanvas(f); await setImage(canvas, f.name, undefined, undefined, { keepWalls: keep }); }
    catch (err) { $("intake-msg").textContent = "Could not read this file: " + (err.message || "the file could not be read.") + TRY_AGAIN; }
  });
  $("rm-ok").addEventListener("click", () => {
    const keep = document.querySelector('input[name="rm"]:checked').value === "keep";
    $("remove-choice").hidden = true; removeImage(keep);
  });
  $("start-over").addEventListener("click", () => {
    const gone = SUMV_INVALIDATE.describeTrigger(S, "start-over").removes.map(r => r.text);   // includes the what-counts choices (F1)
    const ask = "Start again? This will remove: " + (gone.length ? gone.join(", ") : "nothing you drew") + ". You can undo it.";
    if (!confirm(ask)) return;
    closePreview();
    $("intake-msg").classList.remove("is-error");
    mark();                                                      // so Undo can bring everything back (A7 3)
    // the whole screen state is kept too (the picture itself is remembered by mark)
    const last = JSON.parse(history.pop());
    last.full = JSON.stringify(Object.assign({}, S, { img: null }));
    history.push(JSON.stringify(last));
    (async () => {
      let deleted = true;
      try { await idbDelete(); if (await idbGet() !== null) deleted = false; } catch (e) { deleted = false; }
      const hist = history;
      S = blank(); outlinePts = null; history = hist;
      if (!deleted) { S.imgNote = "Could not delete the picture from this phone. Please clear this site's data in the browser settings."; }
      save(); refresh();
      // the message lists what was removed, the same list as the question (F1)
      sayAfterSave($("intake-msg"), "Started again. " + (gone.length ? "Removed: " + gone.join(", ") + "." : "Nothing you drew was removed.") + " Undo brings it back.");
    })();
  });
  $$(".dot").forEach(b => b.addEventListener("click", () => gotoStep(+b.dataset.step)));
  $("back").addEventListener("click", goBack);
  $("look-dot").addEventListener("click", showChakraScreen);
  SUMV_NORTH.DIRS.forEach(([label, deg]) => { const o = document.createElement("option"); o.value = deg; o.textContent = label; $("north").appendChild(o); });
  const other = document.createElement("option"); other.value = "other"; other.textContent = "Other (turned with buttons)"; other.disabled = true; $("north").appendChild(other);
  $("north").addEventListener("change", e => turnTo(SUMV_NORTH.mapFromNorth(+e.target.value)));
  $$("[data-turn]").forEach(b => b.addEventListener("click", () => turnTo(S.rot.map + +b.dataset.turn)));
  $("legacy-ok").addEventListener("click", () => { mark(); S.rot.c16 = 0; S.rot.c12 = 0; S.centreOk = false; save(); refresh(); });
  $("show-photo").addEventListener("change", e => { S.show[photoKey()] = e.target.checked; save(); refresh(); });
  $("straighten-btn").addEventListener("click", openStraighten);
  $("undo2").addEventListener("click", undo);
  $("confirm").addEventListener("click", confirmStep);
  $("walls-ok").addEventListener("change", e => { S.wallsOk = e.target.checked; save(); refresh(); });
  $$('input[name="tool"]').forEach(r => r.addEventListener("change", refresh));
  $$(".sub").forEach(b => b.addEventListener("click", () => { S.sub = b.dataset.sub; save(); refresh(); }));
  // A tick opens the next tab that still needs one, so nothing has to be hunted for.
  $("rooms-ok").addEventListener("change", e => { S.roomsOk = e.target.checked; if (S.roomsOk && !S.bathsOk) S.sub = "3b"; save(); refresh(); });
  $("open-ok").addEventListener("change", e => { S.openIntended = e.target.checked; save(); refresh(); });
  $("small-ok").addEventListener("change", e => { S.smallOk = e.target.checked; save(); refresh(); });
  NEST_RADIOS().forEach(i => i.addEventListener("change", e => {
    const sel = S.sel; if (!sel) return;
    mark(); S.holes[sel] = e.target.value; save(); refresh();
  }));
  $("baths-ok").addEventListener("change", e => { S.bathsOk = e.target.checked; if (S.bathsOk && !S.stairsOk) S.sub = "3c"; save(); refresh(); });
  $("stairs-ok").addEventListener("change", e => { S.stairsOk = e.target.checked; save(); refresh(); });
  $("bath-on").addEventListener("change", e => setRoomField("bath", e.target.checked));
  $$('input[name="bm"]').forEach(r => r.addEventListener("change", e => setRoomField("bathMode", e.target.value)));
  $("spiral").addEventListener("change", () => {});
  $("centre-ok").addEventListener("change", e => { S.centreOk = e.target.checked; save(); refresh(); });
  $("scale-cancel").addEventListener("click", () => { S.scaleMode = false; S.scalePts = []; $("scale-msg").textContent = ""; save(); refresh(); });
  $("set-scale").addEventListener("click", () => { outlinePts = null; S.scaleMode = true; S.scalePts = []; $("scale-box").hidden = false; $("scale-msg").textContent = "Tap the first corner of one wall."; save(); refresh(); });
  $("scale-ok").addEventListener("click", setScaleFromPoints);
  $("centre-back").addEventListener("click", () => { S.manualCentre = null; S.centreOk = false; S.centreNote = "Back to the centre of gravity."; save(); refresh(); });
  $("covered").addEventListener("change", () => controlChanged("outdoor"));
  ["sk", "sd"].forEach(n => $$('input[name="' + n + '"]').forEach(i => i.addEventListener("change", () => controlChanged("stairs"))));
  $$('input[name="ot"]').forEach(i => i.addEventListener("change", () => controlChanged("outdoor")));
  $("spiral").addEventListener("change", () => controlChanged("stairs"));
  $("outdoor-ok") && $("outdoor-ok").addEventListener("change", () => {});
  $$('input[name="ot"]').forEach(r => r.addEventListener("change", () => {}));
  // Step 4: Skip = no outdoor areas, step done
  [["save-png", "png"], ["save-pdf", "pdf"], ["print-btn", "print"], ["share-btn", "share"]].forEach(([id, how]) => $(id).addEventListener("click", () => keepResult(how)));
  $("skip4").addEventListener("click", () => { mark(); S.outdoor = []; S.outdoorOk = true; S.done[4] = true; S.step = 5; save(); refresh(); });
  $("outline-btn").addEventListener("click", () => { S.scaleMode = false; S.scalePts = []; outlinePts = []; refresh(); });
  $("outline-cancel").addEventListener("click", endOutline);
  $("outline-ok").addEventListener("click", closeOutline);
  $("chk16").addEventListener("change", e => { S.show.c16 = e.target.checked; save(); refresh(); });
  $("chk12").addEventListener("change", e => { S.show.c12 = e.target.checked; save(); refresh(); });
  $("chkCommon").addEventListener("change", e => { S.show.common = e.target.checked; save(); refresh(); });
  $("chkPadas").addEventListener("change", e => { S.show.padas = e.target.checked; save(); refresh(); });
  $$('input[name="rt"]').forEach(() => {});
  $$('input[name="sd"]').forEach(() => {});

  $("work-save").addEventListener("click", saveWork);
  $("work-open").addEventListener("click", () => $("work-input").click());
  $("work-input").addEventListener("change", e => {
    const f = e.target.files[0];
    e.target.value = "";               // so the same file can be chosen again
    if (f) openWork(f);
  });

  // Load, then draw
  load();
  mapPointer();
  refresh();
  hydrateImage();
})();
