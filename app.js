/* Project SUMV, version 0.1.3. Change ID: SUMV-0.1.3-app. Date 2026-12-17.
   Purpose: intake (photo, image, PDF page 1 or chosen page), map layer shown under the traced
   walls, draggable walls, "Plan is correct" gate, and chakra analysis (requirements 1 to 19).
   Objects are a LATER release: the object code is not reachable in this build.
   North is fixed UP. Map rotation turns the map layer (image + walls) only. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const FEATURE_OBJECTS = false;           // later release (owner): keep off
  const S = {
    img: null,        // { href, w, h, name } the map layer image
    walls: [],        // plan-coordinate segments {a:{x,y}, b:{x,y}}
    box: null,        // plan-coordinate bounding box of the traced walls
    pdf: null,        // pdf.js document when a PDF is loaded
    confirmed: false,
    rot: { map: 0, c16: 0, c12: 0 },
    centre: null,     // null = plan centroid (decision D01)
    show: { green: true, red: true, conflict: true }
  };
  const $ = id => document.getElementById(id);
  const R_BIG = 1e5;
  const PDF_WORKER = "vendor/pdf.worker.min.mjs";
  let pdfjs = null;

  // Map image size in the 400 x 400 editing space: contain-fit with a 20 px margin.
  function fit(w, h) {
    const s = Math.min(360 / w, 360 / h);
    return { s, ox: 20 + (360 - w * s) / 2, oy: 20 + (360 - h * s) / 2 };
  }

  // Full-size canvas of an image or PDF page, with phone EXIF orientation applied.
  async function toCanvas(file) {
    if (file.type === "application/pdf") return pdfPageCanvas(file, 1);
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    c.getContext("2d").drawImage(bmp, 0, 0);
    return c;
  }

  // pdf.js: render one page to a canvas (vendored, no CDN).
  async function pdfPageCanvas(file, pageNo) {
    if (!pdfjs) pdfjs = await import("./vendor/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER;
    if (!S.pdf || S.pdf.name !== file.name || !S.pdf.doc) {
      const data = new Uint8Array(await file.arrayBuffer());
      S.pdf = { name: file.name, doc: await pdfjs.getDocument({ data }).promise };
    }
    const page = await S.pdf.doc.getPage(pageNo);
    const vp1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 1400 / Math.max(vp1.width, vp1.height) });
    const c = document.createElement("canvas");
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    return c;
  }

  // Intake: canvas -> map layer image + detected walls (requirements 4 to 6).
  async function intake(file) {
    $("intake-msg").textContent = "Reading the plan...";
    try {
      const canvas = await toCanvas(file);
      if (file.type === "application/pdf" && S.pdf && S.pdf.doc.numPages > 1) showPagePicker();
      await loadCanvas(canvas, file.name);
    } catch (err) {
      $("intake-msg").textContent = "Could not read this file: " + err.message;
    }
  }
  function showPagePicker() {
    const sel = $("pdf-page"); sel.innerHTML = "";
    for (let i = 1; i <= S.pdf.doc.numPages; i++) {
      const o = document.createElement("option"); o.value = i; o.textContent = "Page " + i; sel.appendChild(o);
    }
    $("pdf-picker").hidden = false;
  }
  async function loadCanvas(canvas, name) {
    const w = canvas.width, h = canvas.height;
    const g = canvas.getContext("2d");
    const rgba = g.getImageData(0, 0, w, h).data;
    // Scale for the detector: keep it fast on phones (max 800 px side).
    const k = Math.min(1, 800 / Math.max(w, h));
    const dw = Math.round(w * k), dh = Math.round(h * k);
    const small = document.createElement("canvas"); small.width = dw; small.height = dh;
    small.getContext("2d").drawImage(canvas, 0, 0, dw, dh);
    const srgba = small.getContext("2d").getImageData(0, 0, dw, dh).data;
    const det = SUMV_DETECT.detectWalls(srgba, dw, dh);
    const f = fit(w, h);
    const sx = (w / dw) * f.s, ox = f.ox, oy = f.oy;
    const pt = (x, y) => ({ x: ox + x * sx, y: oy + y * sx });
    S.img = { href: canvas.toDataURL("image/png"), w, h, name, f };
    S.walls = det.walls.map(s => ({ a: pt(s.x1, s.y1), b: pt(s.x2, s.y2) }));
    if (det.box) {
      const a = pt(det.box.x0, det.box.y0), b = pt(det.box.x1, det.box.y1);
      S.box = { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
    } else {
      S.box = { x0: ox, y0: oy, x1: ox + w * f.s, y1: oy + h * f.s };
      S.walls = [];
    }
    S.centre = null; S.confirmed = false;
    $("thumb").src = S.img.href;
    $("plan-empty").hidden = true;
    $("caption").textContent = name + " (" + w + " x " + h + " px), " + S.walls.length + " walls found";
    $("intake-msg").textContent = S.walls.length
      ? "Walls read from the image. Drag any wall end to correct it, then press Plan is correct."
      : "No walls were found. Please upload a clearer image.";
    $("editor").hidden = false; drawEditor();
  }

  // Map layer + walls, rotated together by the map slider (north stays up for the chakras).
  function drawEditor() {
    const svg = $("plan"); svg.innerHTML = "";
    if (!S.img) return;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `rotate(${S.rot.map} 200 200)`);
    svg.appendChild(g);
    const im = document.createElementNS(NS, "image");
    im.setAttribute("href", S.img.href);
    im.setAttribute("x", S.img.f.ox); im.setAttribute("y", S.img.f.oy);
    im.setAttribute("width", S.img.w * S.img.f.s); im.setAttribute("height", S.img.h * S.img.f.s);
    im.setAttribute("preserveAspectRatio", "none");
    im.setAttribute("data-testid", "map-image");
    g.appendChild(im);
    S.walls.forEach(w => {
      line(g, w.a, w.b, "#d00", 1.6);
      handle(svg, g, w.a, q => { w.a = q; }, "#d00", 9);
      handle(svg, g, w.b, q => { w.b = q; }, "#d00", 9);
    });
    svg.dataset.walls = S.walls.length;
  }
  function line(g, a, b, col, w) {
    const l = document.createElementNS(NS, "line");
    Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: col, "stroke-width": w }).forEach(([k, v]) => l.setAttribute(k, v));
    g.appendChild(l);
  }
  // Draggable handle. Visible dot is small (about 10 px); the hit area is about 44 px so a finger can grab it.
  function handle(svg, g, pt, setter, col, r) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.setAttribute("r", 4.5);
    dot.setAttribute("fill", col); dot.setAttribute("pointer-events", "none");
    g.parentNode.appendChild(dot);
    const hit = document.createElementNS(NS, "circle");
    hit.setAttribute("cx", pt.x); hit.setAttribute("cy", pt.y); hit.setAttribute("r", 22);
    hit.setAttribute("fill", "transparent"); hit.style.touchAction = "none"; hit.style.pointerEvents = "auto";
    hit.addEventListener("pointerdown", e => {
      hit.setPointerCapture(e.pointerId);
      const move = ev => { setter(toPlan(svg, ev)); drawEditor(); };
      const up = () => { hit.removeEventListener("pointermove", move); hit.removeEventListener("pointerup", up); };
      hit.addEventListener("pointermove", move); hit.addEventListener("pointerup", up);
    });
    g.parentNode.appendChild(hit);
  }
  function toPlan(svg, ev) {
    const r = svg.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 400, y = ((ev.clientY - r.top) / r.height) * 400;
    const a = (-S.rot.map * Math.PI) / 180, dx = x - 200, dy = y - 200;
    return { x: 200 + dx * Math.cos(a) - dy * Math.sin(a), y: 200 + dx * Math.sin(a) + dy * Math.cos(a) };
  }

  // Plan outline used for the zone areas: the traced box (rectangle). Walls do not change areas yet.
  function planPoly() {
    const b = S.box;
    if (!b) return [];
    return [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x1, y: b.y1 }, { x: b.x0, y: b.y1 }];
  }
  function centre(poly) { return S.centre || SUMV_GEO.centroid(poly); }

  // ---- Chakras and charts (requirements 10 to 17) ----
  function analysis() {
    const poly = planPoly();
    const c = centre(poly);
    const show16 = $("chk16").checked, show12 = $("chk12").checked;
    const z16 = SUMV_ZONES.ZONES_16, z12 = SUMV_ZONES.ZONES_12;
    const reg16 = SUMV_GEO.zoneRegions(poly, c, z16, S.rot.c16, R_BIG);
    const reg12 = SUMV_GEO.zoneRegions(poly, c, z12, S.rot.c12, R_BIG);
    return { poly, c, show16, show12, reg16, reg12, s16: SUMV_CORE.summary(reg16.map(r => r.area)), s12: SUMV_CORE.summary(reg12.map(r => r.area)) };
  }
  function drawChakras(A) {
    const svg = $("chakra"); svg.innerHTML = "";
    const g = document.createElementNS(NS, "g");
    svg.appendChild(g);
    polyPath(g, A.poly, "#555", "none");
    if (A.show16) A.reg16.forEach((r, i) => wedgeShape(g, A.c, SUMV_ZONES.ZONES_16[i], S.rot.c16, "#6a5acd"));
    if (A.show16) drawElementRing(svg, g, A.c, S.rot.c16);
    if (A.show16 && $("chkPadas").checked && $("plan-pane").clientWidth >= 300) drawPadaRing(g, A.c, S.rot.c16);
    if (A.show12) A.reg12.forEach((r, i) => wedgeShape(g, A.c, SUMV_ZONES.ZONES_12[i], S.rot.c12, "#d08a1e"));
    const m = document.createElementNS(NS, "circle");
    m.setAttribute("cx", A.c.x); m.setAttribute("cy", A.c.y); m.setAttribute("r", 6); m.setAttribute("fill", "#000");
    m.style.touchAction = "none"; m.style.pointerEvents = "auto";
    m.addEventListener("pointerdown", e => {
      m.setPointerCapture(e.pointerId);
      const move = ev => { S.centre = toPlan(svg, ev); render(); };
      const up = () => { m.removeEventListener("pointermove", move); m.removeEventListener("pointerup", up); };
      m.addEventListener("pointermove", move); m.addEventListener("pointerup", up);
    });
    g.parentNode.appendChild(m);
  }
  // ---- Element ring (owner image, 17 Dec 2026): thin outer band per zone, outside the zone labels ----
  const RING_IN = 186, RING_OUT = 194;
  function ringDefs(svg) {
    const d = document.createElementNS(NS, "defs");
    const pat = document.createElementNS(NS, "pattern");
    pat.setAttribute("id", "hatch-water"); pat.setAttribute("patternUnits", "userSpaceOnUse");
    pat.setAttribute("width", "5"); pat.setAttribute("height", "5"); pat.setAttribute("patternTransform", "rotate(45)");
    const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "5"); bg.setAttribute("height", "5");
    bg.setAttribute("fill", SUMV_ZONES.ELEMENT_COLOURS.water.hex);
    const ln = document.createElementNS(NS, "line"); ln.setAttribute("x1", "0"); ln.setAttribute("y1", "0");
    ln.setAttribute("x2", "0"); ln.setAttribute("y2", "5"); ln.setAttribute("stroke", "#fff"); ln.setAttribute("stroke-width", "1.6");
    pat.appendChild(bg); pat.appendChild(ln); d.appendChild(pat); svg.appendChild(d);
  }
  function arcPoint(c, r, deg) { const a = deg * Math.PI / 180; return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) }; }
  function bandPath(c, r1, r2, a0, a1) {
    const p1 = arcPoint(c, r2, a0), p2 = arcPoint(c, r2, a1), p3 = arcPoint(c, r1, a1), p4 = arcPoint(c, r1, a0);
    return `M${p1.x},${p1.y} A${r2},${r2} 0 0 1 ${p2.x},${p2.y} L${p3.x},${p3.y} A${r1},${r1} 0 0 0 ${p4.x},${p4.y} Z`;
  }
  function drawElementRing(svg, g, c, rot) {
    ringDefs(svg);
    const grp = document.createElementNS(NS, "g"); grp.setAttribute("data-testid", "element-ring");
    SUMV_ZONES.ZONES_16.forEach(z => {
      if (!z.element) return;                       // no colour in the image: nothing drawn
      const half = z.width / 2, col = SUMV_ZONES.ELEMENT_COLOURS[z.element];
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", bandPath(c, RING_IN, RING_OUT, z.centre + rot - half, z.centre + rot + half));
      p.setAttribute("fill", col.hatched ? "url(#hatch-water)" : col.hex);
      p.setAttribute("stroke", "#fff"); p.setAttribute("stroke-width", "0.6");
      p.setAttribute("data-ring", "element"); p.setAttribute("data-element", z.element);
      const t = document.createElementNS(NS, "title"); t.textContent = `${z.name}: ${col.name} = ${z.element} (to confirm)`;
      p.appendChild(t); grp.appendChild(p);
    });
    g.appendChild(grp);
  }
  // ---- Pada ring (optional, off by default): 32 pada = 4 sides x 8, labelled N1..N8, E1..E8, S1..S8, W1..W8 ----
  function drawPadaRing(g, c, rot) {
    const grp = document.createElementNS(NS, "g"); grp.setAttribute("data-testid", "pada-ring");
    const sides = [["N", -45], ["E", 45], ["S", 135], ["W", 225]];
    sides.forEach(([lab, start]) => {
      for (let k = 0; k < 8; k++) {
        const a0 = start + k * 11.25 + rot, a1 = a0 + 11.25, mid = a0 + 5.6;
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", bandPath(c, 150, 166, a0, a1));
        p.setAttribute("fill", "none"); p.setAttribute("stroke", "#8a93a3"); p.setAttribute("stroke-width", "0.5");
        grp.appendChild(p);
        const q = arcPoint(c, 158, mid), t = document.createElementNS(NS, "text");
        t.setAttribute("x", q.x); t.setAttribute("y", q.y + 2.5); t.setAttribute("text-anchor", "middle");
        t.setAttribute("font-size", "6"); t.setAttribute("fill", "#5b6475"); t.textContent = lab + (k + 1);
        grp.appendChild(t);
      }
    });
    g.appendChild(grp);
  }
  function polyPath(g, poly, stroke, fill) {
    if (!poly.length) return;
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M" + poly.map(q => `${q.x},${q.y}`).join(" L") + " Z");
    p.setAttribute("stroke", stroke); p.setAttribute("fill", fill); p.setAttribute("stroke-width", 2);
    g.appendChild(p);
  }
  function wedgeShape(g, c, zone, rot, col) {
    const half = zone.width / 2;
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M" + SUMV_GEO.wedge(c, zone.centre + rot - half, zone.centre + rot + half, 180).map(q => `${q.x},${q.y}`).join(" L") + " Z");
    p.setAttribute("stroke", col); p.setAttribute("stroke-opacity", "0.55"); p.setAttribute("stroke-width", "0.8"); p.setAttribute("fill", "none");
    g.appendChild(p);
    // label at the outer edge, on the zone's centre bearing (rotated with its layer)
    const a = (zone.centre + rot) * Math.PI / 180, R = 178;
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", c.x + R * Math.sin(a)); t.setAttribute("y", c.y - R * Math.cos(a) + 4);
    t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", "13"); t.setAttribute("fill", col);
    t.textContent = zone.name;
    g.appendChild(t);
  }
  function bars(A) {
    const box = $("charts"); box.innerHTML = "";
    if (A.show16) box.appendChild(chart("16-zone (NE clockwise)", A.reg16, A.s16));
    if (A.show12) box.appendChild(chart("12-zone (Sumeet Vastu)", A.reg12, A.s12));
  }
  // Bar chart with UPPER and LOWER lines (added; the owner's Excel chart has none).
  function chart(title, regions, s) {
    const wrap = document.createElement("div"); wrap.className = "bar-chart";
    const h = document.createElement("p");
    h.textContent = `${title}. Average ${s.avg.toFixed(1)}. Upper ${s.upper.toFixed(1)}. Lower ${s.lower.toFixed(1)}.`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 320 110");
    const bw = 300 / regions.length, H = 80, base = 95, max = Math.max(s.max, 1);
    const shs = SUMV_CORE.shares(regions.map(r => r.area), s.total);
    regions.forEach((r, i) => {
      const cl = SUMV_CORE.classify(r.area, s);
      const bh = (r.area / max) * H;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", 10 + i * bw); rect.setAttribute("y", base - bh);
      rect.setAttribute("width", bw - 2); rect.setAttribute("height", bh);
      rect.setAttribute("fill", cl.colour === "green" ? "#1f8a4c" : cl.colour === "red" ? "#c2332d" : "#8a93a3");
      svg.appendChild(rect);
    });
    [["Upper", s.upper], ["Lower", s.lower]].forEach(([lab, v]) => {
      const yy = base - (v / max) * H;
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 5); l.setAttribute("x2", 315); l.setAttribute("y1", yy); l.setAttribute("y2", yy);
      l.setAttribute("stroke", "#1d2330"); l.setAttribute("stroke-dasharray", "4 3");
      svg.appendChild(l);
    });
    wrap.appendChild(h); wrap.appendChild(svg);
    // Readable list (14 px text): zone, share, colour as symbol + word
    const tbl = document.createElement("ul"); tbl.className = "zone-list";
    regions.forEach((r, i) => {
      const cl = SUMV_CORE.classify(r.area, s);
      const sym = cl.colour === "green" ? "\u25B2 green" : cl.colour === "red" ? "\u25BC red" : "\u25CF grey";
      const li = document.createElement("li");
      const zc = SUMV_ZONES.ZONES_16.find(z => z.name === r.name) || {};
      if (zc.elementColour) {
        const chip = document.createElement("span"); chip.className = "chip-el";
        chip.style.background = SUMV_ZONES.ELEMENT_COLOURS[zc.element].hex;
        chip.title = `${zc.elementColour} = ${zc.element} (to confirm)`;
        li.appendChild(chip);
      }
      li.appendChild(document.createTextNode(` ${r.name}: ${shs[i].toFixed(1)}% ${sym}${cl.borderline ? " (borderline)" : ""}`));
      tbl.appendChild(li);
    });
    wrap.appendChild(tbl);
    const note = document.createElement("p"); note.className = "msg";
    note.textContent = "Dashed lines: upper and lower thresholds. Borderline = within 1% of a threshold.";
    wrap.appendChild(note);
    return wrap;
  }
  // Requirement 15: common area of the two colour maps, three results, each toggleable.
  function common(A) {
    const el = $("common"); el.innerHTML = "";
    el.hidden = !$("chkCommon").checked;
    if (el.hidden) return;
    if (!(A.show16 && A.show12)) { el.textContent = "Turn on both chakras to see the common area."; return; }
    const cat = { "green-both": 0, "red-both": 0, conflict: 0 };
    const st16 = A.reg16.map(r => SUMV_CORE.classify(r.area, A.s16).colour);
    const st12 = A.reg12.map(r => SUMV_CORE.classify(r.area, A.s12).colour);
    const parts = [];
    A.reg16.forEach((r16, i) => A.reg12.forEach((r12, j) => {
      const k = SUMV_CORE.commonCategory(st16[i], st12[j]);
      if (!k) return;
      const z12 = SUMV_ZONES.ZONES_12[j], hw = z12.width / 2;
      const wedge12 = SUMV_GEO.wedge(A.c, z12.centre + S.rot.c12 - hw, z12.centre + S.rot.c12 + hw, R_BIG);
      const piece = SUMV_GEO.clipByConvex(r16.poly, wedge12);
      const a = SUMV_GEO.area(piece);
      if (a > 0) { cat[k] += a; parts.push({ k, pts: piece }); }
    }));
    const total = A.s16.total;
    const rows = [["green-both", "Green in both (16 and 12)", "green"], ["red-both", "Red in both", "red"], ["conflict", "Conflict (green in one, red in the other)", "conflict"]];
    rows.forEach(([k, label, key]) => {
      const lab = document.createElement("label");
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = S.show[key];
      cb.addEventListener("change", () => { S.show[key] = cb.checked; render(); });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(` ${label}: ${cat[k].toFixed(0)} (${(cat[k] / total * 100).toFixed(1)}% of 16-zone total)`));
      el.appendChild(lab);
    });
    const g = $("chakra").querySelector("g");
    parts.forEach(p => {
      if (!S.show[p.k === "green-both" ? "green" : p.k === "red-both" ? "red" : "conflict"]) return;
      const col = p.k === "green-both" ? "#2e9e4f" : p.k === "red-both" ? "#c2332d" : "#e0a000";
      polyPath(g, p.pts, col, col + "66");
    });
  }

  function render() {
    if (!S.img) return;
    const A = analysis();
    drawChakras(A); bars(A); common(A);
  }

  // Wiring
  $("file").addEventListener("change", e => e.target.files[0] && intake(e.target.files[0]));
  $("pdf-page").addEventListener("change", async e => {
    const c = await pdfPageCanvas(S.pdfFile, +e.target.value);
    await loadCanvas(c, S.pdfFile.name + " p" + e.target.value);
  });
  $("file").addEventListener("change", e => { S.pdfFile = e.target.files[0]; });
  $("ok-plan").addEventListener("click", () => { S.confirmed = true; $("analysis").hidden = false; render(); });
  // One rotation control: the radio chooses the layer; the slider turns that layer only.
  function layerKey() { const r = document.querySelector('input[name="layer"]:checked'); return r ? r.value : "map"; }
  function syncSlider() { $("rot").value = S.rot[layerKey()]; $("rot-v").textContent = S.rot[layerKey()] + "\u00B0"; }
  document.querySelectorAll('input[name="layer"]').forEach(r => r.addEventListener("change", syncSlider));
  $("rot").addEventListener("input", e => {
    const v = +e.target.value; const k = layerKey(); S.rot[k] = v; $("rot-v").textContent = v + "\u00B0";
    if (k === "map") drawEditor(); else render();
  });
  $("chkCommon").addEventListener("change", render);
  $("chkPadas").addEventListener("change", render);
  $("chk16").addEventListener("change", render);
  $("chk12").addEventListener("change", render);
  if (FEATURE_OBJECTS) { /* objects are a later release; not reachable in this build */ }
})();
