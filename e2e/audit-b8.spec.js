// Project SUMV, version 0.2.14. Browser tests for audit B8 (MJ-B8-1, m-B8-1, m-B8-2) and A8 (F1 to F3), and the GENERIC
// control test: every radio, checkbox and select in the page is set in each selection state (nothing, stair, area,
// room) in the view it belongs to. After each change the displayed value must equal the saved value, and the message
// must name the item that actually changed. Run at 360x740 and 390x844: npx playwright test e2e/audit-b8.spec.js
const { test, expect } = require("./helpers");
const path = require("path");
const A = require("../area.js");                       // the zone-area rules the app uses (what-counts defaults, names)
const URL = process.env.SUMV_URL || "http://127.0.0.1:8766/index.html";
const FIX = path.join(__dirname, "fixtures", "plan-inner-walls.png");
const KEY = "sumv.state.v020";

// ---- a closed room, one stair and one area (outside the room), so every control has something to act on ----
const WALLS = [[40, 40, 360, 40], [360, 40, 360, 260], [360, 260, 40, 260], [40, 260, 40, 40]]
  .map(([x1, y1, x2, y2]) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, src: "traced" }));
// a stair inside the room (a stair outside the walls is not a zone face, so the counted line never names it)
const STAIR0 = { x0: 100, y0: 100, x1: 140, y1: 140, kind: "Stairs", dir: "up", spiral: false };
const AREA0 = { x0: 280, y0: 280, x1: 360, y1: 340, type: "Verandah", covered: false };
// tap points as fractions of the drawing square (the plan is 400 x 400 plan units)
const TAP = { stair: [0.3, 0.3], area: [0.8, 0.775], room: [0.5, 0.375], empty: [0.5, 0.9] };
const base = over => Object.assign({
  img: null, walls: WALLS, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true,
  done: { 1: true, 2: true, 3: true, 4: true, 5: false }, stairs: [STAIR0], outdoor: [AREA0]
}, over);

// ---- helpers ----
async function openState(page, st, picture = false) {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.reload();
  if (picture) {
    // the picture is stored in IndexedDB: upload one, then keep its metadata with the state below
    await page.setInputFiles("#file", FIX);
    await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
    await page.evaluate(([k, s]) => { const cur = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(Object.assign(cur, s, { img: cur.img }))); }, [KEY, st]);
  } else {
    await page.evaluate(([k, s]) => { localStorage.setItem(k, JSON.stringify(s)); }, [KEY, st]);
  }
  await page.reload();
}
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
async function tapPlan(page, [fx, fy]) {
  const box = await page.locator("#plan").boundingBox();
  // the drawing is a square in the middle of the plan box, whatever the box's shape
  const side = Math.min(box.width, box.height);
  await page.mouse.click(box.x + (box.width - side) / 2 + side * fx, box.y + (box.height - side) / 2 + side * fy);
}
async function dragOnPlan(page, x0, y0, x1, y1) {
  const box = await page.locator("#plan").boundingBox();
  await page.mouse.move(box.x + box.width * x0, box.y + box.height * y0);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * x1, box.y + box.height * y1, { steps: 6 });
  await page.mouse.up();
}
async function goTo(page, step, sub) {
  await page.locator(`.dot[data-step="${step}"]`).click({ force: true });
  if (sub) await page.locator(`.sub[data-sub="${sub}"]`).click({ force: true });
}
const text = (page, sel) => page.locator(sel).textContent().then(t => t || "");

