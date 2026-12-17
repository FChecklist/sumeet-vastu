# Sumeet Vastu Project (SUMV)

Mobile-only web app (stage 1). Project code SUMV (P13). Version 0.1.0. Preview: sumeet-vastu.pages.dev (preview only).

## Files
- `index.html` one screen; `styles.css` mobile layout; `app.js` screens and finger editing.
- `core.js` pure maths (average, above/below levels, red/green, common area) with `core.test.js`.
- `zones.js` zone TABLES as data. 16 zones from the owner's sheet (22.5 degrees, centred on the direction). 12 zones (30 degrees, centred on N, N-NE, ..., N-NW): CONFIRMED by owner 17 Dec 2026 (15 degrees either side of each label).
- `geometry.js` exact polygon-wedge clipping (areas, common region). `core.js` owner rules (AVG, UPPER, LOWER, colours, borderline).

## Run tests
`npm test` (Node 18+, no install needed). Mobile browser test: `npm install` then `npm run e2e` (Playwright; not run yet).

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
