# Sumeet Vastu Project (SUMV)

Mobile-only web app (stage 1). Project code SUMV (P13). Version 0.1.0. Preview: sumeet-vastu.pages.dev (preview only).

## Files
- `index.html` one screen; `styles.css` mobile layout; `app.js` screens and finger editing.
- `core.js` pure maths (average, above/below levels, red/green, common area) with `core.test.js`.
- `zones.js` zone TABLES as data. 16 zones from the owner's sheet (22.5 degrees, centred on the direction). 12 zones (30 degrees): the centre offsets are INFERRED from the owner image; CONFIRM before release.
- `geometry.js` exact polygon-wedge clipping (areas, common region). `core.js` owner rules (AVG, UPPER, LOWER, colours, borderline).

## Run tests
`npm test` (Node 18+, no install needed).

## Owner-needed
- Confirm the 12-zone centre offsets (N, N-NE, E-NE, E, ...): inferred from the owner image.
- Brahmasthan rule: centre defaults to the plan centroid; confirm the rule.
- Common area: the three results are green-both, red-both, and conflict (green in one, red in the other).

## Source
Components are new code for this stage; Vastu Draw code was used as a reference (its modules depend on its own globals, so none were copied as-is).