// ---- the generic table: every control the page has, where it lives, and what it saves ----
// view: where the control is visible. cls: what it acts on (stair, area, room, flag, show, layer, count, none).
const VIEW = { "2": { step: 2 }, "3a": { step: 3, sub: "3a" }, "3b": { step: 3, sub: "3b" }, "3c": { step: 3, sub: "3c" }, "4": { step: 4 }, "5": { step: 5 } };
const STATES = { "2": ["none"], "3a": ["none", "room"], "3b": ["none", "room"], "3c": ["none", "stair", "area", "room"], "4": ["none", "stair", "area", "room"], "5": ["none"] };
const CONTROLS = [
  { key: "name:tool", view: "2", kind: "radio", cls: "none" },
  { key: "#walls-ok", view: "2", kind: "checkbox", cls: "flag", flag: "wallsOk" },
  { key: "name:rt", view: "3a", kind: "radio", cls: "room", field: "type", msg: true },
  { key: "#rooms-ok", view: "3a", kind: "checkbox", cls: "flag", flag: "roomsOk" },
  { key: "#bath-on", view: "3b", kind: "checkbox", cls: "room", field: "bath", msg: true },
  { key: "name:bm", view: "3b", kind: "radio", cls: "room", field: "bathMode", msg: true, pre: "bath" },
  { key: "#baths-ok", view: "3b", kind: "checkbox", cls: "flag", flag: "bathsOk" },
  { key: "#stairs-ok", view: "3c", kind: "checkbox", cls: "flag", flag: "stairsOk" },
  { key: "name:sk", view: "3c", kind: "radio", cls: "stair", field: "kind", msg: true },
  { key: "name:sd", view: "3c", kind: "radio", cls: "stair", field: "dir", msg: true },
  { key: "#spiral", view: "3c", kind: "checkbox", cls: "stair", field: "spiral", msg: true },
  { key: "name:ot", view: "4", kind: "radio", cls: "area", field: "type", msg: true },
  { key: "#covered", view: "4", kind: "checkbox", cls: "area", field: "covered", msg: true },
  { key: "count-list", view: "4", kind: "checkbox", cls: "count" },
  { key: "#centre-ok", view: "5", kind: "checkbox", cls: "flag", flag: "centreOk" },
  { key: "#chk16", view: "5", kind: "checkbox", cls: "show", field: "c16" },
  { key: "#chk12", view: "5", kind: "checkbox", cls: "show", field: "c12" },
  { key: "#chkCommon", view: "5", kind: "checkbox", cls: "show", field: "common" },
  { key: "#chkPadas", view: "5", kind: "checkbox", cls: "show", field: "padas" }
];
// Controls the table does not drive, each with the reason. A new control that is in none of the two lists fails the coverage test.
const EXCLUDED = {
  "name:big": "the large-picture question: needs a large image; no e2e drives it (known gap)",
  "name:replace": "new-picture question: needs a second picture; covered for the questions by e2e audit-a6, not for the display check",
  "name:rm": "remove-picture choice: needs a picture; covered for the messages by e2e audit-a7, not for the display check",
  "#pdf-page": "PDF page picker: needs a PDF; covered by e2e audit-b5 and audit-a6",
  "name:nest": "nested-loop answer: needs a closed loop inside a room (known gap in the display check)",
  "#open-ok": "'open walls are intended': needs open walls (known gap in the display check)",
  "#small-ok": "'continue anyway' on a small closed part: driven by e2e small.spec",
  "#north": "North list: driven by e2e journey (it turns the drawing)",
  "#show-photo": "Show photo box: driven by e2e journey (needs a picture)"
};
const COUNTABLE = A.COUNTABLE;

