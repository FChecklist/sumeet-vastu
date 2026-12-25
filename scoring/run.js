/* Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25.
   Purpose: run the app's own wall detection on the cached private pictures and print the scores.
   Usage: node scoring/run.js <private folder> [long side]. Names in <private folder>/holdout.txt
   (one a line; lines starting with # are notes) are held back: left out unless --heldback is given. */
const fs = require("fs"), path = require("path");
const { score } = require("./metrics.js");
const D = require("../detect.js"), R = require("../rooms.js");
const dir = path.resolve(process.argv[2]), size = Number(process.argv[3] || 800);
const onlyHeld = process.argv.includes("--heldback");
const heldFile = path.join(dir, "holdout.txt");
// no list means nothing can be held back, so say so instead of scoring everything as if it were the tuning set
if (!fs.existsSync(heldFile)) { console.error("No holdout.txt in " + dir); process.exit(1); }
const held = fs.readFileSync(heldFile, "utf8").split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#"));
const rows = [];
for (const f of fs.readdirSync(path.join(dir, "truth")).filter(f => f.endsWith(".json")).sort()) {
  const name = f.slice(0, -5);
  if (held.includes(name) !== onlyHeld) continue;
  const truth = JSON.parse(fs.readFileSync(path.join(dir, "truth", f), "utf8"));
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "cache", name + "-" + size + ".json"), "utf8"));
  const px = fs.readFileSync(path.join(dir, "cache", name + "-" + size + ".rgba"));
  const t0 = Date.now();
  const det = D.detectWalls(px, meta.w, meta.h, JSON.parse(process.env.SUMV_OPTS || "{}"));
  // the same clean-up the app does, at the app's drawing size (360 px across the long side)
  const k = 360 / Math.max(meta.w, meta.h);
  const map = (x, y) => ({ x: x * k, y: y * k });
  // the second form is what the app did before suggestWalls, so an old detector can be scored for comparison
  const drawn = R.suggestWalls ? R.suggestWalls(det, map) : R.joinEnds(R.snapEnds(det.walls.map(s => ({ a: map(s.x1, s.y1), b: map(s.x2, s.y2) })), 4), 12);
  const up = meta.scale / k;
  const walls = drawn.map(w => [[w.a.x * up, w.a.y * up], [w.b.x * up, w.b.y * up]]);
  let outline = det.outline ? det.outline.map(p => [p.x * meta.scale, p.y * meta.scale]) : null;
  if (!outline) {
    // a detector with no outline of its own: the largest closed room loop, as the app would use it
    const big = R.roomFaces(drawn).sort((a, b) => b.area - a.area)[0];
    outline = big ? big.poly.map(p => [p.x * up, p.y * up]) : null;
  }
  // the app reads no room types from a picture, so its rooms carry none
  const spaces = R.roomFaces(drawn).map(r => {
    const xs = r.poly.map(p => p.x * up), ys = r.poly.map(p => p.y * up);
    return { type: null, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  const s = score({ outline, walls, spaces }, truth);
  s.name = name; s.ms = Date.now() - t0; s.n = walls.length;
  rows.push(s);
}
const pct = v => (v === null ? "  -" : String(Math.round(v * 100)).padStart(3));
console.log("drawing                        outline walls doors windows stairs STRUCTURE spaces rooms-no-type walls_n ms");
rows.forEach(s => console.log(s.name.padEnd(32), pct(s.outline), "  ", pct(s.walls), " ", pct(s.doors), " ", pct(s.windows), "  ", pct(s.boxes), "    ", pct(s.structure), "  ", pct(s.spaces), "  ", pct(s.rooms), "      ", s.n, s.ms));
const avg = k => { const v = rows.map(r => r[k]).filter(v => v !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
console.log(("AVERAGE of " + rows.length).padEnd(32), pct(avg("outline")), "  ", pct(avg("walls")), " ", pct(avg("doors")), " ", pct(avg("windows")), "  ", pct(avg("boxes")), "    ", pct(avg("structure")), "  ", pct(avg("spaces")), "  ", pct(avg("rooms")));
// the accuracy definition's targets: every structure part 95, spaces 50
console.log("Below target (drawings below / drawings that have the part):");
for (const [k, target] of [["outline", 0.95], ["walls", 0.95], ["doors", 0.95], ["windows", 0.95], ["boxes", 0.95], ["structure", 0.95], ["spaces", 0.5]]) {
  const v = rows.map(r => r[k]).filter(v => v !== null);
  console.log("  " + (k === "boxes" ? "stairs" : k) + " " + v.filter(x => x < target).length + " / " + v.length);
}
const worst = k => rows.filter(r => r[k] !== null).sort((a, b) => a[k] - b[k]).slice(0, 5).map(r => r.name + " " + pct(r[k]).trim()).join(", ");
console.log("Worst five, structure: " + worst("structure"));
console.log("Worst five, spaces: " + worst("spaces"));
