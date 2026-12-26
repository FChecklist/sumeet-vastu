# Go-live plan: Sumeet Vastu (SUMV, P13)

Version 0.4.0 is live (merge commit e18ddb9, PR 17, audited head 983b130; released 26 Dec 2026; deploy id 89bc09e2-8b3a-458c-8fe9-bcc9ecdd203e, rollback 8d33736d-efb0-4def-ba58-0bde1edbd7a8 = 0.3.3, commit fd877b8). Earlier releases: 0.3.2 (commit f5f4269, deploy b4e00267-210f-4ef9-9253-af09d0c28529). In the checks below, `<VERSION>` is the version being released. Written 24 Dec 2026, refreshed 25 Dec 2026. A checklist: run it for each release.

0.3.1 (commit 34c58a9) was released to production first (deploy 08b89abf-22bb-48c5-9718-89527f7a9cd9). Its `version.json` said channel "preview" because the build could not yet say "production". It was later deployed again and then replaced by 0.3.2 (above).

## What a deploy touches
A static site on Cloudflare Pages, project `sumeet-vastu`. There is no server, database, e-mail or payment. A user's plan and drawing stay in that user's own browser (localStorage key `sumv.state.v020`, IndexedDB `sumv`). A deploy does not read or write them. When a returning user opens the new version, a saved "done" mark that no longer matches the ticks is taken off on that phone, and the user confirms the step again.

## Gates
1. CI `test` job green on the exact head.
2. One independent audit PASS on that exact head (preview). The owner allows preview-only deploys after this.
3. Production: a separate owner go. The owner order of 17 Dec 2026 (production after Priority 5 to Priority 10) applies unless the owner gives a go for that release.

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

- `version.json` shows version `<VERSION>`, the first 7 characters of `<SHA>` and channel "preview".
- The page answers 200 and keeps the Content-Security-Policy and X-Frame-Options headers.
- The production address still answers as it did before (200, the version that was live before this release).
- The home page (Add plan) shows "Upload the drawing".
- On a real phone: add a photo, confirm steps 1 to 4, move a stair, open both chakras and Common, reload, Start over. Also one iPhone or Android photo taken in portrait (EXIF rotation has not been checked on a real phone).

### Preview rollback
In the Cloudflare dashboard, open the project's Deployments and redeploy the previous preview. Or check out the previous audited commit, `npm run build`, and deploy with `--branch preview`.

## Production (only after gate 3)
1. Confirm the project's production branch in the Cloudflare dashboard (expected `main`, unverified).
2. Merge the audited pull request, check out the merge commit, and confirm its tree equals the audited head: `git diff <SHA> HEAD` prints nothing.
3. `npm test`, `npm run build:production`, then `npx --yes wrangler@4 pages deploy dist --project-name sumeet-vastu --branch main`
4. Checks: the preview checks above on https://sumeet-vastu.pages.dev/ (200, version, headers), except that `version.json` must say channel "production", plus the phone run.
5. Rollback: in the Cloudflare dashboard, open the project's Deployments and choose "Rollback to this deployment" on the previous production deployment. The production deployment before 0.3.2 was e5dfa5fb-56c9-40f1-84ea-024ba952eeaf.
6. Record the deploy id, the rollback id and the version in the registry (`VERSIONS.csv`, `version-history.csv`, `releases.csv`, `tests.csv`) and update `CL-SUMV`.
