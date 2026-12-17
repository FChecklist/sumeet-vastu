/* Project SUMV, version 0.1.0. Change ID: SUMV-0.1.0-app. Date 2026-12-17.
   Purpose: screens for requirements 1 to 10 and 16 to 19. Plan model is kept in plain
   objects. Walls are line segments; objects are points. Finger drag moves them.
   Chakras and bar charts use core.js (tested) and zones.js (placeholder 12-zone table). */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const S = { walls: [], objects: [], confirmed: false, rot: { map: 0, c16: 0, c12: 0 } };
  const $ = id => document.getElementById(id);

  // Plain-English: the intake reads an image, finds the dark outline and turns it into 4 walls.
  // Stage 1 basic: a bounding box of dark pixels. Rooms and bathrooms are NOT detected yet.
  function intake(file) {
    if (file.type === "application/pdf") {
      $("intake-msg").textContent = "PDF page reading is not in this stage 1 build. Please upload a photo or image for now.";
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
        if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 110) {   // dark pixel = likely line
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      if (x1 <= x0) { x0 = 0; y0 = 0; x1 = c.width; y1 = c.height; }
      // Scale to the 400 x 400 editing space
      const sx = 360 / (x1 - x0 || 1), sy = 360 / (y1 - y0 || 1), s = Math.min(sx, sy);
      const p = (x, y) => ({ x: 20 + (x - x0) * s, y: 20 + (y - y0) * s });
      const a = p(x0, y0), b = p(x1, y0), cc = p(x1, y1), dd = p(x0, y1);
      S.walls = [{ a, b }, { a: b, b: cc }, { a: cc, b: dd }, { a: dd, b: a }];
      S.objects = [];
      $("intake-msg").textContent = "Outline read from the image. Edit it next.";
      $("editor").hidden = false; draw();
    };
    img.src = URL.createObjectURL(file);
  }

  // Plain-English: draw walls and objects into the SVG.
  function draw() {
    const svg = $("plan"); svg.innerHTML = "";
    S.walls.forEach(w => {
      line(svg, w.a, w.b, "#333", 3);
      handle(svg, w.a, null, (q) => { w.a = q; });
      handle(svg, w.b, null, (q) => { w.b = q; });
    });
    S.objects.forEach(o => handle(svg, o, null, (q) => { o.x = q.x; o.y = q.y; }, "#2a7ae2", 8));
    svg.setAttribute("transform", `rotate(${S.rot.map} 200 200)`);
  }
  function line(svg, a, b, col, w) {
    const l = document.createElementNS(NS, "line");
    Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: col, "stroke-width": w }).forEach(([k, v]) => l.setAttribute(k, v));
    svg.appendChild(l);
  }
  // Plain-English: a dot the finger can drag. Moving it updates the model and redraws.
  function handle(svg, pt, _unused, setter, col = "#c33", r = 9) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.setAttribute("r", r);
    c.setAttribute("fill", col); c.style.touchAction = "none";
    c.addEventListener("pointerdown", e => {
      c.setPointerCapture(e.pointerId);
      const move = ev => {
        const q = toSvg(svg, ev); setter(q); draw();
      };
      const up = () => { c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); };
      c.addEventListener("pointermove", move); c.addEventListener("pointerup", up);
    });
    svg.appendChild(c);
  }
  function toSvg(svg, ev) {
    const r = svg.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * 400, y: ((ev.clientY - r.top) / r.height) * 400 };
  }

  // Requirements 10-19: chakra overlays and bar charts.
  // Zone value = weight of walls and objects whose centre falls in the zone (plan centre).
  function zoneValues(zones) {
    const vals = zones.map(() => 0);
    const cx = 200, cy = 200;
    const add = (x, y, w) => {
      const idx = SUMV_CORE.zoneIndexOf(zones, SUMV_CORE.angleDeg(x - cx, y - cy));
      vals[idx] += w;
    };
    S.walls.forEach(w => add((w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y)));
    S.objects.forEach(o => add(o.x, o.y, 20));
    return vals;
  }
  function bar(svg, vals, status, title, y0, levels) {
    const max = Math.max(...vals, 1), bw = 300 / vals.length;
    svg.appendChild(text(10, y0 - 4, title, 10));
    vals.forEach((v, i) => {
      const h = (v / max) * 50;
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", 10 + i * bw); r.setAttribute("y", y0 + 50 - h);
      r.setAttribute("width", bw - 2); r.setAttribute("height", h);
      r.setAttribute("fill", status[i] === "green" ? "#2e9e4f" : status[i] === "red" ? "#c33" : "#999");
      svg.appendChild(r);
    });
    const ref = levels;
    ref.forEach(lv => {
      const yy = y0 + 50 - (lv / max) * 50;
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 10); l.setAttribute("x2", 310); l.setAttribute("y1", yy); l.setAttribute("y2", yy);
      l.setAttribute("stroke", "#000"); l.setAttribute("stroke-dasharray", "3 3");
      svg.appendChild(l);
    });
  }
  function text(x, y, s, size) {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", x); t.setAttribute("y", y); t.setAttribute("font-size", size); t.textContent = s;
    return t;
  }
  function drawChakras() {
    const svg = $("chakra"); svg.innerHTML = "";
    const show16 = $("chk16").checked, show12 = $("chk12").checked;
    const z16 = SUMV_ZONES.ZONES_16, z12 = SUMV_ZONES.ZONES_12_PLACEHOLDER;
    const v16 = zoneValues(z16), v12 = zoneValues(z12);
    const st16 = SUMV_CORE.statusOf(v16), st12 = SUMV_CORE.statusOf(v12);
    if (show16) sectors(svg, z16, S.rot.c16, "#6a5acd");
    if (show12) sectors(svg, z12, S.rot.c12, "#d08a1e");
    // bar charts (requirement 13 and 14); user picks by the two checkboxes
    const charts = $("charts"); charts.innerHTML = "";
    if (show16) charts.appendChild(chart("16-zone bar chart", v16, st16, z16));
    if (show12) charts.appendChild(chart("12-zone bar chart (PLACEHOLDER names)", v12, st12, z12));
    const cm = SUMV_CORE.commonRedGreen(z16, st16, z12, st12);
    $("common").textContent = (show16 && show12)
      ? `Common red/green area: ${cm.greenRed.length}° green-16 / red-12 and ${cm.redGreen.length}° red-16 / green-12 (owner to confirm the rule).`
      : "Turn on both chakras to see the common red/green area.";
  }
  function sectors(svg, zones, rot, col) {
    zones.forEach((z, i) => {
      const a0 = (z.start + rot - 90) * Math.PI / 180, a1 = (z.end + rot - 90) * Math.PI / 180;
      const p = a => `${200 + 180 * Math.cos(a)},${200 + 180 * Math.sin(a)}`;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M200,200 L${p(a0)} A180,180 0 0 1 ${p(a1)} Z`);
      path.setAttribute("fill", "none"); path.setAttribute("stroke", col); path.setAttribute("stroke-width", 1);
      svg.appendChild(path);
    });
  }
  function chart(title, vals, st, zones) {
    const avg = SUMV_CORE.average(vals);
    const wrap = document.createElement("div"); wrap.className = "bar-chart";
    const h = document.createElement("p"); h.textContent = `${title}. average ${avg.toFixed(1)}, above-average level ${SUMV_CORE.aboveLevel(vals).toFixed(1)}, below-average level ${SUMV_CORE.belowLevel(vals).toFixed(1)}`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 320 70"); svg.setAttribute("class", "stage");
    bar(svg, vals, st, "", 12, [SUMV_CORE.aboveLevel(vals), SUMV_CORE.belowLevel(vals)]);
    wrap.appendChild(h); wrap.appendChild(svg);
    return wrap;
  }

  // Wiring
  $("file").addEventListener("change", e => e.target.files[0] && intake(e.target.files[0]));
  $("add-object").addEventListener("click", () => { S.objects.push({ x: 200, y: 200 }); draw(); });
  $("ok-plan").addEventListener("click", () => { S.confirmed = true; $("analysis").hidden = false; drawChakras(); });
  $("rot-map").addEventListener("input", e => { S.rot.map = +e.target.value; draw(); });
  $("rot-16").addEventListener("input", e => { S.rot.c16 = +e.target.value; drawChakras(); });
  $("rot-12").addEventListener("input", e => { S.rot.c12 = +e.target.value; drawChakras(); });
  $("chk16").addEventListener("change", drawChakras);
  $("chk12").addEventListener("change", drawChakras);
})();