// What a control shows right now: the checked value of a radio group, or a checkbox's state.
async function shown(page, c, idx) {
  if (c.kind === "checkbox" && c.key === "count-list") return page.locator("#count-list input[type=checkbox]").nth(idx).isChecked();
  if (c.kind === "radio") return page.evaluate(n => { const i = [...document.querySelectorAll(`input[name="${n}"]`)].find(x => x.checked); return i ? i.value : null; }, c.key.slice(5));
  return page.locator(c.key).isChecked();
}
// The value the saved state says the control should show (undefined: nothing saved for it, so nothing to compare).
function savedValue(c, st, idx, names) {
  const sel = st.selArea, stair = sel && sel.kind === "stairs" ? st.stairs[sel.i] : null, area = sel && sel.kind === "outdoor" ? st.outdoor[sel.i] : null;
  const room = st.sel ? (st.rooms || {})[st.sel] || {} : null;
  switch (c.cls) {
    case "flag": return !!st[c.flag];
    case "show": return !!(st.show || {})[c.field];
    case "layer": return st.layer || "map";
    case "stair": if (!stair) return undefined;
      return c.field === "kind" ? (stair.kind || "Stairs") : c.field === "dir" ? (stair.dir || "up") : !!stair.spiral;
    case "area": if (!area) return undefined;
      return c.field === "type" ? (area.type || "Verandah") : !!area.covered;
    case "room": if (!st.sel) return undefined;
      return c.field === "type" ? (room.type ?? null) : c.field === "bath" ? !!room.bath : (room.bathMode || "attached");
    case "count": { const t = names[idx]; return !(st.leaveOut || A.DEFAULT_LEAVE_OUT)[t]; }
    default: return undefined;
  }
}
// The message a change must give: the start of the text, and words it must contain (or must not contain).
function expectMessage(c, selKind, value) {
  const v = String(value);
  if (c.cls === "stair") {
    const shows = c.field === "dir" ? "going " + v : c.field === "spiral" ? "spiral" : v;
    const r = c.field === "spiral" && !value ? { mustNot: ["spiral"] } : { must: [shows] };
    if (selKind === "stairs") return Object.assign({ start: /^Changed the selected stair: / }, r);
    if (selKind === "outdoor") return Object.assign({ start: /^Selection cleared: the next stair will be / }, r);
    return Object.assign({ start: /^The next stair will be / }, r);
  }
  if (c.cls === "area") {
    const r = c.field === "covered" && !value ? { mustNot: ["covered"] } : { must: c.field === "covered" ? ["covered"] : [v] };
    if (selKind === "outdoor") return Object.assign({ start: /^Changed the selected area to / }, r);
    if (selKind === "stairs") return Object.assign({ start: /^Selection cleared: the next area will be / }, r);
    return Object.assign({ start: /^The next area will be / }, r);
  }
  if (c.cls === "room") {
    const shows = c.field === "bath" ? "bathroom " + (value ? "on" : "off") : c.field === "bathMode" ? "bathroom " + v : v;
    return { start: /^Changed the selected room: /, must: [shows] };
  }
  return null;
}

