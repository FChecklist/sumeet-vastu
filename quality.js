/* Project SUMV, version 0.4.0. Change ID: CHG-SUMV-20261226-001. Date 2026-12-26.
   Purpose: tell the user that a photo of a drawing is too dark, blurry, faint or tilted BEFORE it is used.
   Runs on the phone only, on the pixels already loaded; nothing is sent anywhere. Own code, no library.
   It only warns: the user can always choose 'Use it anyway', and the drawing reader is not changed. */
(function (root) {
  // The smallest value that share p (0 to 1) of a 256-step histogram is at or below.
  function percentile(hist, total, p) {
    let sum = 0;
    for (let v = 0; v < 256; v++) { sum += hist[v]; if (sum >= total * p) return v; }
    return 255;
  }
  // Brightness of every pixel, lightly smoothed so camera grain does not pass for sharp detail.
  function grayOf(rgba, w, h) {
    const g = new Float32Array(w * h), out = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = (rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x1 = Math.min(w - 1, x + 1), y1 = Math.min(h - 1, y + 1);
      out[y * w + x] = Math.round((g[y * w + x] + g[y * w + x1] + g[y1 * w + x] + g[y1 * w + x1]) / 4);
    }
    return out;
  }
  // light = how bright the paper is; contrast = paper against ink; sharp = how fast ink turns into paper.
  function measure(rgba, w, h) {
    const gray = grayOf(rgba, w, h), tones = new Uint32Array(256), steps = new Uint32Array(256);
    // Tones are read from the picture as it is: smoothing would turn a thin black line pale.
    for (let i = 0; i < w * h; i++) tones[Math.round((rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 3)]++;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const v = gray[y * w + x];
      steps[Math.max(Math.abs(gray[y * w + x + 1] - v), Math.abs(gray[(y + 1) * w + x] - v))]++;
    }
    const light = percentile(tones, w * h, 0.9);
    // A clean line drawing has very little ink (well under 1% of the picture), so the darkest and the sharpest
    // one pixel in a thousand are used.
    const contrast = light - percentile(tones, w * h, 0.001);
    const sharp = contrast > 0 ? percentile(steps, (w - 1) * (h - 1), 0.999) / contrast : 0;
    return { light, contrast, sharp };
  }
  // How far the drawing is turned, in degrees (up to 44 each way): the angle at which the ink lines up best
  // in rows and columns. 0 when no angle is clearly better than level.
  function tiltOf(mask, w, h) {
    let dark = 0;
    for (let i = 0; i < w * h; i++) if (mask[i]) dark++;
    const step = Math.max(1, Math.floor(dark / 6000)), pts = [];
    for (let i = 0, n = 0; i < w * h; i++) if (mask[i] && n++ % step === 0) pts.push(i % w, (i / w) | 0);
    if (pts.length < 200) return 0;
    const size = 2 * (w + h) + 2;
    const score = deg => {
      const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
      const rows = new Float64Array(size), cols = new Float64Array(size);
      for (let k = 0; k < pts.length; k += 2) {
        cols[Math.round(pts[k] * c + pts[k + 1] * s) + w + h]++;
        rows[Math.round(pts[k + 1] * c - pts[k] * s) + w + h]++;
      }
      let t = 0;
      for (let i = 0; i < size; i++) t += rows[i] * rows[i] + cols[i] * cols[i];
      return t;
    };
    const level = score(0);
    let best = 0, top = level;
    for (let d = -44; d <= 44; d++) { const v = score(d); if (v > top) { top = v; best = d; } }
    return top > level * 1.15 ? best : 0;
  }
  const LIMITS = { dark: 100, faint: 45, sharp: 0.17, tilt: 12 };
  const PROBLEMS = {
    dark: "It is too dark. Move to a bright place or switch on a light.",
    faint: "The lines are very faint. Use more light and keep your shadow off the paper.",
    blurry: "It is blurry. Hold the phone still and tap the screen to focus.",
    tilted: "The drawing is turned too much. Hold the phone straight above the paper."
  };
  // The list of problems found, in the order the user should fix them. Empty = clear enough.
  // mask (1 = ink) is optional; without it the tilt is not checked.
  function check(rgba, w, h, mask) {
    const m = measure(rgba, w, h), found = [];
    if (m.light < LIMITS.dark) found.push("dark");
    else if (m.contrast < LIMITS.faint) found.push("faint");
    else if (m.sharp < LIMITS.sharp) found.push("blurry");
    if (mask && found.length === 0 && Math.abs(tiltOf(mask, w, h)) >= LIMITS.tilt) found.push("tilted");
    return found;
  }
  const api = { measure, tiltOf, check, LIMITS, PROBLEMS };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_QUALITY = api;
})(typeof window !== "undefined" ? window : globalThis);
