# Google Edition — main-project verification plan

This plan applies to the single designated main Apps Script project and its one real Drive library. It does not authorize or require another project, deployment, folder, test library, or test dataset. Local automated checks may use synthetic in-memory fixtures only.

## 1. Local source checks

- [x] Compile `Code.gs` syntax in a V8-compatible JavaScript parser.
- [x] Compile the inline JavaScript in `Index.html`.
- [x] Check all JavaScript DOM ID references against the HTML; no missing IDs.
- [x] Merge preserves stored status, note, rating, unknown entry fields, and stable IDs.
- [x] Duplicate incoming HDRezka IDs are rejected.
- [x] Duplicate existing HDRezka IDs are rejected.
- [x] Top-level `library.json` metadata is preserved by parsing.
- [x] Full-document read-back comparisons are used after save/import/restore writes.
- [x] UI displays legacy waiting statuses under one Ukrainian label without changing stored values.
- [x] Edit controls call a defined `openEdit()` handler.
- [x] `tests/ui-contract.test.js` is present; its assertions cover DOM references, status mapping, the approved Nightscape main/sidebar asset names, rejection of superseded desktop asset names, and the edit handler.
- [ ] Run the repository's complete Node test files in a local checkout and record the exact output.

## 2. Read-only inspection of the existing main Google project

Before setup, import, or any write:

1. Open the already designated main Apps Script project. Do not create another project.
2. Copy the standalone `inspectGoogleEditionResources()` function into the existing main Apps Script editor and run it.
3. Review the report:
   - presence of `ROOT_FOLDER_ID`, `BACKUP_FOLDER_ID`, and `LOG_SHEET_ID`;
   - root folder exists and contains exactly one `library.json`;
   - `library.json` parses and its entry count / updatedAt are plausible;
   - backup folder exists and belongs to the same root folder;
   - log spreadsheet exists and contains `SYNC_RUNS` and `SYNC_EVENTS`.
4. The inspector is read-only. It must not be changed into an initializer or return actual IDs.
5. If any property/resource is missing or ambiguous, stop. Do not run `setupGoogleEdition()` and do not create replacements until the current state is understood.

## 3. Main-project runtime checks

Perform only after the read-only inventory is reviewed and only with the user's explicit approval for each operation that writes data.

- Confirm the existing deployment executes as the owner and is accessible only to the owner. Do not create a second deployment.
- Confirm the current main Drive library and preserve its existing count, IDs, order, and user-owned fields.
- Confirm the backup folder is within the main application root.
- Check page load, filters, sorting, table rendering, edit, manual add, and delete behavior. Any live test record requires explicit approval and a documented cleanup/read-back.
- For HTML import, preview first; compare source row count, parsed count, skipped count, duplicates, and sample titles. Do not commit partial/unrecognized input.
- For JSON initial import, proceed only if the existing main target is genuinely empty. The non-empty target must be rejected.
- Verify backup creation, full-document read-back, and restore only after an approved backup/restore plan.
- Verify `SYNC_RUNS` and `SYNC_EVENTS` append real operation records; do not treat swallowed logging exceptions as proof of successful logging.
- Check the desktop and mobile layouts, including external artwork loading inside HtmlService.

## 4. Explicitly prohibited

- No second Apps Script project or deployment.
- No second Drive library, test folder, or test dataset.
- No running `setupGoogleEdition()` before inspection.
- No import into a non-empty target.
- No synthetic records written to the real library.
- No live sync or Drive write merely to prove that a button works.
- No changes to Vercel Production, its GitHub repository, or its data.

## 5. Reporting discipline

Distinguish source checks, local tests, live Apps Script runtime, Drive/Sheets behavior, deployment settings, and actual user-visible verification. Mark a check passed only after observing that exact result.


## 6. Approved artwork update — 2026-12-07

