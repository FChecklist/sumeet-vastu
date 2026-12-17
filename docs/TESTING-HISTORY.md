# Testing history: sumeet-vastu (P13 Sumeet Vastu, preview only)

Last updated 17 Dec 2026.

## 1. Scope and sources

- **Product.** P13 Sumeet Vastu. Repo `FChecklist/sumeet-vastu`, default branch `main`. Preview only: no production promotion and no custom domain (master note section 13).
- **Window.** 18 Oct 2026 to 17 Dec 2026. GitHub run dates are UTC dates.
- **Master note.** https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md (section 13 covers this product; the branch is on `FChecklist/ops-register` pull request 286, not merged).
- **Registry.** No `tests.csv` rows for this product before this collation. Rows 129, 145 and 146 in `tests.csv` (ops-register) were added on 17 Dec 2026. "Row N" means line N of `tests.csv`.
- **CI source.** Per-repo GitHub Actions snapshot taken 17 Dec 2026 (`gh run list`). Counts are runs, not test cases.
- **Audit files.** Named in master note section 16 (folder `audit-reports-sumv`). Not opened for this document.
- **Repo's own test commands.** Section 7.

## 2. Dated test and check runs

Layer names follow the master note. The CI `test` job runs unit tests (`npm test`) and then the e2e build and tests (`npm run e2e`).

| Date | Layer | What | Count or result | Commit | Source |
|---|---|---|---|---|---|
| 2026-12-17 | unit and e2e (CI) | `test` workflow, branch `feat/owner-spec-req10-17` | 31 runs in window: 26 success, 5 failure. Per-test counts unverified | several (branch) | repo data snapshot |
| 2026-12-17 | unit and e2e (CI) | Failing run on SHA 6eaab9a31 | FAIL, run 50020584234. Step not recorded in master note | 6eaab9a31 | master note section 13 |
| 2026-12-17 | unit and e2e (CI) | Failing run on SHA d33bba97b | FAIL, run 50072100067. Step not recorded in master note | d33bba97b | master note section 13 |
| 2026-12-17 | unit and e2e (CI) | Failing run on SHA 95784caf2 | FAIL, run 50088868942. Step not recorded in master note | 95784caf2 | master note section 13 |
| 2026-12-17 | e2e (CI) | Failing run on SHA 95784caf2 (owner-named) | FAIL at step "Run npm run e2e", run 50088880431 (15:29 UTC) | 95784caf2 | registry row 145; master note section 15 |
| 2026-12-17 | unit and e2e (CI) | Fix commit "test(SUMV): 0.2.12 CI fix: audit-a7 start over waits for its completion" | PASS, runs 50102786896 and 50102796211 (16:35 UTC). Log not read | e1e7b7907 | registry row 146 |
| 2026-12-17 | unit and e2e (CI) | `main` at 118f1657 | success, run 50103434965 (16:38 UTC) | 118f1657 | repo data snapshot |
| 2026-12-17 | independent audit | auditA1 to auditB9 (see table below) | 3 PASS, 14 FAIL, 3 NO VERDICT LINE, among 20 files | several | master note section 16 |

Independent audit files for this product (master note section 16, folder `audit-reports-sumv`). Date is as the note gives it; `unverified` means the note did not find a 2026-12 date in the file.

| Audit file | Head SHA | Verdict | Date |
|---|---|---|---|
| auditA1-b880f62.md | b880f62 | FAIL | unverified |
| auditA2-6eaab9a.md | 6eaab9a | FAIL | unverified |
| auditA3-167ea54.md | 167ea54 | FAIL | unverified |
| auditA4-b548edb.md | b548edb | FAIL | unverified |
| auditA5-ba8f988.md | ba8f988 | PASS | unverified |
| auditA6-9cf5339.md | 9cf5339 | FAIL | unverified |
| auditA8-d33bba9.md | d33bba9 | FAIL | unverified |
| auditA8-e2e-raw.txt | unverified | NO VERDICT LINE | unverified |
| auditA8-e2e-run2.txt | unverified | NO VERDICT LINE | unverified |
| auditA9-95784ca.md | 95784ca | PASS | unverified |
| auditA9-e2e-95784ca.txt | 95784ca | NO VERDICT LINE | unverified |
| auditB1-b880f62.md | b880f62 | FAIL | 2026-12-17 |
| auditB2-6eaab9a.md | 6eaab9a | FAIL | 2026-12-17 |
| auditB3-167ea54.md | 167ea54 | FAIL | 2026-12-17 |
| auditB4-b548edb.md | b548edb | FAIL | 2026-12-17 |
| auditB5-ba8f988.md | ba8f988 | FAIL | 2026-12-17 |
| auditB6-9cf5339.md | 9cf5339 | FAIL | unverified |
| auditB7-4d464c4.md | 4d464c4 | FAIL | unverified |
| auditB8-d33bba9.md | d33bba9 | FAIL | unverified |
| auditB9-95784ca.md | 95784ca | PASS (four new Minor findings) | unverified |

