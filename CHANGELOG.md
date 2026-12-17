## 0.1.3 (17 Dec 2026): map layer visible, inner walls, PDF intake, objects hidden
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