// One generic run: a view, a selection state. Every control of the view is set to every option.
async function runGeneric(page, view, state) {
  const v = VIEW[view];
  // selection: made by a tap on the plan in the view that holds the item (a room is tapped in 3a, then the view is opened)
  if (state === "room") { await openState(page, base({ step: 3, sub: "3a" })); await tapPlan(page, TAP.room); await goTo(page, v.step, v.sub); }
  else {
    await openState(page, base({ step: v.step, sub: v.sub }), view === "5");   // step 5 results need a picture
    if (state === "stair" || state === "area") await tapPlan(page, TAP[state]);
  }
  let st = await saved(page);
  // the count-list boxes are shown only for the types in the plan (and re-read after each change, since a change can add or drop a type)
  const readCountNames = () => page.$$eval("#count-list label", ls => ls.map(l => (l.textContent || "").replace(/^\s*With\s+/i, "").replace(/\s+in the zone area\s*$/i, "").trim()))
    .then(ns => ns.map(n => COUNTABLE.find(t => t.toLowerCase() === n.toLowerCase())));
  let countNames = await readCountNames();
  if (state === "stair") expect(st.selArea && st.selArea.kind, "stair selected").toBe("stairs");
  if (state === "area") expect(st.selArea && st.selArea.kind, "area selected").toBe("outdoor");
  if (state === "room") expect(st.sel, "room selected").toBeTruthy();
  if (state === "none") expect(st.selArea, "nothing selected").toBeFalsy();

  const controls = CONTROLS.filter(c => c.view === view);
  for (const c of controls) {
    countNames = await readCountNames();
    // the options: radio values read from the page, checkboxes both ways, each count-list box both ways
    let steps = [];
    if (c.key === "count-list") {
      const n = await page.locator("#count-list input[type=checkbox]").count();
      for (let i = 0; i < n; i++) steps.push({ idx: i, want: false }, { idx: i, want: true });
    } else if (c.kind === "radio") {
      const vals = await page.evaluate(n => [...document.querySelectorAll(`input[name="${n}"]`)].map(i => i.value), c.key.slice(5));
      steps = vals.map(x => ({ idx: 0, want: x }));
    } else steps = [{ idx: 0, want: true }, { idx: 0, want: false }];

    for (const s of steps) {
      const label = `${c.key}${c.key === "count-list" ? "[" + s.idx + "]" : ""} = ${s.want}`;
      // a bathroom type is only shown when the room is a bathroom: turn the bathroom on first, as a user would
      if (c.pre === "bath") {
        const cur = await saved(page);
        if (cur.sel && !((cur.rooms || {})[cur.sel] || {}).bath) await page.locator("#bath-on").setChecked(true, { force: true });
      }
      st = await saved(page);
      countNames = await readCountNames();
      const selKind = st.selArea ? st.selArea.kind : (st.sel ? "room" : "none");
      const loc = c.key === "count-list" ? page.locator("#count-list input[type=checkbox]").nth(s.idx)
        : c.kind === "radio" ? page.locator(`input[name="${c.key.slice(5)}"][value="${s.want}"]`) : page.locator(c.key);
      // a room control has no room to act on until one is tapped: it must be disabled, not silently ignored
      if (c.cls === "room" && !st.sel) { expect(await loc.isDisabled(), label + " is disabled with no room selected").toBe(true); continue; }
      expect(await loc.isEnabled(), label + " is enabled").toBe(true);

      const msgSel = c.msg ? (c.cls === "room" ? "#room-msg" : "#struct-msg") : null;
      const msgBefore = msgSel ? await text(page, msgSel) : "";
      const before = st;
      const prev = await shown(page, c, s.idx);
      const changed = prev !== s.want;
      if (c.kind === "radio") await loc.check({ force: true });
      else await loc.setChecked(s.want, { force: true });

      // 1. the control shows what the user chose: it is not snapped back to another value
      expect(await shown(page, c, s.idx), label + ": shown as chosen").toBe(s.want);
      st = await saved(page);
      if (!changed) {
        // no change: nothing is saved, and the message is not replaced by a false "Changed" text
        expect(st, label + ": no change, nothing saved").toEqual(before);
        if (msgSel) expect(await text(page, msgSel), label + ": no change, same message").toBe(msgBefore);
        continue;
      }
      // 2. the saved state holds the chosen value on the item it belongs to, and nothing else moved
      if (c.cls === "stair" || c.cls === "area") {
        const own = c.cls === "stair" ? "stairs" : "outdoor";
        const other = c.cls === "stair" ? "outdoor" : "stairs";
        expect(st[other], label + ": the other kind is unchanged").toEqual(before[other]);
        if (selKind === (c.cls === "stair" ? "stairs" : "outdoor")) {
          // the selected item of this kind changed, and only that field
          const item = st[own][before.selArea.i];
          const field = c.field === "kind" ? item.kind : c.field === "dir" ? item.dir : c.field === "type" ? item.type : c.field === "spiral" ? !!item.spiral : !!item.covered;
          expect(field, label + ": the selected " + c.cls + " is changed").toEqual(s.want);
          expect(st[own].length, label + ": no item added").toBe(before[own].length);
        } else {
          // no selection, or a selection of the other kind: nothing is written to an item, and a cross-type selection is cleared
          expect(st[own], label + ": no item of this kind changed").toEqual(before[own]);
          expect(st.selArea, label + ": selection cleared").toBeFalsy();
        }
      } else if (c.cls === "room") {
        const key = before.sel;
        const others = o => { const r = Object.assign({}, o.rooms || {}); delete r[key]; return r; };
        expect(others(st), label + ": other rooms unchanged").toEqual(others(before));
        const r = (st.rooms || {})[key] || {};
        const got = c.field === "bath" ? !!r.bath : c.field === "bathMode" ? r.bathMode : r.type;
        expect(got, label + ": the selected room is changed").toEqual(s.want);
      } else if (c.cls === "flag") {
        expect(!!st[c.flag], label + ": saved").toBe(s.want);
      } else if (c.cls === "show") {
        expect(!!(st.show || {})[c.field], label + ": saved").toBe(s.want);
      } else if (c.cls === "layer") {
        expect(st.layer, label + ": saved").toBe(s.want);
      } else if (c.cls === "count") {
        // the what-counts tick is saved as left out when unticked. It has no message of its own: the counted line
        // shows the result, and that line is not asserted here (a stair inside a room is part of the room face).
        const t = countNames[s.idx];
        expect(!!(st.leaveOut || {})[t], label + ": saved as left out").toBe(!s.want);
      }
      // 3. the message names the change, and a change is reported only once it has really happened
      if (msgSel) {
        const e = expectMessage(c, selKind, s.want);
        expect(await text(page, msgSel), label + ": message").toMatch(e.start);
        for (const w of e.must || []) expect(await text(page, msgSel), label + ": message names " + w).toContain(w);
        for (const w of e.mustNot || []) expect(await text(page, msgSel), label + ": message does not say " + w).not.toContain(w);
      }
      // 4. every saved-backed control in this view shows its saved value (displayed == saved). The count list is
      // re-read first: this change may have added or dropped a type.
      countNames = await readCountNames();
      for (const o of controls) {
        if (o.key === "name:tool") continue;
        const n = o.key === "count-list" ? await page.locator("#count-list input[type=checkbox]").count() : 1;
        for (let i = 0; i < n; i++) {
          const want = savedValue(o, st, i, countNames);
          if (want === undefined) continue;
          expect(await shown(page, o, i), `${label}, then ${o.key}[${i}]: shown == saved`).toEqual(want);
        }
      }
    }
  }

  // 5. after a reload, every saved-backed control in the view shows what was saved (the persistence check)
  await page.reload();
  st = await saved(page);
  for (const o of controls) {
    if (o.key === "name:tool") continue;
    const n = o.key === "count-list" ? await page.locator("#count-list input[type=checkbox]").count() : 1;
    for (let i = 0; i < n; i++) {
      const want = savedValue(o, st, i, countNames);
      if (want === undefined) continue;
      expect(await shown(page, o, i), `after reload: ${o.key}[${i}] shown == saved`).toEqual(want);
    }
  }
}