Totals from the table above: 20 files, 3 PASS, 14 FAIL, 3 NO VERDICT LINE. The audit files themselves were not opened.

## 3. CI run counts per workflow in window

Source: `gh run list` snapshot of 17 Dec 2026 (repo data file). All 31 runs fetched are in the window.

| Workflow | In window | Success | Failure | Cancelled or skipped | Oldest to newest (UTC) |
|---|---|---|---|---|---|
| test | 31 | 26 | 5 | 0 | 2026-12-17 to 2026-12-17 |

No CI runs for this repo are recorded before 17 Dec 2026 in the snapshot.

## 4. Latest run per workflow

| Workflow | Date and time (UTC) | SHA | Branch | Result | Run |
|---|---|---|---|---|---|
| test | 2026-12-17 16:38 | 118f1657facab8abd873c220ee94643389dbc372 | main | success | https://github.com/FChecklist/sumeet-vastu/actions/runs/50103434965 |

The snapshot lists the newest run on any branch only.

## 5. Known failures and flaky results

- **Owner-named, fixed.** Run 50088880431 on SHA 95784caf2 failed at step "Run npm run e2e" (job `test`). Fix commit e1e7b7907 passed (runs 50102786896 and 50102796211, 16:35 UTC). The commit title describes a wait-for-completion fix; the job log was not read.
- **Other failing runs in window.** Four failing runs are named in the master note: 50020584234 (SHA 6eaab9a31), 50072100067 (SHA d33bba97b), 50088868942 and 50088880431 (both SHA 95784caf2). The snapshot has 5 failed runs. The fifth is not identified in the master note: unverified.
- **Flaky.** None recorded in the registry for this product.
- **Audit files with no verdict.** `auditA8-e2e-raw.txt`, `auditA8-e2e-run2.txt` and `auditA9-e2e-95784ca.txt` have no PASS or FAIL line (master note section 16).

## 6. How to run each suite

Commands are listed from `package.json`, `README.md` and `.github/workflows/test.yml`. They were not run for this document.

| Suite | Command | Where it is defined |
|---|---|---|
| Unit | `npm test` (runs `node --test`; no install needed) | `package.json`, README "Run tests" |
| Build for e2e | `npm run build` (runs `node scripts/build.js`) | `package.json` |
| Browser e2e (mobile viewports) | `npm install`, then `npm run e2e` (runs build, then `playwright test`) | `package.json`, README |
| CI install | `npm install --no-audit --no-fund` | `.github/workflows/test.yml` |
| CI browser install | `npx playwright install --with-deps chromium` | `.github/workflows/test.yml` |
| CI version check | `test "$(node -p "require('./dist/version.json').commit")" = "${GITHUB_SHA:0:7}"` | `.github/workflows/test.yml` |

## 7. Gaps and owner test steps still open

- **Phone test with the owner's plans (T4, open).** Sumeet Vastu with three of the owner's own plans on a phone (master note section 19).
- **Benchmark plans (T5, open).** 20 to 30 test floor plans, 10 or more CAD PDFs, for the plan-reading benchmark (master note section 19).
- **Production.** Preview only. No production promotion and no custom domain (master note section 13).
- **Security.** No SAST, DAST or pen-test record for this product in the registry (master note section 20).
- **Performance.** No budget or load measurement (master note section 20).
- **Registry history.** No registry rows before 17 Dec 2026.

## 8. Source problems and unverified values

- **VERSION and commit title disagree.** The `VERSION` file on `origin/main` reads `0.2.12`. The head commit 118f1657 is titled "feat(SUMV): v0.1.3 map layer, inner walls, PDF intake, objects hidden (#3)". Owner to confirm the version in use.
- **Audit count.** Master note section 13 says 22 audit files; master note section 16 lists 20 (17 A and B rounds plus 3 e2e outputs). This document uses the section 16 list.
- **Missing audit round.** The fix commit e1e7b7907 is titled "audit-a7 start over", and commit d33bba97b is titled "0.2.11 audit A7". No audit A7 file appears in master note section 16.
- **Fifth failing run.** Not identified in the master note (see section 5).
- **Audit files not opened.** All audit files in section 2 were cited from the master note.

## 9. Master note

https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md
