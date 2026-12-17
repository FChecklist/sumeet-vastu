# Messages after a state change (SUMV 0.2.3)

Rule: every success message is shown only when the save worked. The code path is `sayAfterSave(element, text)` or `refresh()` after `save()`. A failed save shows `SAVE_FAIL` instead: "Could not save on this phone: storage is full, so your work is only in this tab. ..." and the red banner `#save-banner` stays visible. `app.structure.test.js` checks that `localStorage.setItem` is called only inside `save()`.

| Message (shown to the user) | Where it is set | State change before it | Save-checked |
|---|---|---|---|
| "Reading the plan..." | `intake()` | none (progress text) | not a success message |
| "Could not read this file: ..." | `intake()` catch | none | not a success message |
| "That file is over 25 MB..." | `intake()` | none (input rejected) | not a success message |
| "This image is too large to keep on the phone..." | `intake()` | none (asks the question) | not a success message |
| "Walls suggested from the image..." / "No walls found..." (+ visit-only note) | `setImage()` | image, walls, step 1 reset | yes: `sayAfterSave` |
| "Image removed. Your traced walls are kept." / "Image and walls removed." | `removeImage()` | image (and walls) | yes: `sayAfterSave` |
| "Scale set. Sizes are set from your real length." | `setScaleFromPoints()` | perFt, measured | yes: `sayAfterSave` |
| "Type a length from 0.5 to 2000 feet." / "Tap two different corners first." | `setScaleFromPoints()` | none (input error) | not a success message |
| "Tap the first corner..." / "Tap the second corner..." | `mapPointer()` | scale points (saved with `save()`) | progress text |
| "Centre moved, re-confirm? Moved by N" | `updateCentreState()` | centre (saved by `refresh()`) | state note, shown with the centre line |
| "Centre moved by N ... Tick 'Centre is right'" | centre marker drag | manual centre (saved by `save()` on pointer-up) | state note |
| "Back to the centre of gravity." | `centre-back` click | manual centre cleared (saved) | yes: `save()` then `refresh()` |
| Save banner (failure only) | `save()` | every save | the banner IS the failure message |

Any new success message must be added to this table and go through `sayAfterSave`.