- [x] Google `Index.html` references `hdrezka-main-nightscape-4x.webp` and `hdrezka-sidebar-nightscape-4x.webp` from the approved static host.
- [x] UI contract assertions updated to require those filenames and reject the old `hdrezka-desktop-header.jpg` / `hdrezka-desktop-sidebar.webp` references.
- [ ] Run `node tests/ui-contract.test.js` and the complete Node test suite after this source update; record exact output.
- [ ] Verify both image requests inside the existing Apps Script HtmlService runtime. Do not create a second project or deployment.
- [ ] If HtmlService blocks external images, embed the same approved bytes into the existing Apps Script source; no new Drive folders or environments.

Reference: `ARTWORK_REFERENCE_2026-12-07.md`. Source update only; live Apps Script remains unchanged.


### 2026-12-07 source test result

- [x] Execute `tests/merge-contract.test.js` assertions against current `Code.gs` in an isolated JavaScript harness with synthetic in-memory fixtures only — PASS.
- [x] Execute `tests/ui-contract.test.js` assertions against current `Index.html` in an isolated JavaScript harness — PASS.
- [ ] Run the complete repository test suite with the Node CLI from a local checkout and record exact output.
- [ ] Verify artwork inside the existing HtmlService runtime.


## 7. Source-record deletion guard — 2026-12-08

- [x] Ordinary `saveEntries()` rejects removal of an existing HDRezka-sourced record (identified by `source === HDRezka` or a `rezkaId`).
- [x] Ordinary deletion of manual records remains permitted.
- [x] Retaining an existing HDRezka record remains permitted.
- [x] Contract assertions executed in an isolated V8 harness against current GitHub source; no real `library.json` was accessed.
- [ ] Run the complete Node CLI test files from a local checkout.
- [ ] Verify the change in the existing Apps Script runtime only after the read-only resource inventory and explicit live-update approval.


## 8. Sanitized metadata HTML fixtures — 2026-12-12

- [x] Add minimized Doctor Stone page markup containing the confirmed title, original title, IMDb-only score/votes, release date, country, genres, quality, age, duration, poster and trailer action selectors.
- [x] Add minimized film markup containing the confirmed title/original title, IMDb-only score/votes, poster structure, translator IDs, active marker and Premium marker.
- [x] Add `tests/fixtures/safety-check.test.js` to reject account/session fields, token-like fields, account navigation and scripts in fixture HTML.
- [ ] Run `node tests/fixtures/safety-check.test.js` from a local checkout and record exact output.
- [ ] Run `node tests/metadata-enrichment.test.js`, `node tests/merge-contract.test.js`, `node tests/ui-contract.test.js`, and the fixture safety check from a local checkout.
- [ ] Build and test the parser against these fixtures only after its implementation is reviewed. Do not claim parser coverage from the fixture-presence checks.
- [ ] Add further page-template fixtures for series and cartoons before treating those templates as supported.

Fixture files are minimized selector-preserving extracts, not full raw captures. Values not directly confirmed by source inspection must not be added as fixture facts. Raw user-supplied HTML captures remain outside GitHub.


## 9. First conservative HTML parser — 2026-12-12

- [x] Add `parseHdrezkaMetadataHtml_(html, options)` as a pure Apps Script V8 helper. It does not fetch pages, access Drive, or mutate the library.
- [x] Restrict canonical page URLs to the inspected HDRezka domains; reject arbitrary external page hosts.
- [x] Extract only confirmed title/original title, poster, IMDb score, labeled release date/year, country, genre spans, quality, age, duration and translator IDs/labels/language/Premium/active markers.
- [x] Keep IMDb isolated to `.b-post__info_rates.imdb`; do not inspect Kinopoisk or World Art rating blocks.
- [x] Do not fabricate trailer URLs from `.show-trailer[data-id]`.
- [x] Add fixture-based parser assertions to `tests/metadata-enrichment.test.js`.
- [ ] Execute parser and repository Node tests in GitHub Actions or a local checkout; no successful run has been observed yet.
- [ ] Review parser behavior on additional series/cartoon templates and real browser-captured sanitized fixtures.
- [ ] Do not connect this parser to import/sync or any production write path until the parser tests pass and a separate preview-only integration is reviewed.

