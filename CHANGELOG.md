## Unreleased (31 Dec 2026). Not deployed.
- The Apache-2.0 licence text of pdf.js is published with the app at vendor/PDFJS-LICENSE.txt (audit SUM-06).
- The automatic tests install exactly the locked versions (npm ci) and the Playwright version is pinned (audit SUM-12).
- No screen, wording or calculation change.

## 0.6.2 (28 Dec 2026). Not deployed.
- Back, Undo and Next are a bar fixed at the bottom of the screen on every step; on short screens or with large phone text it is no longer pushed out of view. The drawing gets shorter first, then the header scrolls (CHG-SUMV-20261228-003).

## 0.6.1 (28 Dec 2026). Not deployed.
- A very large picture kept for this visit only could make a work file that could not be opened again. The file now carries a smaller copy of the picture (CHG-SUMV-20261228-002).

## 0.6.0 (28 Dec 2026). Live in production 28 Dec 2026 (PR 21).
- Change CHG-SUMV-20261228-001. After the first visit the app opens without internet, and it can be added to the home screen.
- Online, the newest files are always used. When a newer version is ready, 'New version - Reload' is shown; the page is never reloaded by itself.
- After work is first saved, the app asks the browser not to clear it (a request only; the browser may refuse).
- Step 1: 'Save my work file' (the work and the plan picture in one file) and 'Open my work file'. Opening asks first when there is work, and Undo brings the earlier work back.
- No change to the drawing reader, the Vastu calculations or saved plans. Not tested on a real phone.

