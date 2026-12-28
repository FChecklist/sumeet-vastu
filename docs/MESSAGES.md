# Messages after a state change (SUMV 0.4.0)

Every message the user can see is listed here, in the first column, in double quotes. `messages.test.js` checks that each quoted text appears in the code (app.js, index.html), and that each user message in app.js is listed here.

Rule: a success message is shown only when the save worked. Success messages after a state change go through `sayAfterSave(element, text)`, which shows `SAVE_FAIL` instead when the save is refused. `app.structure.test.js` checks that `localStorage.setItem` is called only inside `save()`. The picture lives in IndexedDB; deleting it is checked by reading the record back (see the table).

| Message | Where | State change | Checked |
|---|---|---|---|
| "Photo made straight. Now check the walls." | intake | picture replaced by the straightened one; walls read again | yes |
| "Only a small part of your walls is inside a closed room. Check the outer wall of the house. Results count only the closed rooms." | step 3 warning, step 5 note | 'All rooms confirmed' waits for 'Yes, continue anyway' | yes |
| "Reading the plan..." | intake | none (progress) | - |
| "Could not read this file: " (plus the error text) | intake | none | - |
| "That file is over 25 MB. Please choose a smaller photo or PDF." | intake | none (input rejected) | - |
| "This picture is large. Choose how to keep it." | intake | none (asks the radio question: default 'Shrink to fit (2000 px)', or 'Keep for this visit only') | - |
| "Shrunk to 2000 px (JPEG) before saving." (followed by the sizes) | resolveBig, shrink | picture stored as a shrunk JPEG | yes (via setImage) |
| "Kept for this visit only. It will not be there after a refresh." | resolveBig, keep | picture kept in memory only | yes (via setImage) |
| "Walls suggested from the image. Go to step 2 to check them." | setImage | picture, walls | yes: sayAfterSave |
| "No walls found. Try a clearer image, or tap Next: walls and draw the walls yourself." | setImage | picture | yes: sayAfterSave |
| "The picture could not be kept after a refresh (the browser refused storage), so it is for this visit only." | setImage | picture kept in memory | yes: sayAfterSave |
| "Image removed. Your drawn walls are kept." | removeImage (keep walls) | picture deleted from IndexedDB, then this text | yes: sayAfterSave, after the delete is read back |
| "Image and walls removed." | removeImage (remove everything) | picture deleted, walls and every confirmation reset | yes: sayAfterSave, after the delete is read back |
| "Could not delete the picture from this phone. Please clear this site's data in the browser settings." | removeImage, Start over | delete refused | - |
| "The plan picture was not found after the refresh. Your walls and steps are kept; add the picture again to see it." | hydrateImage | none (picture missing) | - |
| "The plan picture could not be read after the refresh. Your walls and steps are kept." | hydrateImage | none (read error) | - |
| "This page could not be shown. Choose another page, or a different file." | PDF page change | none (page failed) | - |
| "Tap the first corner of one wall." | Set scale | scale mode on | - |
| "Tap the second corner of the same wall." | mapPointer | scale point saved | yes: save then refresh |
| "Now type the real length of this wall in feet, then press Set scale." | mapPointer | two points saved | yes |
| "Type a length from 0.5 to 2000 feet." | setScaleFromPoints | none (input error) | - |
| "Tap two different corners first." | setScaleFromPoints | none (input error) | - |
| "Scale set. Sizes are set from your real length." | setScaleFromPoints | scale saved | yes: sayAfterSave |
| "Counted area:" (followed by the numbers) | countedLine | none (live line) | - |
| "Tick what counts in the zone area. Rooms and bathrooms always count." | renderCountList | none | - |
| "Your drawing changed, so the black dot moved. Check it again." | updateCentreState | centre changed (saved by refresh) | state note |
| "Centre moved by hand" (with the distance once the scale is set, then "Tick 'Centre is right' to confirm.") | centre marker drag | manual centre saved | yes: save on release |
| "Back to the centre of gravity." | Back to centre button | manual centre cleared | yes: save then refresh |
| "Could not save on this phone: storage is full, so your work is only in this tab. Finish, or start over later with less storage in use." | save() failure (banner and message) | every save | the banner IS the failure message |
| "The picture was for this visit only, so it is gone after the refresh. Your walls and steps are kept." | hydrateImage (next visit) | none (the visit-only picture is gone) | - |
| "These walls do not close a room: close the gap or tick 'These open walls are intended'." | roomGate (step 3) | none (blocks 'All rooms confirmed') | - |
| "No closed room yet. Draw the walls so that they close." | roomGate (step 3) | none (blocks 'All rooms confirmed') | - |
| "Choose what to keep." | intake and PDF page (replace question) | none (asks the radio question: keep the walls, or start again) | - |
| "The new picture has a different size or shape, so the walls may not line up. Check them in step 2." | setImage (shape changed by more than 5%) | picture replaced (added to the success text) | yes |
| "Your drawn walls are kept; the new picture is added under them. Check them in step 2." | setImage (keep) | picture added, walls kept | yes: sayAfterSave |
| "Your earlier walls were replaced by the walls read from the new picture." | setImage (start again or a new PDF page, walls existed) | walls replaced | yes: sayAfterSave |
| "No walls found. Try a clearer image, or tap Next: walls and draw the walls yourself." | setImage (no walls read) | picture stored | yes: sayAfterSave |
| "Your earlier walls were removed." | setImage (start again, no walls read) | walls cleared | yes: sayAfterSave |
| "The picture was shrunk to fit on this phone (the full size was refused)." | setImage (IndexedDB fallback shrink) | picture stored as a shrunk copy | yes: sayAfterSave |
| "Check the room count against your plan." | step 3 (static help) | none | - |
| "A gap between two junctions may not be detected, and the app does not check this automatically." | step 3 (static help) | none | - |
| "Keep everything I drew" | replace question (keep choice; the kept list follows in brackets) | none | - |
| "Start again: remove what is listed above" | replace question (restart choice) | none | - |
| "Removed:" (followed by the removed items) | setImage after a restart | items removed as listed by the table | yes: sayAfterSave |
| This will remove: (followed by the counted items, generated from invalidate.js) | replace question | none (the question itself) | generated from the table |
| "Results need a plan picture. Add one in step 1." | refresh (step 5, no picture) | chips disabled, reason shown | yes |
| "Results confirmed." | confirmStep (step 5) | step 5 confirmed | yes |
| "Pick the PDF again to change pages." | refresh (PDF restored, no file in memory) | none | - |
| "Changed the selected stair" (followed by the kind, direction and spiral; " Confirm step" (followed by 3 or 4 and "again.") when a confirmation was reset) | controlChanged (stair controls, a stair is selected) | the selected stair is changed | yes |
| "Changed the selected area" (followed by the type and covered) | controlChanged (area controls, an area is selected) | the selected area is changed | yes |
| "Moved the selected" (followed by stair or area, and " Confirm step" (3 or 4) "again." when a confirmation was reset) | drag inside the selected item | the item is moved | yes |
| "Tick 16-zone and 12-zone to see the common area." | step 5, 'Common' ticked without both chakras | none | - |
| "Drawn: the new" (followed by stair or area and "is selected") | addRect | the new item is selected | yes |
| "No area selected: these controls set the next stair or area you draw. Tap a drawn stair or area to change it." | syncStructControls (nothing selected) | none (the label) | - |
| "The stair controls change the selected stair." / "The area controls change the selected area." | syncStructControls (selected) | none (the label) | - |
| "No walls drawn. Results are not meaningful yet." | refresh (step 5, no walls) | none (the reason) | - |
| "Results need a plan picture. Add one in step 1." | confirmWhy (step 5, no picture) | none (the reason for the disabled Confirm) | yes |
| "Undone." | undo (a removed or replaced picture comes back too) | the drawing is restored from the snapshot | yes |
| "Start again? This will remove: " (followed by the items, or "nothing you drew", and "You can undo it.") | Start over confirm | none until the user confirms | generated from the table |
| "Selection cleared: the next stair will be" (followed by the kind and direction) | controlChanged (a stair control with an area selected) | selection cleared | yes |
| "Selection cleared: the next area will be" (followed by the type) | controlChanged (an area control with a stair selected) | selection cleared | yes |
| "The next stair will be" (followed by the kind and direction) | controlChanged (stair control, nothing selected) | none (the next stair's settings) | yes |
| "The next area will be" (followed by the type) | controlChanged (area control, nothing selected) | none (the next area's settings) | yes |
| "Confirm again: steps" (followed by the step numbers, and "."; only when a confirmed step was cleared) | removeImage (keep walls) | the confirmed steps are unconfirmed, and the message says which | yes: sayAfterSave |
| "Started again. " (followed by "Removed: " and the list, or "Nothing you drew was removed.", then "Undo brings it back.") | Start over (after the confirm) | everything cleared, the what-counts choices reset; undo restores them | yes: sayAfterSave |
| "Changed the selected room: " (followed by the type, or by bathroom on, off, attached or common) | setRoomField (a room is selected) | the selected room is changed | yes |
| "Undo works until you reload this page." | refresh (undo offered) | none (the note under the confirm text) | - |
| "Undo was cleared by the reload: changes made before it cannot be undone." | refresh (saved work after a reload, no undo history) | none (the note under the confirm text) | - |
| "Next is off: tap 'Use this' or 'Choose another' first." | confirmWhy (preview) | none until the user acts | - |
| "Next is off: add your drawing first. Choose Option 1, 2 or 3." | confirmWhy (step 1) | none until the user acts | - |
| "Next is off: Draw the walls first." | confirmWhy (step 2) | none until the user acts | - |
| "Next is off: tick 'Walls match my plan'." | confirmWhy (step 2) | none until the user acts | - |
| "Next is off. Still to tick: " (followed by the missing ticks) | confirmWhy (rooms step) | none until the user acts | - |
| "Opening your file..." | choose (progress) | none until the user acts | - |
| "This file is not a photo, picture or PDF. Please choose Option 1, 2 or 3 again." | choose (input rejected) | none until the user acts | - |
| "This file is empty. Please choose another file, or take a new photo." | choose (input rejected) | none until the user acts | - |
| "This picture could not be opened. Take a new photo, or save it as JPG or PNG and try again." | preview (input rejected) | none until the user acts | - |
| "Could not read this file: it is not a PDF that opens. Please choose another file, or take a new photo." | preview (input rejected) | none until the user acts | - |
| " Please choose another file, or take a new photo." | added after 'Could not read this file' | none until the user acts | - |
| "Photo not clear. Please retake." | preview warning; 'Retake' or 'Use it anyway' | none until the user acts | - |
| "It is too dark. Move to a bright place or switch on a light." | preview warning | none until the user acts | - |
| "The lines are very faint. Use more light and keep your shadow off the paper." | preview warning | none until the user acts | - |
| "It is blurry. Hold the phone still and tap the screen to focus." | preview warning | none until the user acts | - |
| "The drawing is turned too much. Hold the phone straight above the paper." | preview warning | none until the user acts | - |
| "This is a sample drawing." | step panel while the practice drawing is in | none until the user acts | - |
| "Remove the sample drawing and add your own drawing?" | 'Use my own drawing' confirm | none until the user acts | - |
| "Next is off: tap 'Retake' or 'Use it anyway' first." | confirmWhy (warning on the preview) | none until the user acts | - |

## Work file (0.6.0)

| Message | Where | State change | Checked |
|---|---|---|---|
| "Work file saved. Look in your Downloads." | step 1 | none (a file is downloaded) | - |
| "The picture in it is a smaller copy, so the file can be opened again." | step 1 | added to the saved message when the picture was too large | - |
| "The work file could not be saved: the picture is too large. Add the picture again and choose 'Shrink to fit'." | step 1 | none (no file) | - |
| "Work file opened." | step 1 | the work and the picture are replaced by the file's; Undo brings the earlier work back | yes |
| "Open this work file? It replaces the work now on this phone. You can undo it." | confirm | none until the user acts | - |
| "This is not a Sumeet Vastu work file, or it is damaged. Nothing was changed." | step 1 | none (file rejected) | - |
