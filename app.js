/* Project SUMV, version 0.1.1. Change ID: SUMV-0.1.1-app. Date 2026-12-17.
   Purpose: screens for requirements 1 to 19. The plan is a polygon (outline). Area per zone is
   exact polygon-wedge clipping (geometry.js). Rules are in core.js. Zone tables in zones.js.
   North is fixed UP. Centre = plan centroid by default; the user can move the centre marker. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const S = {
    walls: [], objects: [], confirmed: false,
    rot: { map: 0, c16: 0, c12: 0 },
    centre: null,            // null = use the plan centroid (owner to confirm brahmasthan rule)
    show: { green: true, red: true, conflict: true }
  };
  const $ = id => document.getElementById(id);
  const R_BIG = 1e5;

  // Plan polygon: the outline in order (walls chain a->b, b->c ...). Rotated by the map rotation.
  function planPoly() {
    const pts = S.walls.map(w => ({ x: w.a.x, y: w.a.y }));
    if (!pts.length) return [];
    const c = centroidOfPts(pts);
    const r = (S.rot.map * Math.PI) / 180;
    return pts.map(p => {
      const dx = p.x - c.x, dy = p.y - c.y;
      return { x: c.x + dx * Math.cos(r) - dy * Math.sin(r), y: c.y + dx * Math.sin(r) + dy * Math.cos(r) };
    });
  }
  function centroidOfPts(p) { return SUMV_GEO.centroid(p); }
  function centre(poly) { return S.centre || SUMV_GEO.centroid(poly); }

  // Intake: read the image, find the dark outline bounding box, make a 4-wall outline (stage 1 basic).
  function intake(file) {
    if (file.type === "application/pdf") {
      $("intake-msg").textContent = "PDF page reading is not in this build. Please upload a photo or image for now.";
      return;
    }
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const k = Math.min(1, 400 / Math.max(img.width, img.height));
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4;
        if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 110) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      if (x1 <= x0) { x0 = 0; y0 = 0; x1 = c.width; y1 = c.height; }
      const s = Math.min(360 / (x1 - x0 || 1), 360 / (y1 - y0 || 1));
      const p = (x, y) => ({ x: 20 + (x - x0) * s, y: 20 + (y - y0) * s });
      const a = p(x0, y0), b = p(x1, y0), cc = p(x1, y1), dd = p(x0, y1);
      S.walls = [{ a, b }, { a: b, b: cc }, { a: cc, b: dd }, { a: dd, b: a }];
      S.objects = []; S.centre = null;
      $("intake-msg").textContent = "Outline read from the image. Edit it next.";
      $("editor").hidden = false; drawEditor();
    };
    img.src = URL.createObjectURL(file);
  }

  // ---- Editor (requirements 7 to 9): drag wall ends and objects with a finger ----
  function drawEditor() {
    const svg = $("plan"); svg.innerHTML = "";
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `rotate(${S.rot.map} 200 200)`);
    svg.appendChild(g);
    S.walls.forEach(w => {
      line(g, w.a, w.b, "#333", 3);
      handle(svg, g, w.a, q => { w.a = q; }, "#c33", 9);
      handle(svg, g, w.b, q => { w.b = q; }, "#c33", 9);
    });
    S.objects.forEach(o => handle(svg, g, o, q => { o.x = q.x; o.y = q.y; }, "#2a7ae2", 8));
  }
  function line(g, a, b, col, w) {
    const l = document.createElementNS(NS, "line");
    Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: col, "stroke-width": w }).forEach(([k, v]) => l.setAttribute(k, v));
    g.appendChild(l);
  }
  // A draggable dot. Setter receives the new point in plan coordinates (before rotation).
  function handle(svg, g, pt, setter, col, r) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.setAttribute("r", r);
    c.setAttribute("fill", col); c.style.touchAction = "none";
    c.addEventListener("pointerdown", e => {
      c.setPointerCapture(e.pointerId);
      const move = ev => { setter(toPlan(svg, ev)); drawEditor(); };
      const up = () => { c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); };
      c.addEventListener("pointermove", move); c.addEventListener("pointerup", up);
    });
    g.parentNode.appendChild(c);
  }
  // Convert a touch to plan coordinates (undo the map rotation about (200,200)).
  function toPlan(svg, ev) {
    const r = svg.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 400, y = ((ev.clientY - r.top) / r.height) * 400;
    const a = (-S.rot.map * Math.PI) / 180, dx = x - 200, dy = y - 200;
    return { x: 200 + dx * Math.cos(a) - dy * Math.sin(a), y: 200 + dx * Math.sin(a) + dy * Math.cos(a) };
  }

  // ---- Chakras and charts (requirements 10 to 17) ----
  function analysis() {
    const poly = planPoly();
    const c = centre(poly);
    const show16 = $("chk16").checked, show12 = $("chk12").checked;
    const z16 = SUMV_ZONES.ZONES_16, z12 = SUMV_ZONES.ZONES_12;
    const reg16 = SUMV_GEO.zoneRegions(poly, c, z16, S.rot.c16, R_BIG);
    const reg12 = SUMV_GEO.zoneRegions(poly, c, z12, S.rot.c12, R_BIG);
    const s16 = SUMV_CORE.summary(reg16.map(r => r.area));
    const s12 = SUMV_CORE.summary(reg12.map(r => r.area));
    return { poly, c, show16, show12, reg16, reg12, s16, s12 };
  }
  function drawChakras(A) {
    const svg = $("chakra"); svg.innerHTML = "";
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `rotate(${S.rot.map} 200 200)`);
    svg.appendChild(g);
    polyPath(g, A.poly, "#555", "none");
    if (A.show16) A.reg16.forEach((r, i) => wedgeShape(g, A.c, z(i, true), S.rot.c16, "#6a5acd"));
    if (A.show12) A.reg12.forEach((r, i) => wedgeShape(g, A.c, z(i, false), S.rot.c12, "#d08a1e"));
    const m = document.createElementNS(NS, "circle");
    m.setAttribute("cx", A.c.x); m.setAttribute("cy", A.c.y); m.setAttribute("r", 6); m.setAttribute("fill", "#000");
    m.style.touchAction = "none";
    m.addEventListener("pointerdown", e => {
      m.setPointerCapture(e.pointerId);
      const move = ev => { S.centre = toPlan(svg, ev); render(); };
      const up = () => { m.removeEventListener("pointermove", move); m.removeEventListener("pointerup", up); };
      m.addEventListener("pointermove", move); m.addEventListener("pointerup", up);
    });
    g.appendChild(m);
  }
  function z(i, is16) { return (is16 ? SUMV_ZONES.ZONES_16 : SUMV_ZONES.ZONES_12)[i]; }
  function polyPath(g, poly, stroke, fill) {
    if (!poly.length) return;
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M" + poly.map(q => `${q.x},${q.y}`).join(" L") + " Z");
    p.setAttribute("stroke", stroke); p.setAttribute("fill", fill); p.setAttribute("stroke-width", 2);
    g.appendChild(p);
  }
  // Draw one zone wedge outline (rotated with its layer). Shape only: colour comes from the status.
  function wedgeShape(g, c, zone, rot, col) {
    const half = zone.width / 2;
    const w = SUMV_GEO.wedge(c, zone.centre + rot - half, zone.centre + rot + half, 180);
    polyPath(g, w, col, "none");
  }
  function bars(A) {
    const box = $("charts"); box.innerHTML = "";
    if (A.show16) box.appendChild(chart("16-zone (NE clockwise)", A.reg16, A.s16));
    if (A.show12) box.appendChild(chart("12-zone (PLACEHOLDER offsets, confirm)", A.reg12, A.s12));
  }
  // Bar chart with threshold lines (owner's Excel chart has none; these are added).
  function chart(title, regions, s) {
    const wrap = document.createElement("div"); wrap.className = "bar-chart";
    const h = document.createElement("p");
    h.textContent = `${title}. AVG ${s.avg.toFixed(1)}, UPPER ${s.upper.toFixed(1)}, LOWER ${s.lower.toFixed(1)}`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 320 110"); svg.setAttribute("class", "stage");
    const bw = 300 / regions.length, H = 80, base = 95, max = Math.max(s.max, 1);
    const shs = SUMV_CORE.shares(regions.map(r => r.area), s.total);
    regions.forEach((r, i) => {
      const cl = SUMV_CORE.classify(r.area, s);
      const bh = (r.area / max) * H;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", 10 + i * bw); rect.setAttribute("y", base - bh);
      rect.setAttribute("width", bw - 2); rect.setAttribute("height", bh);
      rect.setAttribute("fill", cl.colour === "green" ? "#2e9e4f" : cl.colour === "red" ? "#c33" : "#999");
      svg.appendChild(rect);
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", 10 + i * bw); t.setAttribute("y", base + 9); t.setAttribute("font-size", 7);
      t.textContent = r.name + (cl.borderline ? "*" : "");
      svg.appendChild(t);
      const p = document.createElementNS(NS, "text");
      p.setAttribute("x", 10 + i * bw); p.setAttribute("y", base - bh - 2); p.setAttribute("font-size", 6);
      p.textContent = shs[i].toFixed(1) + "%";
      svg.appendChild(p);
    });
    [["UPPER", s.upper, "#000"], ["LOWER", s.lower, "#000"]].forEach(([lab, v, col]) => {
      const yy = base - (v / max) * H;
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 5); l.setAttribute("x2", 315); l.setAttribute("y1", yy); l.setAttribute("y2", yy);
      l.setAttribute("stroke", col); l.setAttribute("stroke-dasharray", "3 3");
      svg.appendChild(l);
    });
    wrap.appendChild(h); wrap.appendChild(svg);
    const note = document.createElement("p"); note.className = "msg";
    note.textContent = "* borderline: within 1% of a threshold. Shares are % of the chakra total.";
    wrap.appendChild(note);
    return wrap;
  }
  // Requirement 15: common area of the two colour maps, three results, each toggleable.
  function common(A) {
    const el = $("common"); el.innerHTML = "";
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
      if (a > 0) { cat[k] += a; parts.push({ k, a, pts: piece }); }
    }));
    const total = A.s16.total;
    const rows = [["green-both", "Green in both (16 and 12)", "#2e9e4f"], ["red-both", "Red in both", "#c33"], ["conflict", "Conflict (green in one, red in the other)", "#e0a000"]];
    rows.forEach(([k, label, col]) => {
      const lab = document.createElement("label");
      const cb = document.createElement("input"); cb.type = "checkbox";
      const key = k === "green-both" ? "green" : k === "red-both" ? "red" : "conflict";
      cb.checked = S.show[key]; cb.addEventListener("change", () => { S.show[key] = cb.checked; render(); });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(` ${label}: ${cat[k].toFixed(0)} (${(cat[k] / total * 100).toFixed(1)}% of 16-zone total)`));
      el.appendChild(lab);
    });
    // Draw the shown common pieces on the chakra canvas
    const svg = $("chakra");
    parts.forEach(p => {
      const key = p.k === "green-both" ? "green" : p.k === "red-both" ? "red" : "conflict";
      if (!S.show[key]) return;
      const g = svg.querySelector("g");
      const col = p.k === "green-both" ? "#2e9e4f" : p.k === "red-both" ? "#c33" : "#e0a000";
      polyPath(g, p.pts, col, col + "66");
    });
  }

  function render() {
    if (!S.walls.length) return;
    const A = analysis();
    drawChakras(A); bars(A); common(A);
  }

  // Wiring
  $("file").addEventListener("change", e => e.target.files[0] && intake(e.target.files[0]));
  $("add-object").addEventListener("click", () => { S.objects.push({ x: 200, y: 200 }); drawEditor(); });
  $("ok-plan").addEventListener("click", () => { S.confirmed = true; $("analysis").hidden = false; render(); });
  $("rot-map").addEventListener("input", e => { S.rot.map = +e.target.value; drawEditor(); render(); });
  $("rot-16").addEventListener("input", e => { S.rot.c16 = +e.target.value; render(); });
  $("rot-12").addEventListener("input", e => { S.rot.c12 = +e.target.value; render(); });
  $("chk16").addEventListener("change", render);
  $("chk12").addEventListener("change", render);
})();
