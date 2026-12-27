/* Project SUMV, version 0.5.0. Change ID: CHG-SUMV-20261227-001. Date 2026-12-27.
   Purpose: keep or send the result. It draws the result as two A4-shaped pages on a canvas and can turn them into
   one picture or a PDF. Own code, no library. Everything stays on the phone: nothing is sent anywhere by this file. */
(function (root) {
  const W = 1240, H = 1754;                       // A4 shape at about 150 dots per inch

  // A PDF with one JPEG picture on each A4 page. pages: [{ jpeg: Uint8Array, w, h }]. Returns the file's bytes.
  function pdfFromJpegs(pages) {
    const enc = new TextEncoder(), parts = [], offsets = [];
    let length = 0;
    const push = x => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); length += b.length; };
    const obj = (n, body, stream) => {
      offsets[n] = length;
      push(n + " 0 obj\n" + body + "\n");
      if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); }
      push("endobj\n");
    };
    push("%PDF-1.4\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Count " + pages.length + " /Kids [" + pages.map((p, i) => (3 + i * 3) + " 0 R").join(" ") + "] >>");
    pages.forEach((p, i) => {
      const n = 3 + i * 3, draw = "q 595 0 0 842 0 0 cm /Im0 Do Q";
      obj(n, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 " + (n + 2) + " 0 R >> >> /Contents " + (n + 1) + " 0 R >>");
      obj(n + 1, "<< /Length " + draw.length + " >>", enc.encode(draw));
      obj(n + 2, "<< /Type /XObject /Subtype /Image /Width " + p.w + " /Height " + p.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + p.jpeg.length + " >>", p.jpeg);
    });
    const count = 3 + pages.length * 3, xref = length;
    push("xref\n0 " + count + "\n0000000000 65535 f \n");
    for (let n = 1; n < count; n++) push(String(offsets[n]).padStart(10, "0") + " 00000 n \n");
    push("trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
    const out = new Uint8Array(length);
    let at = 0;
    parts.forEach(b => { out.set(b, at); at += b.length; });
    return out;
  }

  // The plan as seen on screen: the photo, chakra and wall layers, each copied as a picture.
  function svgImage(svg, size) {
    const copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", size); copy.setAttribute("height", size);
    copy.setAttribute("font-family", "sans-serif");
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => rej(new Error("the drawing could not be copied"));
      im.src = url;
    });
  }
  function page() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#14213d"; g.textBaseline = "top";
    return { c, g };
  }
  // Writes a paragraph, wrapping long lines. Returns the height used.
  function write(g, text, x, y, size, max, bold) {
    g.font = (bold ? "bold " : "") + size + "px system-ui, sans-serif";
    let line = "", used = 0;
    String(text).split(" ").forEach(word => {
      const next = line ? line + " " + word : word;
      if (line && g.measureText(next).width > max) { g.fillText(line, x, y + used); used += size * 1.35; line = word; }
      else line = next;
    });
    if (line) { g.fillText(line, x, y + used); used += size * 1.35; }
    return used;
  }
  // info: { layers: [svg...], lines: [text...], charts: [{ title, rows: [[zone, share, word]] }], extra: [text...] }
  async function build(info) {
    const one = page();
    let y = 60;
    y += write(one.g, "Sumeet Vastu: your result", 60, y, 48, W - 120, true) + 10;
    info.lines.forEach(t => { y += write(one.g, t, 60, y, 28, W - 120) + 6; });
    const size = Math.min(W - 120, H - y - 60);
    const layers = await Promise.all(info.layers.map(s => svgImage(s, size)));
    layers.forEach(im => one.g.drawImage(im, (W - size) / 2, y + 20, size, size));

    const two = page();
    write(two.g, "Directions", 60, 60, 40, W - 120, true);
    const colW = (W - 120) / Math.max(1, info.charts.length);
    let bottom = 140;
    info.charts.forEach((chart, i) => {
      const x = 60 + i * colW;
      let yy = 140 + write(two.g, chart.title, x, 140, 30, colW - 20, true) + 16;
      chart.rows.forEach(r => {
        two.g.fillStyle = r[2] === "Big" ? "#1b6e3c" : r[2] === "Small" ? "#9b1c1f" : "#46536b";
        write(two.g, r[0] + ": " + r[1] + "  " + r[2], x, yy, 28, colW - 20);
        two.g.fillStyle = "#14213d"; yy += 46;
      });
      bottom = Math.max(bottom, yy);
    });
    let yy = bottom + 30;
    info.extra.forEach(t => { yy += write(two.g, t, 60, yy, 26, W - 120) + 8; });
    return [one.c, two.c];
  }
  // The pages, one under the other, as one picture.
  function stack(pages) {
    const c = document.createElement("canvas"); c.width = W; c.height = H * pages.length;
    const g = c.getContext("2d");
    pages.forEach((p, i) => g.drawImage(p, 0, i * H));
    return c;
  }
  const blobOf = (canvas, type, quality) => new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error("the picture could not be made"))), type, quality));
  // Both files are made from the same pages.
  async function files(info) {
    const pages = await build(info);
    const jpegs = [];
    for (const p of pages) jpegs.push({ jpeg: new Uint8Array(await (await blobOf(p, "image/jpeg", 0.9)).arrayBuffer()), w: p.width, h: p.height });
    return {
      png: new File([await blobOf(stack(pages), "image/png")], "sumeet-vastu-result.png", { type: "image/png" }),
      pdf: new File([pdfFromJpegs(jpegs)], "sumeet-vastu-result.pdf", { type: "application/pdf" }),
      pages
    };
  }
  const api = { pdfFromJpegs, build, stack, files };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_REPORT = api;
})(typeof window !== "undefined" ? window : globalThis);
