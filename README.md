# Sumeet Vastu Project (SUMV)

Mobile-only web app (stage 1). Project code SUMV (P13). Version 0.6.2 (not deployed). Preview: preview.sumeet-vastu.pages.dev. Production: sumeet-vastu.pages.dev (0.6.0, commit 4e8daa0, deployed 28 Dec 2026). Go-live plan: docs/GO-LIVE.md.

## Files
- `report.js` the result as a picture or PDF (own code; nothing is sent anywhere).
- `quality.js` the photo clarity warning (on the phone only); `sample.js` the made-up practice drawing.
- `index.html` one screen; `styles.css` mobile layout; `app.js` screens and finger editing.
- `core.js` pure maths (average, above/below levels, red/green, common area) with `core.test.js`.
- `zones.js` zone TABLES as data. 16 zones from the owner's sheet (22.5 degrees, centred on the direction). 12 zones (30 degrees, centred on N, N-NE, ..., N-NW): CONFIRMED by owner 17 Dec 2026 (15 degrees either side of each label).
- `geometry.js` exact polygon-wedge clipping (areas, common region). `core.js` owner rules (AVG, UPPER, LOWER, colours, borderline).

## Without internet, updates and the work file (0.6.0)
- `sw.js` keeps the app files at the first visit; online, the network is always used first. `pwa.js` shows "New version - Reload" and never reloads by itself. `scripts/build.js` writes the file list and version into `dist/sw.js`, so a new app file only has to be added to its `ASSETS`.
- `workfile.js`: "Save my work file" / "Open my work file" (work and plan picture in one `.json` file, on the phone only).

## Reading the walls from a picture
`detect.js` is our own code using textbook methods (local-average threshold, deskew, run-length lines, grouping of touching lines, flood fill from the picture edge for the outline, Douglas-Peucker corner reduction). Words on the plan are wiped first (small separate shapes with several strokes); a word that touches a wall is not separated. No third-party code or model is used, so it adds no licence notice. Settings are shares of the picture size, the same for every drawing. Doors, windows and stairs are not read.

## Scoring the reader
`scoring/` scores the reader against hand-marked truth files kept in a private folder outside the repository (never commit them or the drawings). `node scoring/cache.js <folder> 800` (needs `npm install` and Edge or Chrome), then `node scoring/run.js <folder>`. Names listed in `<folder>/holdout.txt` are left out unless `--heldback` is given.

## Run tests
`npm test` (Node 18+, no install needed). Mobile browser test: `npm install` then `npm run e2e` (Playwright (run in CI)).

## Element mapping (owner image, 17 Dec 2026)
Element mapping read from owner image 17 Dec 2026, owner to confirm. Data is in `zones.js` (ZONES_16: `element`, `elementColour`). Blue = water (hatched), green = air, red = fire, yellow = earth. Uncoloured in the image: S, WSW, W, WNW, NW. NE is not named in the owner's reading: stored as null and flagged uncertain. The 12-zone chakra has no element colours.

## Scope note
Objects (add, move, place) are a LATER release. The button is hidden in this build.

## Vendored
`vendor/` holds pdf.js 4.10.38 (Apache-2.0). No CDN.

## Owner-needed
- 12-zone centre offsets: CONFIRMED by owner (spec-confirmed).
- Decision (17 Dec 2026, recorded by PM session under owner delegation, relayed): centre = plan centroid, with a movable marker. Brahmasthan rule still open for owner.
- Decision (same basis): common area = green-in-both, red-in-both, conflict (green in one, red in the other); all three toggleable.

## Source
Components are new code for this stage; Vastu Draw code was used as a reference (its modules depend on its own globals, so none were copied as-is).



## Deploy (preview only)
Wrangler is used through npx, not a devDependency: `cd dist && npx wrangler@4 pages deploy . --project-name sumeet-vastu --branch preview`. Do NOT deploy to production (owner order: P13 beta after P05 to P10).


## Deploy (preview only, never production without the PM)
1. `npm run build` (preview) or `npm run build:production` (production; `version.json` then says channel "production") copies the app files (listed in scripts/build.js) plus version.json into `dist/` (see scripts/build.js). Nothing else is published.
2. `npx --yes wrangler pages deploy dist --project-name sumeet-vastu --branch preview`
Do not use `--branch main`. Production is a separate decision (owner order: P13 beta after P05 to P10).

## Stored data (localStorage)
- Key: `sumv.state.v020` (one JSON object: steps, walls, rooms, stairs, outdoor areas, scale, centre, leave-out choices, and the plan image unless it is kept for this visit only).
- If the browser refuses to save, the page says so in a red banner; the work stays in this tab only.
- Clear it with "Start over" in the menu.

## Files and security
- `_headers`: nosniff, no-referrer, frame DENY, a strict Content-Security-Policy (self only; blob for images and the pdf.js worker).
- `404.html`: real 404 for unknown paths.
- `version.json` is written by the build from package.json.
- `docs/MESSAGES.md` lists every message after a state change.
- `docs/TESTING-HISTORY.md` lists the test and CI runs for 18 Oct to 17 Dec 2026.

## CI
`.github/workflows/test.yml` runs `npm test` (unit) and `npm run e2e` (Playwright, mobile viewports) on every push and pull request.

## Requirement 8 (objects)
Walls, rooms, stairs and outdoor areas are movable and editable. Objects (placing and moving furniture and items) are deferred to a later release (owner, 17 Dec 2026). "Add object" is not in this build.

## Storage (where things live)
- localStorage key `sumv.state.v020`: steps, walls, rooms, stairs, outdoor areas, scale, centre, leave-out choices. No picture.
- IndexedDB database `sumv`, store `kv`, key `plan-image`: the plan picture (a data URL). It survives a refresh; if the browser refuses it, the page says so.
