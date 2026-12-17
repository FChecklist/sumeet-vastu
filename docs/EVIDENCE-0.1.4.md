# SUMV evidence table, version 0.1.4 (17 Dec 2026)

Head: see the PR. Unit tests: `npm test` = 17 pass. Browser: `npm run e2e` = 18 pass against a local build (360x740, 390x844, 480x800). Chart screenshots: 360, 390, 480 and laptop 1280x800 (see screenshot paths in the PR notes).

| Req | Requirement (short) | Status | File:line | Test name / evidence |
|---|---|---|---|---|
| 1 | Mobile web app | YES | index.html, styles.css | e2e: "sticky plan stays on top..." (three widths) |
| 2 | Mobile only | YES | styles.css:1-9 (desktop note under 1000 px) | e2e: "no text is cut off horizontally" |
| 3 | Photo, image or PDF intake | YES (PDF untested on a real file) | app.js:32-56 (createImageBitmap, pdfPageCanvas) | e2e: "uploaded map image is visible..." (image); PDF: manual only |
| 4 | Image converted to a map layer | YES | app.js:75-115 (loadCanvas), app.js:121 map image | e2e: "uploaded map image is visible..." |
| 5 | Walls, boundaries, rooms read | PARTIAL: walls and boundaries yes; rooms/bathrooms by name no | detect.js:16-60 | detect.test.js: "inner walls are found" (6 walls) |
| 6 | Software reads the image and draws it | YES (geometry only) | detect.js:51 (detectWalls) | detect.test.js: 4 tests |
| 7 | Finger edits lines | YES (drag wall ends) | app.js:131-160 (handle, 44 px hit area) | not automated (manual on phone) |
| 8 | Place/move objects | NO (later release) | app.js:8 FEATURE_OBJECTS=false | e2e: "add object is absent" |
| 9 | Confirm first inspection | YES | app.js:310 (ok-plan) | e2e: "bar charts render ... after Plan is correct" |
| 10 | Mahavastu 16-zone check box | YES | index.html chk16, app.js drawChakras | e2e: "chakra checkboxes toggle the overlays" |
| 11 | Sumeet Vastu 12-zone check box | YES (table confirmed by owner) | zones.js (ZONES_12), index.html chk12 | core.test.js: "12 zones of 30 degrees" |
| 12 | Both chakras together | YES | app.js analysis() | e2e: chakra toggle test |
| 13 | Bar charts for chosen chakras | YES | app.js:221 (chart), zone-list | e2e: "bar charts render in the middle area" |
| 14 | Green above avg, red below | YES | core.js:15 (classify), app.js chart colours | core.test.js: "sample colours: green above UPPER, red below LOWER" |
| 15 | Common red/green area | YES (rule decided by PM, D02) | app.js:261 (common), core.js:28 (commonCategory) | core.test.js: "common category: green-green, red-red, conflict" |
| 16 | Above = (avg+max)/2 | YES | core.js:7-14 (summary) | core.test.js: "sample AVG ..., UPPER ..., LOWER ..." |
| 17 | Below = (avg+min)/2 | YES | core.js:7-14 (summary) | core.test.js: same as 16 |
| 18 | North up | YES | app.js drawChakras (no rotation of chakra group) | e2e chakra toggle (manual screenshot check) |
| 19 | Rotate the three layers | YES (one slider, layer switch) | index.html rotate-row, app.js:315 | manual; e2e not automated |

Geometry: geometry.js:5 (area), :50 (wedge), :59 (clipByConvex), :78 (zoneRegions). Tests: core.test.js "wedge clipping of a square ..."; "centroid of a rectangle ...".