for (const [w, h] of [[360, 740], [390, 844]]) {
  test.describe(`audit B8 ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    // ---- GENERIC: every control, every state it can be in ----
    for (const view of Object.keys(VIEW)) {
      for (const state of STATES[view]) {
        test(`GENERIC view ${view} with ${state} selected: every control shows and saves what was chosen, and the message names it`, async ({ page }) => {
          await runGeneric(page, view, state);
        });
      }
    }

    test("GENERIC coverage: every radio, checkbox and select in the page is in the table or excluded with a reason", async ({ page }) => {
      await openState(page, base({ step: 3, sub: "3a" }));
      const dom = await page.evaluate(() => [...new Set([...document.querySelectorAll("input[type=radio],input[type=checkbox],select")].map(e =>
        e.closest("#count-list") ? "count-list" : e.tagName === "SELECT" ? "#" + e.id : e.name ? "name:" + e.name : "#" + e.id))]);
      const mapped = new Set(CONTROLS.map(c => c.key));
      const excluded = new Set(Object.keys(EXCLUDED));
      expect(dom.filter(k => !mapped.has(k) && !excluded.has(k)), "controls the table does not cover").toEqual([]);
      expect([...mapped].filter(k => k !== "count-list" && !dom.includes(k)), "table entries that are not in the page").toEqual([]);
    });

    // ---- MJ-B8-1: the two cross-type cases ----
    test("MJ-B8-1: a stair control with an AREA selected keeps the radio, clears the selection, and sets the next stair", async ({ page }) => {
      await openState(page, base({ step: 3, sub: "3c", stairs: [] }));
      await tapPlan(page, TAP.area);
      expect((await saved(page)).selArea.kind).toBe("outdoor");
      await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
      await expect(page.locator('input[name="sk"][value="Lift"]')).toBeChecked();          // not snapped back to Stairs
      await expect(page.locator("#struct-msg")).toContainText("Selection cleared: the next stair will be Lift");
      let st = await saved(page);
      expect(st.selArea).toBeFalsy();
      expect(st.outdoor[0].type).toBe("Verandah");                                          // the area is not changed
      await dragOnPlan(page, 0.3, 0.75, 0.45, 0.9);                                         // draw the next stair
      st = await saved(page);
      expect(st.stairs.length).toBe(1);
      expect(st.stairs[0].kind).toBe("Lift");
    });

    test("MJ-B8-1: an area control with a STAIR selected keeps the radio, clears the selection, and sets the next area", async ({ page }) => {
      await openState(page, base({ step: 4, outdoor: [] }));
      await tapPlan(page, TAP.stair);
      expect((await saved(page)).selArea.kind).toBe("stairs");
      await page.locator('input[name="ot"][value="Shaft"]').check({ force: true });
      await expect(page.locator('input[name="ot"][value="Shaft"]')).toBeChecked();
      await expect(page.locator("#struct-msg")).toContainText("Selection cleared: the next area will be Shaft");
      let st = await saved(page);
      expect(st.selArea).toBeFalsy();
      expect(st.stairs[0].kind).toBe("Stairs");                                              // the stair is not changed
      await dragOnPlan(page, 0.3, 0.75, 0.45, 0.9);
      st = await saved(page);
      expect(st.outdoor.length).toBe(1);
      expect(st.outdoor[0].type).toBe("Shaft");
    });

    // ---- m-B8-1, m-B8-2 ----
    test("m-B8-1: tapping empty space clears the selection and its message", async ({ page }) => {
      await openState(page, base({ step: 3, sub: "3c" }));
      await tapPlan(page, TAP.stair);
      await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
      await expect(page.locator("#struct-msg")).toContainText("Changed the selected stair: Lift");
      await tapPlan(page, TAP.empty);
      await expect(page.locator("#struct-msg")).toHaveText("");
      await expect(page.locator("#struct-target")).toContainText("No area selected");
    });

    test("m-B8-2: a change that resets a confirmed step says 'Confirm step 4 again.'", async ({ page }) => {
      await openState(page, base({ step: 3, sub: "3c" }));
      await tapPlan(page, TAP.stair);
      await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
      await expect(page.locator("#struct-msg")).toContainText("Confirm step 4 again.");
      expect((await saved(page)).stairsOk).toBe(false);
    });

    test("a selection is kept only in the step it was made in: going to another step clears it", async ({ page }) => {
      await openState(page, base({ step: 4 }));
      await tapPlan(page, TAP.area);
      expect((await saved(page)).selArea.kind).toBe("outdoor");
      await goTo(page, 3, "3c");
      await expect(page.locator("#struct-target")).toContainText("No area selected");
      expect((await saved(page)).selArea).toBeFalsy();
    });

    // ---- A8 F1: Start over lists the what-counts choices, and undo restores them ----
    test("A8 F1: Start over names the what-counts choices it removes, and undo restores them", async ({ page }) => {
      await openState(page, base({ step: 4, leaveOut: Object.assign({}, A.DEFAULT_LEAVE_OUT, { Balcony: false, Stairs: true }) }));
      let question = "";
      page.once("dialog", async d => { question = d.message(); await d.accept(); });
      await page.locator("#start-over").click();
      await expect(page.locator("#intake-msg")).toContainText("Started again.");
      expect(question).toContain("what counts in the zone area (Balcony counted, Stairs left out)");
      await expect(page.locator("#intake-msg")).toContainText("Removed:");
      expect((await saved(page)).leaveOut).toEqual(A.DEFAULT_LEAVE_OUT);
      await page.locator("#undo2").click();
      const back = await saved(page);
      expect(back.leaveOut.Balcony).toBe(false);
      expect(back.leaveOut.Stairs).toBe(true);
    });

    // ---- A8 F2: removing the picture says which confirmed steps are now to be confirmed again ----
    test("A8 F2: removing the picture (keep walls) names the steps to confirm again", async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => { localStorage.clear(); });
      await page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase("sumv"); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
      await page.reload();
      await page.setInputFiles("#file", FIX);
      await expect(page.getByTestId("map-image")).toHaveCount(1, { timeout: 20000 });
      await page.evaluate(([k, s]) => { const cur = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(Object.assign(cur, s))); },
        [KEY, { step: 1, walls: WALLS, done: { 1: true, 2: true, 3: true, 4: true, 5: true }, wallsOk: true, roomsOk: true, bathsOk: true, stairsOk: true, outdoorOk: true }]);
      await page.reload();
      await page.locator("#remove-img").evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.locator("#remove-img").click();
      await page.locator("#rm-ok").click();
      await expect(page.locator("#intake-msg")).toContainText("Confirm again: steps 1, 2, 4, 5, 6.", { timeout: 15000 });
    });

    // ---- A8 F3: undo is lost on reload, and the page says so ----
    test("A8 F3: after a reload the page says undo is cleared, and offers undo again after a change", async ({ page }) => {
      await openState(page, base({ step: 3, sub: "3c" }));
      await expect(page.locator("#undo-note")).toHaveText("Undo was cleared by the reload: changes made before it cannot be undone.");
      await tapPlan(page, TAP.stair);
      await page.locator('input[name="sk"][value="Lift"]').check({ force: true });
      await expect(page.locator("#undo-note")).toHaveText("Undo works until you reload this page.");
    });
  });
}
