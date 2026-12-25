/* Project SUMV. Change ID: SUMV-scoring. Date 2026-12-25.
   Purpose: try one setting at a time and keep a value only when the average over all tuning drawings rises.
   One set of settings for every drawing. Usage: node scoring/sweep.js <private folder> <long side> */
const { execFileSync } = require("child_process"), path = require("path");
const grid = { sat: [0, 50, 90, 140], window: [30, 60, 90], contrast: [12, 22, 32, 45], wobble: [0, 1, 2, 3], minLen: [0.03, 0.04, 0.05, 0.07, 0.1], gap: [0, 0.008, 0.015, 0.025], touch: [0.008, 0.02, 0.035], keep: [0.15, 0.5, 0.9], close: [0.015, 0.025, 0.04, 0.06], simple: [0.008, 0.012, 0.02] };
const run = opts => {
  const out = execFileSync(process.execPath, [path.join(__dirname, "run.js"), ...process.argv.slice(2)], { env: { ...process.env, SUMV_OPTS: JSON.stringify(opts) } }).toString();
  const c = out.split("\n").find(l => l.startsWith("AVERAGE")).trim().split(/\s+/).slice(3).map(Number);
  return { total: c[0] + c[1] + c[5] * 0.001, outline: c[0], walls: c[1] };
};
let best = {}, top = run(best);
console.log("start", JSON.stringify(top));
for (let pass = 0; pass < 3; pass++) for (const [k, values] of Object.entries(grid)) for (const v of values) {
  const r = run({ ...best, [k]: v });
  if (r.total > top.total) { top = r; best = { ...best, [k]: v }; console.log(JSON.stringify(best), JSON.stringify(r)); }
}
console.log("BEST", JSON.stringify(best), JSON.stringify(top));
