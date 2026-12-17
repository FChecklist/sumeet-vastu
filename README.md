# Sumeet Vastu Project (SUMV)

Mobile-only web app (stage 1). Project code SUMV (P13). Version 0.1.0. Preview: sumeet-vastu.pages.dev (preview only).

## Files
- `index.html` one screen; `styles.css` mobile layout; `app.js` screens and finger editing.
- `core.js` pure maths (average, above/below levels, red/green, common area) with `core.test.js`.
- `zones.js` zone TABLES as data. 16-zone is standard. 12-zone is a PLACEHOLDER: owner must give the real names and angles.

## Run tests
`npm test` (Node 18+, no install needed).

## Owner-needed
- The real 12-zone Sumeet Vastu chakra definition (names and angles). Until then requirements 11 to 15 are "built on placeholder".
- Rule check: "common area of red and green" is implemented as green-16 with red-12, and red-16 with green-12. Please confirm.

## Source
Components are new code for this stage; Vastu Draw code was used as a reference (its modules depend on its own globals, so none were copied as-is).

Status (17 Dec 2026): code is on main by a bootstrap push; this branch is the review branch for stage 1 and the Cloudflare preview.
