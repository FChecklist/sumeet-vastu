/* Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25.
   Purpose: run the app's own wall detection on the cached private pictures and print the scores.
   Usage: node scoring/run.js <private folder> [long side]. Names in <private folder>/heldback.txt
   are held back: left out unless --heldback is given. */
const fs = require("fs"), path = require("path");
const { score } = require("./metrics.js");
const D = require("../detect.js"), R = require("../rooms.js");
const dir = path.resolve(process.argv[2]), size = Number(process.argv[3] || 800);
const onlyHeld = process.argv.includes("--heldback");
const heldFile = path.join(dir, "heldback.txt");
const held = fs.existsSync(heldFile) ? fs.readFileSync(heldFile, "utf8").split(/\s+/).filter(Boolean) : [];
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
  const s = score({ outline, walls }, truth);
  s.name = name; s.ms = Date.now() - t0; s.n = walls.length;
  rows.push(s);
}
const pct = v => (v === null ? "  -" : String(Math.round(v * 100)).padStart(3));
console.log("drawing                        outline walls doors windows stairs STRUCTURE walls_n ms");
rows.forEach(s => console.log(s.name.padEnd(32), pct(s.outline), "  ", pct(s.walls), " ", pct(s.doors), " ", pct(s.windows), "  ", pct(s.boxes), "    ", pct(s.structure), "  ", s.n, s.ms));
const avg = k => { const v = rows.map(r => r[k]).filter(v => v !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
console.log(("AVERAGE of " + rows.length).padEnd(32), pct(avg("outline")), "  ", pct(avg("walls")), " ", pct(avg("doors")), " ", pct(avg("windows")), "  ", pct(avg("boxes")), "    ", pct(avg("structure")));