## 0.5.0 (27 Dec 2026). Live in production 27 Dec 2026 (PR 19).
- Fixes from the user test of 0.4.0 (CHG-SUMV-20261227-001).
- Room names and other words on a drawing, English or Hindi, are no longer read as walls (own code, on the phone). A word that touches a wall is still not separated from it.
- Result: 'Save picture', 'Save PDF', 'Print' and 'Share' (the phone's share sheet), all made on the device.
- 'Undo' brings the picture back after 'Start again', a new picture or removing the picture (until the page is reloaded).
- 'Outer wall: tap its corners' replaces the outer wall that was found, instead of adding a second one.
- Result screen: plain verdict and colour meanings, internal notes removed; 'Finish' waits for 'Centre is right'.
- Short phones (360 x 640): smaller header, room types in two rows of four. Lower controls on some steps still need 'More below'.
- Zone names: one set at a time and larger (8 main names on the North screen); 'Padas' larger and explained.
- Walls the app only suggested are no longer listed as walls you drew.
- Old messages cleared (large picture, cancelled outline, Undo, Balcony); a lift is labelled 'lift'.
- Ticking a room confirmation opens the next tab.
- Not tested on a real phone: camera, share sheet, printer, Safari.

## 0.4.0 (26 Dec 2026). Live in production 26 Dec 2026 (PR 17).
- Guided phone screen (CHG-SUMV-20261226-001). Six numbered steps are always listed (Upload, Walls, North, Rooms, Balcony, Result), with 'What to do now' in one sentence, and Back, Undo and Next. Done steps are ticked and can be tapped. A Next button that is off says why.
- Step 1: 'Option 1 - Take a photo of the drawing', 'Option 2 - Upload a PDF of the drawing', 'Option 3 - Upload an image of the drawing', each with an icon and a one-line hint.
- A chosen file is shown first: 'Use this' or 'Choose another'. Wrong, empty or unopenable files are explained in plain words.
- 'Photo not clear. Please retake.' for blurry, very dark, very faint or strongly turned pictures, checked on the phone only; 'Retake' or 'Use it anyway'.
- 'Try with a sample drawing': a practice drawing made in code, labelled as a sample.
- 'Start again' is a button (with a confirm) in place of the menu. One colour palette, system font, buttons at least 56 px.
- The mark under the upload buttons is removed (owner order, replacing the earlier order to keep it).
- On each step the controls named in 'What to do now' are on screen without scrolling at 360 x 740; the plan is made shorter where needed. Direction names on the chakra are drawn above the walls.
- The drawing reader, the Vastu calculations and saved plans are unchanged.

## 0.3.3 (25 Dec 2026). Live in production 25 Dec 2026 (PR 15).
- Safe-area spacing (CHG-SUMV-20261225-001): the page sets `viewport-fit=cover`, keeps the app, the save warning and the straighten screen clear of the areas a phone reports as covered, and uses the visible screen height.
- A report said the bottom buttons and 'All rooms confirmed' sat under an Android navigation bar. This was not reproduced: on a OnePlus phone (Chrome, 3-button navigation) the old version had a bottom inset of 0 and nothing was covered. So this change is not known to fix that report.
- Tested only in Chromium with emulated insets.

## 0.3.2 (25 Dec 2026). Deployed to production.
- Production: https://sumeet-vastu.pages.dev, `version.json` checked 25 Dec 2026: 0.3.2, commit f5f4269, channel "production". Deploy id (from the register): b4e00267-210f-4ef9-9253-af09d0c28529; rollback: e5dfa5fb-56c9-40f1-84ea-024ba952eeaf.
- Step 2 no longer shows an automatic room count while suggested walls are unchecked (hand sketches gave counts such as 62 and 25). It is shown after the walls are ticked as matching the plan.
- Better automatic reading of a plan picture: photo shadows and faint grid paper are ignored, sheet frames and stray groups are dropped, and the outer outline is found and added as outer walls.
- Step 2: "Outer wall: tap its corners" draws the outline from tapped corners, for a picture where it was not found.
- `scoring/` measures outline and wall accuracy against private truth files.
- `npm run build:production` writes channel "production" into `version.json`; `npm run build` still writes "preview".
- The home page (Add plan) shows the mark १३९.
- docs/GO-LIVE.md refreshed to 0.3.1.
- Room type and bathrooms are not read from the plan picture; they are still set by hand.

## 0.3.1 (24 Dec 2026): phone audit of 0.3.0. Deployed to production.
- Production: https://sumeet-vastu.pages.dev, deploy 08b89abf-22bb-48c5-9718-89527f7a9cd9, commit 34c58a9. It carries the earlier 0.2.x and 0.3.0 changes below; their "Not deployed" headings record the state when each was written.
- The phone viewport test was run on the preview site, not on production. `version.json` on production shows channel "preview".
- A tilted plan is levelled before the walls are read, and suggested wall ends are joined to the walls they nearly meet, so rooms close.
- Step 2 says how many rooms the walls make and how many ends do not join.
- When closed rooms cover less than 60% of the space the walls span, a warning is shown and 'All rooms confirmed' waits for 'Yes, continue anyway'. Saved confirmed plans stay confirmed. Red end dots now also show for dashed walls in step 2.
- Adding, moving or removing a wall no longer turns accepted walls back into dashed suggestions.
- A swipe down no longer reloads the page. 'Bigger panel' button; choices in two columns; shorter labels.
- Start over menu closes; room type shown in full; a colour key for the chakra.

## 0.3.0 (24 Dec 2026): new screens. Not deployed.
- First screen: three large buttons (Take a photo, Upload PDF, Upload image).
- A photo can be made straight by tapping its four corners (offered after the camera; can be skipped).
- Walls: suggestions are dashed until kept. Add, move (end or whole wall) and remove by finger, with a magnifier and snapping. A finger now lands where it touches when the plan area is not square.
- New chakra screen after the walls: 16-zone watermark under 12-zone under the walls, both ticked by default; photo hidden unless 'Show photo' is ticked, then faint.
- North: pick from a list or turn with big buttons. The drawing turns; the chakras stay. The rotation slider and chakra rotation are removed. Calculations are unchanged.
- After the audit of PR 7: 'Make photo straight' asks before removing anything confirmed or made and names it, clears the scale, keeps the removed list and save warnings, and Undo brings back the work and the old photo (until a reload). Dented corner taps and zero-length walls are refused. CI uploads phone screenshots.
- Screens: a 'More below' bar when the panel scrolls; step 1 says the plan is added and shrinks the upload buttons; the chart names every zone and marks its axis (share of house until the scale is set, no 'plan units'); clearer chakra names; 'Show photo' in the title row and visible on the chakra; one Undo on step 2; larger room numbers.
- Older saved plans open. Equal chakra turns become a drawing turn (same areas); unequal ones are kept until the user presses 'Put chakras straight'.

## 0.2.14 (24 Dec 2026). Not deployed.
- Minor left from the PR 5 audit: when step 1 or step 2 is not confirmed, or 'Walls match my plan' is unticked, no later step stays done.
- Requirement 8: the selected stair, lift, balcony or other area can now be moved by dragging inside it (before, a drag there drew a second one).
- Requirement 15: the common area (green in both, red in both, conflict) is now shaded on the plan, and its three switches change what is shaded (before, they changed nothing). 'Common' without both chakras now says what to tick.
- Tests: invalidate.test.js, zonearea.test.js, e2e/journey.spec.js (the whole user journey).
- Docs: docs/GO-LIVE.md (plan only); README preview address corrected.

## 0.2.13 (23 Dec 2026): 21 Dec audit finding SUM-01 (point AUD-SUM-01, owner decision D-02). Not deployed.
- A new or changed stair or outdoor area, or a removed 'All rooms', 'Bathrooms' or 'Stairs' tick, now takes the done mark off that step and every later step. Before, step 5 still drew charts and said 'Results confirmed.' while the unconfirmed rooms, stairs or areas were left out. Drawing a new stair or area now also says 'Confirm step N again.' Saved states with a stale done mark are corrected when opened.
- After its audit: when an earlier step is not done, no later step stays done, and the page goes back to the first unconfirmed step (also after Undo). With nothing drawn, step 5 stays, 'Done' is off and the reason is shown.
- Tests: invalidate.test.js (SUM-01), e2e/audit-sum01.spec.js.

## 0.2.12 (17 Dec 2026): audit B8 and A8 rounds (the class: a control and the item it changes)
- B8 MJ-B8-1 (fixed, the cross-type case): a stair control never touches a selected area, and an area control never touches a selected stair. With the other kind selected, the selection is cleared and the control sets the next item drawn, and the message says so ('Selection cleared: the next stair will be Lift, going up.'). The radio stays as the user chose it (before, it snapped back and the message named the wrong item). Tests: e2e audit-b8 'MJ-B8-1' (both cross-type cases, 360x740 and 390x844).
- B8 selection: a selection belongs to the step and sub-step it was made in; leaving them clears it (before, a selection made in step 4 could be changed from step 3c).
- B8 m-B8-1: tapping empty space clears the selection and its message.
- B8 m-B8-2: a change that resets a confirmed step says 'Confirm step N again.'
- B8: a control that does not change the item (no real change) saves nothing and does not print 'Changed the selected ...'.
- B8: room type and bathroom choices say which room changed ('Changed the selected room: ...'); the room message is shown on both 3a and 3b.
- A8 F1 (fixed, the class): the what-counts choices (Balcony, Verandah, Stairs, Shaft, Lift and the rest) are user-made state in the invalidate.js table. Start over's question names each changed choice ('what counts in the zone area (Balcony counted, Stairs left out)'), its message says 'Started over. Removed: ...', and undo restores them. Test: e2e audit-b8 'A8 F1', unit invalidate.test.js.
- A8 F2: removing the picture (keep walls) says 'Confirm again: steps ...' for the steps it un-confirmed.
- A8 F3: undo history is not saved: after a reload the page says 'Undo was cleared by the reload', and says undo works until a reload while it is offered.
- A8 F4 (note only): the angled T-junction false alarm (0.45 units off a diagonal wall) is not changed in 0.2.12; the owner decides.
- GENERIC test (e2e audit-b8): every radio, checkbox and select in the page, set in each selection state (nothing, stair, area, room) in the view it belongs to: the value shown is the value saved (also after a reload), and the message names the item that changed. A coverage test fails when a control is in neither the table nor the excluded list.
- Known limits (not changed in 0.2.12):
  - A junction-to-junction gap (a missing wall between two T junctions) is silent; the step 3 text discloses it and asks the user to check the room count (accepted by the owner, audit A4).
  - The /404 page is served with HTTP 200 on the live preview (soft 200, known since 0.2.9).
  - The generic test does not drive the large-picture question (big), the nested-loop answer (nest) or the open-walls tick (open-ok); the picture and PDF questions (replace, rm, pdf-page) are driven by their own tests, not by the display check. The what-counts ticks have no message of their own (the counted line shows the result).
  - Undo is kept in memory for the visit only (A8 F3).
- Version labels: VERSION, package.json, README, index.html title and header, and every file header read 0.2.12.

## 0.2.11 (17 Dec 2026): audit B7 and A7 rounds
- A7 (1) Start over: the confirm text lists what it removes, generated from the table; the start is undoable (it is recorded before it runs).
- A7 (2) Remove everything: the message lists what was removed ('Removed: ...').
- A7 (3) Undo: snapshots every user-made item and confirmation (walls, rooms, holes, stairs, outdoor areas, what-counts choices, scale, rotation, moved centre, selection, confirmations). The picture is not restored by undo: it is deleted or replaced, and undo says so ('The picture cannot be undone').
- Tests: e2e audit-a7 (remove everything, start over, a restarting picture): the removed items equal the listed items; undo restores what it cleared.
- B7 MJ-B7-1 (fixed, and the sweep): the stair and area controls (Stairs or Lift, direction, spiral, area type, covered) apply to the selected stair or area. A drawn stair or area is selected, so the controls change it at once with a message ('Changed the selected stair/area ...'). A tap on a drawn area selects it; a tap on empty space clears the selection, and then the controls set the next area drawn (the label says so). The room controls already applied to the selected room; the what-counts checkboxes apply at once; the rotation, scale and centre controls apply at once. Test: e2e audit-b7 (every stair option and every area option, set after drawing, and Covered).
- B7 m-B7-1: on the white sheet Done is off with 'Results need a plan picture' and no 'Results confirmed.' text.
- B7 m-B7-2: step 5 with no walls says 'No walls drawn. Results are not meaningful yet.'
- B7 m-B7-3: the /undefined request on refresh came from drawing the picture before it was restored; the picture is drawn only when its data is there. Test: a refresh with a saved picture requests no /undefined.
- Limit: the 1366 px desktop view shows the 'open on a phone' note (the app is for a phone or a 360 to 480 px side pane), so the tests run at 360 and 390 px.

## 0.2.10 (17 Dec 2026): audit A6 and B6 rounds (the class: what a change removes; the step 3 and step 5 gates)
- B6 MJ-B6-1 (fixed): with open walls and no closed room, step 3 says 'No closed room yet. Draw the walls so that they close.' and does not offer the intended tick.
- B6 MJ-B6-2 (fixed by stating it): without a picture, step 5 says 'Results need a plan picture. Add one in step 1.' and turns the chips off. Results are not drawn from traced walls alone (a choice, not a bug fix).
- B6 minors: the Cancel on the PDF page question puts the page back; step 5 confirm says 'Results confirmed.'; the thumbnail is set only when the picture is there; after a refresh a PDF says 'Pick the PDF again to change pages.'; the element legend says which zones have no element; README version.
- A6 MJ-A6-1 (fixed, and the class): one source of truth for user-made state and for what each trigger removes (invalidate.js: ITEMS, TRIGGERS). A new picture or a PDF page change asks before it removes anything the user drew (stairs, outdoor areas, room types, walls), even when there are no walls. The question lists exactly the removed items, generated from the table; if nothing user-made exists, there is no question. The message after a restart says 'Removed: ...'.
- Tests: a generic test runs every trigger on a state where every item exists, and asserts that the cleared items equal the listed items, the kept items are unchanged, and every item is covered by the table. e2e audit-a6 (fails on 0.2.9).
- Limits: the zone-area and what-counts choices are kept by a picture change; scale is kept (a changed picture size may need a new scale: not warned).

## 0.2.9 (17 Dec 2026): audit B5 round
- B5 MJ-B5-1 (fixed): a PDF page change with walls asks 'Keep my walls' or 'Start the walls again', the same question as a new picture. Test: e2e audit-b5 (fails on 0.2.8).
- Sweep of other inputs that can replace traced walls: a new picture (asks since 0.2.8), a PDF page (fixed now), the remove-picture choices (explicit), start over (explicit). Rotation, scale and the zone choices do not change walls.
- Minors: the 'start again' message with no walls read says 'No walls found' and 'Your earlier walls were removed'; the replace legend no longer names a picture; the gate message names the real control 'These open walls are intended'; the step 3 help says the app does not check a junction gap automatically; CI checks that dist/version.json names the checked-out commit.
- Still open: /404 soft 200 on the live preview; line endings are mixed in the repo (not normalised).

## 0.2.8 (17 Dec 2026): audit B4 and A4 rounds
- A4 MAJOR-1 (false alarms, fixed): the 'missing branch' ray test is removed. Closed plans with T stops, room corners and L rooms are no longer flagged. Tests: 300 grid plans and 300 T-stop/L plans, 0 false alarms.
- A4 MAJOR-2 (silent loss between two T junctions, NOT FIXED; measured as 262 of 1200 injected gaps, all of them between two junctions, silent): a missing wall between two junctions has the same wall graph as a real room corner or an L-shaped room, so geometry alone cannot tell them apart. With the false-alarm fix, the auditor's harness finds 262 of 1200 injected junction-to-junction gaps silent (the earlier rule found more but flagged 738 of 800 closed plans). Mitigation: step 3 now tells the user to check the room numbers, and 'All rooms confirmed' is the user's check. OWNER DECISION NEEDED: (a) keep this and accept the user check, or (b) flag every junction-to-junction candidate as a suggestion that the user must dismiss (more false alarms on L and T plans).
- B4 MJ-B4-1 (fixed): see below.
- B4 MJ-B4-1: after 'Keep my traced walls', a new picture asks what to keep (default: keep). Keep adds the picture under the traced walls; start again says the earlier walls were replaced. The message says which happened. Test: e2e audit-b4 (fails on 0.2.7).
- B4 minors: README and build comments show the real version and file counts; MESSAGES.md header 0.2.8; the Skip help names only real controls (Undo); a reason is shown when Confirm is disabled (confirm-why); the IndexedDB fallback shrink is announced; Playwright never reuses a foreign server on the port.
- The /404 soft-200 is still open on the live preview (the earlier claim was wrong; corrected here).
- CI does not yet assert that the served version.json commit equals the pushed SHA (m-B4-4), open.

## 0.2.7 (17 Dec 2026): audit A3 M2 (leaks) and the B3 Majors and minors, with tests
- A3 M2 leaks, graph level: a missing wall piece between two nodes on the same face (a T junction or a crossing whose branch is missing) is reported as a red dashed leak with red end markers. A wall branch that stops at a node with its line continuing is cast to the first wall it would hit; a hit within 1000 units is a leak. Gaps block 'All rooms confirmed' unless 'These open walls are intended' is ticked. Tests: 300 random grid leaks, every one reported, 0 silent losses; 300 closed grid plans, 0 false alarms (fixed seeds). Limit: an L-shaped single room is reported as a possible leak (its concave corner looks like a missing wall); the user confirms it.
- B3 MJ-B3-1..4 and minors: in 0.2.6 head cbde335 (see the 0.2.6 entry); CI tests the built dist/ locally; no live URL default.
- Tests: 88 unit, Playwright including audit-m2.spec.js.

## 0.2.6 (17 Dec 2026): audit A3 and B3 rounds
- B3 MJ-B3-1: walls are drawn and editable on a white sheet when there is no picture (after 'keep my walls').
- B3 MJ-B3-2: a new picture asks 'Keep my walls and rooms' or 'Start the walls again'; a size or shape change warns that walls may not line up. Every change (remove, replace, start over, wall edit, map turn) goes through one table, invalidate.js, with table-driven tests.
- B3 MJ-B3-3: scale mode works only in step 2, has 'Cancel scale', and ends when the step changes; a room tap in step 3 works.
- B3 MJ-B3-4: CI builds dist/ from the pushed commit and tests it locally; no spec defaults to the live preview.
- B3 minors: docs and version labels fixed; an empty read error gets a sentence; 'Skip' is disabled while areas are drawn; the selected-room text has no invented unit; /404 answers with 404 status (_redirects) was claimed but NOT verified: the live /404 returns 200 (audit B4 m-B4-2).
- Not done from B3: common-area Green/Red/Conflict toggles do nothing (m-B3-2); pada labels and map labels below 14 px (m-B3-15); the rest of the 20 minors as listed in the audit.

## 0.2.6 (17 Dec 2026): audit A3 round
- A3 M1 nesting: by polygon containment (every corner inside or on the parent, the centre strictly inside, and no shared edge with the parent: Vastu Draw's group guard). A room touching its parent wall is not nested. Tests: closed loop nested; U room touching the wall not nested; corner-only touch nested.
- A3 M2 leaks: NOT DONE in this round. Only wall ends that do not meet another wall (degree-1 ends) are reported. A leak between two T junctions is still not reported. Follow-up needed.
- A3 M3 concentric loops: each loop has its own key (a key from the polygon, not the centroid), so a Hole answer applies to one loop only. Tests: three concentric loops, three keys.
- A3 minors: a layer turn keeps 'Centre is right' (only a map turn, a wall change or a counted-set change drops it); snapping is by distance, not by a rounding grid (a gap under 0.001 closes at all sizes tested); feet-inches with 12 or more inches is refused; a pending slider save is flushed on pagehide and when the page is hidden; a tap picks the smallest room under the finger (a loop, not its parent).
- Browser test for the nested-loop answer (Hole, per loop) added: e2e/audit-a3.spec.js.
- Tests: see the entry for 0.2.6 counts.

## 0.2.5 (17 Dec 2026): audit B2 round (MJ1 to MJ6) and audit A2 round
- A2 M1 room centre: the AREA centroid (signed-area formula, as Vastu Draw), not the vertex mean. Test: the L room is (166.67, 233.33).
- A2 M2 open walls: open wall ends are drawn as red markers; the message 'These walls do not close a room: close the gap or confirm that this is an outdoor area' shows; 'All rooms confirmed' is disabled while there are no rooms, or while walls are open unless 'These open walls are intended' is ticked. Walls read from a picture are snapped at pixel precision (within 4 plan units), so a closed room in the picture closes.
- A2 M3 closed loop inside a room: 'Separate room' (default, counted once) or 'Hole' (not counted; subtracted). Test: 120000 and 110000, never 130000.
- A2 M4 map turn: the centre is un-confirmed when the rotation changes (the signature includes the rotation); the rotation refreshes the view. Playwright test.
- A2 M5 saves: the picture is never in the saved payload; slider moves save 200 ms after they stop.
- A2 minors: a visit-only picture says on the next visit that it is gone; bar summaries and common totals show sq ft once the scale is set; feet read as feet-inches, fractions, inches, or refused (area.js parseFeet); a structure belongs to the room with its first corner (Vastu Draw).
- Tests: 67 unit; Playwright 40 (both sizes), including audit-a2.spec.js.
- Limits: a stub that does not reach a wall still counts as an open end until the user confirms it as intended.
- Earlier in this round: B2 items (MJ1 to MJ6), see below.
- MJ1 removing the picture deletes the IndexedDB record; the delete is read back before the message. Start over deletes it too.
- MJ2 an oversize picture is asked about: default 'Shrink to fit (2000 px)', or 'Keep for this visit only'; the message says what was done. docs/MESSAGES.md matches the code (messages.test.js checks both ways).
- MJ3 PDF page change is in try/catch; a page that cannot be shown says so; the page picker is hidden for photos. Test: 3-page PDF, page 3 corrupt.
- MJ4 'Remove everything' resets rooms, bathrooms, stairs, outdoor areas and their confirmations, and steps 3 and 4.
- MJ5 CI: picture-load assertions have an explicit 20 s timeout. The cause of the PR-run failure is not confirmed (CI logs are not reachable from here); see the report.
- MJ6 build writes the commit into version.json; the preview is deployed from a clean build of the pushed head.
- Tests: 52 unit; Playwright incl. audit-b2 spec (each fails before the fix and passes after).

## 0.2.4 (17 Dec 2026): audit A1 items (map rotation, inside-room rule, exact rooms, IndexedDB picture)
- A1 M1 map rotation: the MAP turns; every zone area, the centre, the bars and the common area are computed from the rotated polygons (zonearea.js rotPt). Test: a 90-degree map turn moves the 16 zone areas by four zones.
- A1 M2 inside a room: an item inside a room is not added again; leaving it out subtracts its area from the room (Vastu Draw weights, area.js). Tests use Vastu Draw's courtyard fixture (150000 and the centre formula) and a 1600-unit stair (160000 counted, 158400 left out).
- A1 M3 exact rooms: rooms.js builds the room polygons from the wall graph (planar faces), so areas are exact polygon areas (no 4-unit grid). Tests: rectangle, inner wall, crossing walls, L shape, thick wall, open wall.
- A1 M4 PDF page change: keeps the File object in memory (fixed in the B1 round; tested).
- A1 M5 refresh: the picture is stored in IndexedDB (not localStorage). Walls and progress stay in localStorage. If the browser refuses storage, a shrunk copy is tried, then the message says so in this session.
- A1 M6 undo: the picture is never in an undo snapshot.
- A1 M7 capture: 'Choose image or PDF' has no capture; 'Take a photo' has it (fixed in the B1 round; tested).
- A1 M8 requirement 8 (objects): recorded as 'walls, rooms, stairs and outdoor areas are movable and editable; objects deferred to a later release (owner, 17 Dec 2026).' Objects are not built.
- B1 round: M1 checked saves and docs/MESSAGES.md; M2 oversize image; M3 PDF; M4 two inputs; M5 build, .assetsignore, stray config removed; minors (version.json, 404, _headers, CI, NE legend, 25 MB cap, README storage key).
- Tests: 49 unit (incl. structural, rooms, zone-area fixtures), 24 Playwright (360x740 and 390x844).
- Units: plan units until the scale is set (feet with the scale).
- Known limits: a wall island inside a room keeps its outer outline; a thin wall gap appears as its own numbered room.

## 0.2.3 earlier notes (B1 round)
- M1 save: one save() returns true/false; every success message goes through sayAfterSave; a failed save shows an honest banner and message. docs/MESSAGES.md lists every message. Structural test: setItem only inside save().
- M2 oversize image: asked in the session (keep for this visit only, or shrink to 2000 px JPEG 0.85). No silent drop.
- M3 PDF page change: keeps the File object in memory; page 2 works.
- M4 two inputs: 'Choose image or PDF' (no capture) and 'Take a photo' (camera).
- M5: wrangler.jsonc.disabled removed; complete .assetsignore; scripts/build.js copies only the app files into dist/; dist/ is ignored; deploy command documented.
- Minors: version 0.2.3 in every header, README, CHANGELOG, package.json, VERSION and the PR; version.json; real 404 page; _headers (CSP and security headers); NE 'owner to confirm' shown in the legend; 25 MB input cap; localStorage key documented; CI workflow added.
- Tests: see the top entry for the counts of the last run.

## 0.2.2 (17 Dec 2026): scale, centre marker, Vastu Draw centre rule
- Scale (step 2): tap two corners of one wall, type its real length in feet (15.2 or 15'2). Sets perFt and 'measured', as in Vastu Draw. Until set, areas show as plan units with the hint 'Set the scale to see sq ft'. Zone percentages and chakra bars do not depend on the scale.
- Centre tolerance: perFt * 0.05 (0.05 ft) when the scale is set; 0.25 percent of the plan diagonal when it is not (area.js centreTolerance; unit tested both ways).
- Centre marker is draggable (44 px hit area). A drag sets a manual centre, shows 'Centre moved by N', clears 'Centre is right'. 'Back to centre of gravity' restores the computed centre.
- Tests: 34 unit tests pass; 16 Playwright tests pass at 360x740 and 390x844.
- Note: Vastu Draw commit 3b91503 has no draggable centre and no anchor panel. Its 'anchor' field is a number input. The draggable marker here is new, not ported.

## 0.2.1 (17 Dec 2026): what counts in the zone area, centre of gravity (from Vastu Draw)
- area.js (shared with the P10 Vastu Draw session): COUNTABLE list, DEFAULT_LEAVE_OUT (Balcony, Terrace, Open area, Garage, Verandah NOT counted; Courtyard, Stairs, Shaft, Lift counted), gravity() and centreMoved(). Ported from Vastu Draw commit 3b91503 (engine.js gravity, weight, centreMoved; app.js leave-out and centre rules).
- Step 3c: Stairs or Lift. Step 4: Verandah, Balcony, Terrace, Courtyard, Shaft, Garage, Open area ('What is this area?').
- One 'With X in the zone area' checkbox per type that exists in the plan, with Vastu Draw defaults. A live 'Counted area ... not counted ...' line.
- Centre = centre of gravity of the counted rooms and types. 'Centre is right' checkbox; confirmation drops when walls or the counted set change; a note when the centre moved.
- Tests: area.test.js (defaults equal Vastu Draw; gravity and centreMoved fixtures copied from Vastu Draw engine.test.js and edit.test.js); 32 unit tests and 14 Playwright tests pass.
- Open: units are plan units (no scale in this build); centreMoved tolerance is 0.05 plan units (Vastu Draw uses 0.05 ft-scaled); no draggable centre marker in this version.

## 0.2.0 (17 Dec 2026): one screen, five steps, finger tracing, rooms, stairs, balcony
- ONE SCREEN: map always pinned (40 percent); one step at a time in the bottom sheet; header with five step dots (done, current, locked) and the step name.
- Step 1 Add plan: photo, image or PDF page. Remove plan image (keep traced walls, or remove everything), x on the thumbnail, Start over in the menu.
- Step 2 Trace walls: finger trace (snaps to existing corners), Move end, Erase, Undo; suggested walls dashed until 'Walls match my plan' and Confirm walls.
- Step 3 Rooms (cells from the walls, numbered; type radio), Bathrooms (checkbox, Attached / Common), Stairs (drag a rectangle; Up / Down / Both; Spiral).
- Step 4 Balcony and verandah: drag outside the walls; type radio; Covered; 'Count it in the zone area' OFF by default; Skip.
- Step 5 Chakras and results: 16-zone, 12-zone, Common, Padas; Map / 16 / 12 rotation; bar charts; element ring.
- Auto-save to localStorage; a refresh restores step and walls. A plan image too large to store is dropped with a note.
- Unit tests: 23 (cell detection from walls added). Playwright: 12 pass at 360x740 and 390x844.
- NOT built in this version: two-finger pan and zoom; Undo history does not survive a refresh; the outdoor-area toggle has no Playwright test yet.

## 0.1.5 (17 Dec 2026): element ring, pada ring, legend
- Element ring: thin outer band per zone on the 16-zone chakra (blue hatched = water, light green = air, light red = fire, yellow = earth). Element data in zones.js, read from the owner image; owner to confirm.
- Padas: optional 32-pada ring (N1..W8), off by default, only when the pinned plan is at least 300 px wide.
- Legend: 'Ring = element, bars = above/below average'. Element chip beside each zone name in the bar list.
- Tests: element counts (3 blue, 3 green, 2 red, 2 yellow, 6 null); the 12-zone table has no colours.

## 0.1.4 (17 Dec 2026): compact bar, 30% plan, readable handles and charts
- Pinned bottom bar compact (about 110 px): one row of three chips (16-zone, 12-zone, Common) and one rotation row: a Map / 16 / 12 switch choosing which layer the single slider turns.
- Plan pinned at 30 percent of the viewport height.
- Wall handles: visible dot about 10 px, 44 px hit area. Thinner red walls; image clearly visible.
- Chakra overlays: lighter strokes and zone labels at the outer edge.
- Playwright: 18 of 18 pass against a local build at 360x740, 390x844 and 480x800 (sticky plan, bottom bar height, image, add-object absence, chakra toggles, bar charts, no horizontal overflow). Laptop width not in the spec.
- Chakras stay north up; the Map slider turns only the map layer.

## 0.1.3 (17 Dec 2026): map layer visible, inner walls, PDF intake, objects hidden, one-page layout
- One page: sticky plan at top (38 vh), scrolling steps and charts in the middle, pinned chakra checkboxes and rotation sliders at the bottom.
- Designed for 360, 390 and 480 px side panes; centred column max 480 px on laptops. Touch targets 44 px; text 14 px minimum.
- Bar lists give zone, share and colour as symbol plus word (green up, red down, grey circle).
- Chakra overlays stay north up; the Map slider turns the map layer only (decision kept from 0.1.1).
- Playwright spec covers sticky plan, bottom bar, image, add-object absence, chakra toggles and widths 360/390/480 (not run in this session).
- Uploaded image is the MAP LAYER (shown under the walls); map rotation turns image + walls together; north stays up for chakras.
- Inner walls traced (own detector, detect.js): long dark horizontal and vertical runs, merged. Walls are draggable.
- PDF: page 1 rendered with pdf.js (vendored in vendor/, no CDN); page picker when more than one page.
- Thumbnail and caption with the file name and wall count.
- "Add object" HIDDEN (objects are a later release).
- Unit tests: detector (4) added. Playwright mobile test written (e2e/mobile.spec.js) and NOT run in this session.
- Not checked: EXIF orientation on a real phone photo (uses createImageBitmap from-image); needs a device test.

## 0.1.2 (17 Dec 2026): 12-zone offsets confirmed by owner; inferred marker removed

# Changelog: Sumeet Vastu Project (SUMV)

## 0.1.1 (17 Dec 2026), owner spec for requirements 10 to 17
- 16-zone table from the owner's sheet (NE..NNE, 22.5 degrees, each centred on its direction).
- 12-zone table (30 degrees, centred on N, N-NE, ..., N-NW). Owner confirmed 17 Dec 2026.
- Area per zone by exact polygon-wedge clipping (not pixel counting).
- Rules: AVG = total/n, UPPER = (AVG+MAX)/2, LOWER = (AVG+MIN)/2. GREEN > UPPER, RED < LOWER, strict. Borderline within 1%.
- Bar charts per chakra with UPPER and LOWER lines, % share, borderline marker.
- Centre marker movable; default is plan centroid (brahmasthan rule to confirm).
- Map and layer rotation recompute the areas live. North fixed up.
- Common area (req 15): green-in-both, red-in-both, conflict; each toggleable.
- Unit tests include the owner sample (total 272629, AVG 17039.3, UPPER 28282.2, LOWER 9077.2).

## 0.1.0 (17 Dec 2026)
- Stage 1 build; 12-zone placeholder (replaced in 0.1.1).
- B7 MJ-B7-1 (fixed, and the sweep): the stair and area controls (Stairs or Lift, direction, spiral, area type, covered) apply to the selected stair or area. A drawn stair or area is selected, so the controls change it at once with a message ('Changed the selected stair/area ...'). A tap on a drawn area selects it; a tap on empty space clears the selection, and then the controls set the next area drawn (the label says so). The room controls already applied to the selected room; the what-counts checkboxes apply at once; the rotation, scale and centre controls apply at once. Test: e2e audit-b7 (every stair option and every area option, set after drawing, and Covered).
- B7 m-B7-1: on the white sheet Done is off with 'Results need a plan picture' and no 'Results confirmed.' text.
- B7 m-B7-2: step 5 with no walls says 'No walls drawn. Results are not meaningful yet.'
- B7 m-B7-3: the /undefined request on refresh came from drawing the picture before it was restored; the picture is drawn only when its data is there. Test: a refresh with a saved picture requests no /undefined.
- Limit: the 1366 px desktop view shows the 'open on a phone' note (the app is for a phone or a 360 to 480 px side pane), so the tests run at 360 and 390 px.

## 0.2.10 (17 Dec 2026): audit A6 and B6 rounds (the class: what a change removes; the step 3 and step 5 gates)
- B6 MJ-B6-1 (fixed): with open walls and no closed room, step 3 says 'No closed room yet. Draw the walls so that they close.' and does not offer the intended tick.
- B6 MJ-B6-2 (fixed by stating it): without a picture, step 5 says 'Results need a plan picture. Add one in step 1.' and turns the chips off. Results are not drawn from traced walls alone (a choice, not a bug fix).
- B6 minors: the Cancel on the PDF page question puts the page back; step 5 confirm says 'Results confirmed.'; the thumbnail is set only when the picture is there; after a refresh a PDF says 'Pick the PDF again to change pages.'; the element legend says which zones have no element; README version.
- A6 MJ-A6-1 (fixed, and the class): one source of truth for user-made state and for what each trigger removes (invalidate.js: ITEMS, TRIGGERS). A new picture or a PDF page change asks before it removes anything the user drew (stairs, outdoor areas, room types, walls), even when there are no walls. The question lists exactly the removed items, generated from the table; if nothing user-made exists, there is no question. The message after a restart says 'Removed: ...'.
- Tests: a generic test runs every trigger on a state where every item exists, and asserts that the cleared items equal the listed items, the kept items are unchanged, and every item is covered by the table. e2e audit-a6 (fails on 0.2.9).
- Limits: the zone-area and what-counts choices are kept by a picture change; scale is kept (a changed picture size may need a new scale: not warned).

## 0.2.9 (17 Dec 2026): audit B5 round
- B5 MJ-B5-1 (fixed): a PDF page change with walls asks 'Keep my walls' or 'Start the walls again', the same question as a new picture. Test: e2e audit-b5 (fails on 0.2.8).
- Sweep of other inputs that can replace traced walls: a new picture (asks since 0.2.8), a PDF page (fixed now), the remove-picture choices (explicit), start over (explicit). Rotation, scale and the zone choices do not change walls.
- Minors: the 'start again' message with no walls read says 'No walls found' and 'Your earlier walls were removed'; the replace legend no longer names a picture; the gate message names the real control 'These open walls are intended'; the step 3 help says the app does not check a junction gap automatically; CI checks that dist/version.json names the checked-out commit.
- Still open: /404 soft 200 on the live preview; line endings are mixed in the repo (not normalised).

## 0.2.8 (17 Dec 2026): audit B4 and A4 rounds
- A4 MAJOR-1 (false alarms, fixed): the 'missing branch' ray test is removed. Closed plans with T stops, room corners and L rooms are no longer flagged. Tests: 300 grid plans and 300 T-stop/L plans, 0 false alarms.
- A4 MAJOR-2 (silent loss between two T junctions, NOT FIXED; measured as 262 of 1200 injected gaps, all of them between two junctions, silent): a missing wall between two junctions has the same wall graph as a real room corner or an L-shaped room, so geometry alone cannot tell them apart. With the false-alarm fix, the auditor's harness finds 262 of 1200 injected junction-to-junction gaps silent (the earlier rule found more but flagged 738 of 800 closed plans). Mitigation: step 3 now tells the user to check the room numbers, and 'All rooms confirmed' is the user's check. OWNER DECISION NEEDED: (a) keep this and accept the user check, or (b) flag every junction-to-junction candidate as a suggestion that the user must dismiss (more false alarms on L and T plans).
- B4 MJ-B4-1 (fixed): see below.
- B4 MJ-B4-1: after 'Keep my traced walls', a new picture asks what to keep (default: keep). Keep adds the picture under the traced walls; start again says the earlier walls were replaced. The message says which happened. Test: e2e audit-b4 (fails on 0.2.7).
- B4 minors: README and build comments show the real version and file counts; MESSAGES.md header 0.2.8; the Skip help names only real controls (Undo); a reason is shown when Confirm is disabled (confirm-why); the IndexedDB fallback shrink is announced; Playwright never reuses a foreign server on the port.
- The /404 soft-200 is still open on the live preview (the earlier claim was wrong; corrected here).
- CI does not yet assert that the served version.json commit equals the pushed SHA (m-B4-4), open.

## 0.2.7 (17 Dec 2026): audit A3 M2 (leaks) and the B3 Majors and minors, with tests
- A3 M2 leaks, graph level: a missing wall piece between two nodes on the same face (a T junction or a crossing whose branch is missing) is reported as a red dashed leak with red end markers. A wall branch that stops at a node with its line continuing is cast to the first wall it would hit; a hit within 1000 units is a leak. Gaps block 'All rooms confirmed' unless 'These open walls are intended' is ticked. Tests: 300 random grid leaks, every one reported, 0 silent losses; 300 closed grid plans, 0 false alarms (fixed seeds). Limit: an L-shaped single room is reported as a possible leak (its concave corner looks like a missing wall); the user confirms it.
- B3 MJ-B3-1..4 and minors: in 0.2.6 head cbde335 (see the 0.2.6 entry); CI tests the built dist/ locally; no live URL default.
- Tests: 88 unit, Playwright including audit-m2.spec.js.

## 0.2.6 (17 Dec 2026): audit A3 and B3 rounds
- B3 MJ-B3-1: walls are drawn and editable on a white sheet when there is no picture (after 'keep my walls').
- B3 MJ-B3-2: a new picture asks 'Keep my walls and rooms' or 'Start the walls again'; a size or shape change warns that walls may not line up. Every change (remove, replace, start over, wall edit, map turn) goes through one table, invalidate.js, with table-driven tests.
- B3 MJ-B3-3: scale mode works only in step 2, has 'Cancel scale', and ends when the step changes; a room tap in step 3 works.
- B3 MJ-B3-4: CI builds dist/ from the pushed commit and tests it locally; no spec defaults to the live preview.
- B3 minors: docs and version labels fixed; an empty read error gets a sentence; 'Skip' is disabled while areas are drawn; the selected-room text has no invented unit; /404 answers with 404 status (_redirects) was claimed but NOT verified: the live /404 returns 200 (audit B4 m-B4-2).
- Not done from B3: common-area Green/Red/Conflict toggles do nothing (m-B3-2); pada labels and map labels below 14 px (m-B3-15); the rest of the 20 minors as listed in the audit.

## 0.2.6 (17 Dec 2026): audit A3 round
- A3 M1 nesting: by polygon containment (every corner inside or on the parent, the centre strictly inside, and no shared edge with the parent: Vastu Draw's group guard). A room touching its parent wall is not nested. Tests: closed loop nested; U room touching the wall not nested; corner-only touch nested.
- A3 M2 leaks: NOT DONE in this round. Only wall ends that do not meet another wall (degree-1 ends) are reported. A leak between two T junctions is still not reported. Follow-up needed.
- A3 M3 concentric loops: each loop has its own key (a key from the polygon, not the centroid), so a Hole answer applies to one loop only. Tests: three concentric loops, three keys.
- A3 minors: a layer turn keeps 'Centre is right' (only a map turn, a wall change or a counted-set change drops it); snapping is by distance, not by a rounding grid (a gap under 0.001 closes at all sizes tested); feet-inches with 12 or more inches is refused; a pending slider save is flushed on pagehide and when the page is hidden; a tap picks the smallest room under the finger (a loop, not its parent).
- Browser test for the nested-loop answer (Hole, per loop) added: e2e/audit-a3.spec.js.
- Tests: see the entry for 0.2.6 counts.

## 0.2.5 (17 Dec 2026): audit B2 round (MJ1 to MJ6) and audit A2 round
- A2 M1 room centre: the AREA centroid (signed-area formula, as Vastu Draw), not the vertex mean. Test: the L room is (166.67, 233.33).
- A2 M2 open walls: open wall ends are drawn as red markers; the message 'These walls do not close a room: close the gap or confirm that this is an outdoor area' shows; 'All rooms confirmed' is disabled while there are no rooms, or while walls are open unless 'These open walls are intended' is ticked. Walls read from a picture are snapped at pixel precision (within 4 plan units), so a closed room in the picture closes.
- A2 M3 closed loop inside a room: 'Separate room' (default, counted once) or 'Hole' (not counted; subtracted). Test: 120000 and 110000, never 130000.
- A2 M4 map turn: the centre is un-confirmed when the rotation changes (the signature includes the rotation); the rotation refreshes the view. Playwright test.
- A2 M5 saves: the picture is never in the saved payload; slider moves save 200 ms after they stop.
- A2 minors: a visit-only picture says on the next visit that it is gone; bar summaries and common totals show sq ft once the scale is set; feet read as feet-inches, fractions, inches, or refused (area.js parseFeet); a structure belongs to the room with its first corner (Vastu Draw).
- Tests: 67 unit; Playwright 40 (both sizes), including audit-a2.spec.js.
- Limits: a stub that does not reach a wall still counts as an open end until the user confirms it as intended.
- Earlier in this round: B2 items (MJ1 to MJ6), see below.
- MJ1 removing the picture deletes the IndexedDB record; the delete is read back before the message. Start over deletes it too.
- MJ2 an oversize picture is asked about: default 'Shrink to fit (2000 px)', or 'Keep for this visit only'; the message says what was done. docs/MESSAGES.md matches the code (messages.test.js checks both ways).
- MJ3 PDF page change is in try/catch; a page that cannot be shown says so; the page picker is hidden for photos. Test: 3-page PDF, page 3 corrupt.
- MJ4 'Remove everything' resets rooms, bathrooms, stairs, outdoor areas and their confirmations, and steps 3 and 4.
- MJ5 CI: picture-load assertions have an explicit 20 s timeout. The cause of the PR-run failure is not confirmed (CI logs are not reachable from here); see the report.
- MJ6 build writes the commit into version.json; the preview is deployed from a clean build of the pushed head.
- Tests: 52 unit; Playwright incl. audit-b2 spec (each fails before the fix and passes after).

## 0.2.4 (17 Dec 2026): audit A1 items (map rotation, inside-room rule, exact rooms, IndexedDB picture)
- A1 M1 map rotation: the MAP turns; every zone area, the centre, the bars and the common area are computed from the rotated polygons (zonearea.js rotPt). Test: a 90-degree map turn moves the 16 zone areas by four zones.
- A1 M2 inside a room: an item inside a room is not added again; leaving it out subtracts its area from the room (Vastu Draw weights, area.js). Tests use Vastu Draw's courtyard fixture (150000 and the centre formula) and a 1600-unit stair (160000 counted, 158400 left out).
- A1 M3 exact rooms: rooms.js builds the room polygons from the wall graph (planar faces), so areas are exact polygon areas (no 4-unit grid). Tests: rectangle, inner wall, crossing walls, L shape, thick wall, open wall.
- A1 M4 PDF page change: keeps the File object in memory (fixed in the B1 round; tested).
- A1 M5 refresh: the picture is stored in IndexedDB (not localStorage). Walls and progress stay in localStorage. If the browser refuses storage, a shrunk copy is tried, then the message says so in this session.
- A1 M6 undo: the picture is never in an undo snapshot.
- A1 M7 capture: 'Choose image or PDF' has no capture; 'Take a photo' has it (fixed in the B1 round; tested).
- A1 M8 requirement 8 (objects): recorded as 'walls, rooms, stairs and outdoor areas are movable and editable; objects deferred to a later release (owner, 17 Dec 2026).' Objects are not built.
- B1 round: M1 checked saves and docs/MESSAGES.md; M2 oversize image; M3 PDF; M4 two inputs; M5 build, .assetsignore, stray config removed; minors (version.json, 404, _headers, CI, NE legend, 25 MB cap, README storage key).
- Tests: 49 unit (incl. structural, rooms, zone-area fixtures), 24 Playwright (360x740 and 390x844).
- Units: plan units until the scale is set (feet with the scale).
- Known limits: a wall island inside a room keeps its outer outline; a thin wall gap appears as its own numbered room.

## 0.2.3 earlier notes (B1 round)
- M1 save: one save() returns true/false; every success message goes through sayAfterSave; a failed save shows an honest banner and message. docs/MESSAGES.md lists every message. Structural test: setItem only inside save().
- M2 oversize image: asked in the session (keep for this visit only, or shrink to 2000 px JPEG 0.85). No silent drop.
- M3 PDF page change: keeps the File object in memory; page 2 works.
- M4 two inputs: 'Choose image or PDF' (no capture) and 'Take a photo' (camera).
- M5: wrangler.jsonc.disabled removed; complete .assetsignore; scripts/build.js copies only the app files into dist/; dist/ is ignored; deploy command documented.
- Minors: version 0.2.3 in every header, README, CHANGELOG, package.json, VERSION and the PR; version.json; real 404 page; _headers (CSP and security headers); NE 'owner to confirm' shown in the legend; 25 MB input cap; localStorage key documented; CI workflow added.
- Tests: see the top entry for the counts of the last run.

## 0.2.2 (17 Dec 2026): scale, centre marker, Vastu Draw centre rule
- Scale (step 2): tap two corners of one wall, type its real length in feet (15.2 or 15'2). Sets perFt and 'measured', as in Vastu Draw. Until set, areas show as plan units with the hint 'Set the scale to see sq ft'. Zone percentages and chakra bars do not depend on the scale.
- Centre tolerance: perFt * 0.05 (0.05 ft) when the scale is set; 0.25 percent of the plan diagonal when it is not (area.js centreTolerance; unit tested both ways).
- Centre marker is draggable (44 px hit area). A drag sets a manual centre, shows 'Centre moved by N', clears 'Centre is right'. 'Back to centre of gravity' restores the computed centre.
- Tests: 34 unit tests pass; 16 Playwright tests pass at 360x740 and 390x844.
- Note: Vastu Draw commit 3b91503 has no draggable centre and no anchor panel. Its 'anchor' field is a number input. The draggable marker here is new, not ported.

## 0.2.1 (17 Dec 2026): what counts in the zone area, centre of gravity (from Vastu Draw)
- area.js (shared with the P10 Vastu Draw session): COUNTABLE list, DEFAULT_LEAVE_OUT (Balcony, Terrace, Open area, Garage, Verandah NOT counted; Courtyard, Stairs, Shaft, Lift counted), gravity() and centreMoved(). Ported from Vastu Draw commit 3b91503 (engine.js gravity, weight, centreMoved; app.js leave-out and centre rules).
- Step 3c: Stairs or Lift. Step 4: Verandah, Balcony, Terrace, Courtyard, Shaft, Garage, Open area ('What is this area?').
- One 'With X in the zone area' checkbox per type that exists in the plan, with Vastu Draw defaults. A live 'Counted area ... not counted ...' line.
- Centre = centre of gravity of the counted rooms and types. 'Centre is right' checkbox; confirmation drops when walls or the counted set change; a note when the centre moved.
- Tests: area.test.js (defaults equal Vastu Draw; gravity and centreMoved fixtures copied from Vastu Draw engine.test.js and edit.test.js); 32 unit tests and 14 Playwright tests pass.
- Open: units are plan units (no scale in this build); centreMoved tolerance is 0.05 plan units (Vastu Draw uses 0.05 ft-scaled); no draggable centre marker in this version.

## 0.2.0 (17 Dec 2026): one screen, five steps, finger tracing, rooms, stairs, balcony
- ONE SCREEN: map always pinned (40 percent); one step at a time in the bottom sheet; header with five step dots (done, current, locked) and the step name.
- Step 1 Add plan: photo, image or PDF page. Remove plan image (keep traced walls, or remove everything), x on the thumbnail, Start over in the menu.
- Step 2 Trace walls: finger trace (snaps to existing corners), Move end, Erase, Undo; suggested walls dashed until 'Walls match my plan' and Confirm walls.
- Step 3 Rooms (cells from the walls, numbered; type radio), Bathrooms (checkbox, Attached / Common), Stairs (drag a rectangle; Up / Down / Both; Spiral).
- Step 4 Balcony and verandah: drag outside the walls; type radio; Covered; 'Count it in the zone area' OFF by default; Skip.
- Step 5 Chakras and results: 16-zone, 12-zone, Common, Padas; Map / 16 / 12 rotation; bar charts; element ring.
- Auto-save to localStorage; a refresh restores step and walls. A plan image too large to store is dropped with a note.
- Unit tests: 23 (cell detection from walls added). Playwright: 12 pass at 360x740 and 390x844.
- NOT built in this version: two-finger pan and zoom; Undo history does not survive a refresh; the outdoor-area toggle has no Playwright test yet.

## 0.1.5 (17 Dec 2026): element ring, pada ring, legend
- Element ring: thin outer band per zone on the 16-zone chakra (blue hatched = water, light green = air, light red = fire, yellow = earth). Element data in zones.js, read from the owner image; owner to confirm.
- Padas: optional 32-pada ring (N1..W8), off by default, only when the pinned plan is at least 300 px wide.
- Legend: 'Ring = element, bars = above/below average'. Element chip beside each zone name in the bar list.
- Tests: element counts (3 blue, 3 green, 2 red, 2 yellow, 6 null); the 12-zone table has no colours.

## 0.1.4 (17 Dec 2026): compact bar, 30% plan, readable handles and charts
- Pinned bottom bar compact (about 110 px): one row of three chips (16-zone, 12-zone, Common) and one rotation row: a Map / 16 / 12 switch choosing which layer the single slider turns.
- Plan pinned at 30 percent of the viewport height.
- Wall handles: visible dot about 10 px, 44 px hit area. Thinner red walls; image clearly visible.
- Chakra overlays: lighter strokes and zone labels at the outer edge.
- Playwright: 18 of 18 pass against a local build at 360x740, 390x844 and 480x800 (sticky plan, bottom bar height, image, add-object absence, chakra toggles, bar charts, no horizontal overflow). Laptop width not in the spec.
- Chakras stay north up; the Map slider turns only the map layer.

## 0.1.3 (17 Dec 2026): map layer visible, inner walls, PDF intake, objects hidden, one-page layout
- One page: sticky plan at top (38 vh), scrolling steps and charts in the middle, pinned chakra checkboxes and rotation sliders at the bottom.
- Designed for 360, 390 and 480 px side panes; centred column max 480 px on laptops. Touch targets 44 px; text 14 px minimum.
- Bar lists give zone, share and colour as symbol plus word (green up, red down, grey circle).
- Chakra overlays stay north up; the Map slider turns the map layer only (decision kept from 0.1.1).
- Playwright spec covers sticky plan, bottom bar, image, add-object absence, chakra toggles and widths 360/390/480 (not run in this session).
- Uploaded image is the MAP LAYER (shown under the walls); map rotation turns image + walls together; north stays up for chakras.
- Inner walls traced (own detector, detect.js): long dark horizontal and vertical runs, merged. Walls are draggable.
- PDF: page 1 rendered with pdf.js (vendored in vendor/, no CDN); page picker when more than one page.
- Thumbnail and caption with the file name and wall count.
- "Add object" HIDDEN (objects are a later release).
- Unit tests: detector (4) added. Playwright mobile test written (e2e/mobile.spec.js) and NOT run in this session.
- Not checked: EXIF orientation on a real phone photo (uses createImageBitmap from-image); needs a device test.

## 0.1.2 (17 Dec 2026): 12-zone offsets confirmed by owner; inferred marker removed

# Changelog: Sumeet Vastu Project (SUMV)

## 0.1.1 (17 Dec 2026), owner spec for requirements 10 to 17
- 16-zone table from the owner's sheet (NE..NNE, 22.5 degrees, each centred on its direction).
- 12-zone table (30 degrees, centred on N, N-NE, ..., N-NW). Owner confirmed 17 Dec 2026.
- Area per zone by exact polygon-wedge clipping (not pixel counting).
- Rules: AVG = total/n, UPPER = (AVG+MAX)/2, LOWER = (AVG+MIN)/2. GREEN > UPPER, RED < LOWER, strict. Borderline within 1%.
- Bar charts per chakra with UPPER and LOWER lines, % share, borderline marker.
- Centre marker movable; default is plan centroid (brahmasthan rule to confirm).
- Map and layer rotation recompute the areas live. North fixed up.
- Common area (req 15): green-in-both, red-in-both, conflict; each toggleable.
- Unit tests include the owner sample (total 272629, AVG 17039.3, UPPER 28282.2, LOWER 9077.2).

## 0.1.0 (17 Dec 2026)
- Stage 1 build; 12-zone placeholder (replaced in 0.1.1).