## 10. Integrated parser-to-preview regression — 2026-12-12

- [x] Add one in-memory end-to-end contract: sanitized HDRezka series fixture → metadata parser → metadata-only enrichment preview.
- [x] Assert stable record identity and library count; no new record may be appended.
- [x] Assert rich source metadata (IMDb, translators, franchise, season navigation, selected episode and schedule) reaches the existing record.
- [x] Assert personal status, progress, selected dubbing, note, rating, favorite, timestamps and unknown custom data remain unchanged.
- [x] Assert the input library object is not mutated.
- [ ] Execute the expanded workflow and review all four CI steps.
- [ ] This remains a pure in-memory preview test; it does not exercise Drive persistence or live Apps Script runtime.


## 11. Source catalogue position vs. personal watch progress — 2026-12-12

- [x] Confirm from Vercel reference source that `season` / `episode` are parsed from saved-list `.td.info`, while the watched marker is title-level only.
- [x] Keep `season` / `episode` in the HDRezka source-owned merge allowlist.
- [x] Add `userProgress` to the explicit user-owned merge fields; exclude it from source and metadata-enrichment allowlists.
- [x] Add merge regression coverage: source episode advances while existing personal progress, status and note remain unchanged.
- [x] Separate Details display labels: HDRezka list position is not labelled as personal progress; explicit `userProgress` has its own section.
- [x] CI run #144 passed all four checks on the UI contract commit before the final suffix-formatting correction.
- [x] CI runs #145 and #146 passed; #146 includes the final UI source-position formatting regression test and all four workflow steps.
- [x] Add editor controls for explicit `userProgress`, positive-integer validation, partial-pair rejection and explicit clearing; do not infer it from HDRezka's selected episode or list position.
- [x] Add backend `validateEntries_()` checks for userProgress object shape, positive integer season/episode and a parseable timestamp.
- [x] Add UI/merge regressions for editing, adding and clearing personal progress while preserving source fields, legacy sourceSite and unknown fields.
- [x] CI run #159 passed all four workflow checks, including progress editor add/edit/clear, partial-input rejection and backend validation.
- [ ] Verify the source's latest available episode/count semantics before deriving remaining episodes.
- [ ] Keep `totalEpisodes` unchanged until its meaning and origin are verified.
- [ ] Do not migrate existing records; read-only inventory found no usable episode progress in legacy fields.

## 12. Episode selector and tri-state availability — 2026-12-12

- [x] Parse complete selector episode lists separately from selected player episode and schedule rows.
- [x] Correct parser: only explicit `.exists-episode` sets `available: true`; missing marker is omitted/unknown, not `false`.
- [x] Test future/unmarked schedule rows on Horton and Returner's Magic remain without an `available` property.
- [x] Add same-season card summary from explicit userProgress and a contiguous selector list only.
- [x] Suppress estimates for season mismatch, gaps, invalid sequences, and a higher schedule episode explicitly marked available.
- [x] Keep `totalEpisodes`, selected player episode, and unmarked schedule rows out of remaining-count calculation.
- [x] CI #164 passed all four checks, including the selector-summary UI regression.
## 13. Standard live-action series selector/schedule distinction — 2026-12-13

- [x] Inspect user-supplied saved HTML for ordinary series “Бажа” (ID 93144).
- [x] Confirm 3 selector seasons with 12/12/10 entries and 34 schedule rows carrying explicit `.exists-episode` markers.
- [x] Confirm every selector season/episode identity matches a marked schedule row in this capture.
- [x] Assert selector entries do not receive `available` or `playable` values from membership.
- [x] Assert active selector S1E1 differs from schedule `current-episode` S3E10; do not infer playback or personal watch progress from either.
- [x] CI #170 passed all four workflow checks on the corrected capture-derived regression test.
- [ ] Continue collecting distinct ordinary-series, anime and cartoon captures before claiming universal template or complete-snapshot coverage.
- [ ] Keep system “Нові серії” derivation blocked until completeness/health and season-transition rules are independently verified.