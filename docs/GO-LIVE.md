# Go-live plan: Sumeet Vastu (SUMV, P13)

Version 0.2.14. Written 24 Dec 2026. A plan only: nothing in it has been run.

## What a deploy touches
A static site on Cloudflare Pages, project `sumeet-vastu`. There is no server, database, e-mail or payment. A user's plan and drawing stay in that user's own browser (localStorage key `sumv.state.v020`, IndexedDB `sumv`). A deploy does not read or write them. When a returning user opens the new version, a saved "done" mark that no longer matches the ticks is taken off on that phone, and the user confirms the step again.

## Gates
1. CI `test` job green on the exact head.
2. One independent audit PASS on that exact head (preview). The owner allows preview-only deploys after this.
3. Production: a separate owner go. The owner order of 17 Dec 2026 (production after Priority 5 to Priority 10) still stands until the owner changes it.

## Preview deploy (after gates 1 and 2)
Run in a clean checkout of the audited head (`<SHA>`). Needs a Cloudflare login already set up on that machine; no token is typed into a file.

    git checkout <SHA>
    git status --porcelain
    npm test
    npm run build
    npx --yes wrangler@4 pages deploy dist --project-name sumeet-vastu --branch preview

`git status --porcelain` must print nothing. Never use `--branch main` for a preview.

### Preview checks
    curl -s https://preview.sumeet-vastu.pages.dev/version.json
    curl -sI https://preview.sumeet-vastu.pages.dev/
    curl -s -o /dev/null -w "%{http_code}" https://sumeet-vastu.pages.dev/

- `version.json` shows version 0.2.14 and the first 7 characters of `<SHA>`.
- The page answers 200 and keeps the Content-Security-Policy and X-Frame-Options headers.
- The production address still answers as it did before (404 on 24 Dec 2026).
- On a real phone: add a photo, confirm steps 1 to 4, move a stair, open both chakras and Common, reload, Start over. Also one iPhone or Android photo taken in portrait (EXIF rotation has not been checked on a real phone).

### Preview rollback
The preview served 0.2.10 (commit 04283f4) on 24 Dec 2026. To put it back:

    git fetch origin 04283f425656912702a2f8292b9f58f5db910697
    git checkout 04283f425656912702a2f8292b9f58f5db910697
    npm run build
    npx --yes wrangler@4 pages deploy dist --project-name sumeet-vastu --branch preview

Then check that `version.json` shows 0.2.10.

## Production (only after gate 3)
1. Confirm the project's production branch in the Cloudflare dashboard (expected `main`, unverified).
2. Merge the audited pull request, check out the merge commit, and confirm its tree equals the audited head: `git diff <SHA> HEAD` prints nothing.
3. `npm test`, `npm run build`, then `npx --yes wrangler@4 pages deploy dist --project-name sumeet-vastu --branch main`
4. Checks: the preview checks above on https://sumeet-vastu.pages.dev/ (200, version, headers), plus the phone run.
5. Rollback: in the Cloudflare dashboard, open the project's Deployments and choose "Rollback to this deployment" on the previous production deployment. The first production deploy has no previous one: then deploy a folder holding only a short "not available yet" `index.html` with the same command.
6. Record the deploy id, the rollback id and the version in the registry (`VERSIONS.csv`, `version-history.csv`, `releases.csv`, `tests.csv`) and update `CL-SUMV`.
