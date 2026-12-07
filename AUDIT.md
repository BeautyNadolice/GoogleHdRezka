# HDRezka Tracker — Google Edition source audit

**Audit date:** 2026-12-05  
**Repository:** `BeautyNadolice/GoogleHdRezka`  
**Branch:** `main`  
**Source version:** `0.1.8-dev`  
**Audit type:** read-only source review followed by limited source corrections  
**Live Apps Script / Drive:** not accessed or modified

## 1. Scope and evidence boundaries

Reviewed the current Google Edition repository tree:

- `Code.gs`
- `Index.html`
- `appsscript.json`
- `README.md`
- `tests/merge-contract.test.js`
- `tests/TEST_PLAN.md`

The repository contains one branch, `main`. Its latest pre-audit commit was `1f32dbfdf342a36e53767bcde5b869b248952e04` with the message `docs: remove parallel test environment from verification plan`.

This audit does **not** prove the source is synchronized to the live Apps Script project. No Apps Script editor/runtime, Script Properties, actual Drive folder, live `library.json`, Sheets logs, or deployment settings were accessible through the connected tools. No Drive write, import, restore, setup, or deployment was performed.

## 2. Source-confirmed findings

| ID | Priority | Finding | Evidence / impact |
|---|---|---|---|
| GAS-UI-01 | P1 | Edit buttons referenced an undefined `openEdit()` function while the form implementation was named `openModal()`. | Editing a library row could fail at click time. Fixed by adding an `openEdit(id)` wrapper. |
| GAS-UI-02 | P2 | Google UI was a light Russian prototype, not the approved 2026-12-05 dark Ukrainian dashboard. | It did not match the user's accepted design direction. Updated to dark navy/violet UI, Ukrainian labels, compact stats, distribution panels, table layout, and status chips. |
| GAS-UI-03 | P2 | Legacy waiting statuses were presented as separate Russian labels. | UI now groups `Жду перевод` and `Жду следующий сезон` under **Очікую нові серії** without rewriting stored values. |
| GAS-UI-04 | P2 | The UI had no distinct `Не зацікавило` option. | Added the new UI status option; it is only stored when the user explicitly selects it. Existing `Брошено` remains distinct and is labelled as a legacy state. |
| GAS-DATA-01 | P1 | Read-back checks after writes compared only `entries`, not the complete `library.json` document. | A write could theoretically alter top-level metadata without the read-back comparison detecting it. Save, initial JSON import, HTML import, and restore now compare the complete parsed document with the intended document. |
| GAS-DRIVE-01 | P1 | Backup folder ID was used without confirming that the folder belonged to the main app root. | A misconfigured Script Property could direct backups to an unrelated folder. Backup listing and backup creation now verify parent-folder scope. |
| GAS-OPS-01 | P1 | There was no read-only inventory function for the existing Script Properties and Drive resources. | Added standalone `inspectGoogleEditionResources()`; it can be copied alone into the existing main Apps Script editor before a source sync. It reports property presence, root/library/backup/log availability, and library count without returning IDs or writing data. |
| GAS-LOG-01 | P2 | Empty history response returned `eventsUrl`, while UI read `url`. | The empty-history response now includes `url` consistently. |
| GAS-OPS-02 | P1 | `setupGoogleEdition()` can create resources when Script Properties/resources are missing. | It must not be run before the existing main project and Drive state are inspected. The new inspector is the first step; this audit did not run setup. |

## 3. UI decisions now represented in source

- Dark navy interface with violet accents, compact cards, status/type summaries, and table-based library.
- Entire UI direction is Ukrainian; source titles and user data remain unchanged.
- Google Drive status is shown only after a successful library read.
- HDRezka is labelled as a **manual saved-HTML import** source. The UI does not claim that Apps Script has direct HDRezka authorization.
- **Продовження** is explicitly shown as not connected; no fake count or automatic additions are shown.
- The library sort control is labelled **Порядок бібліотеки**, because the current ordering is not a dedicated last-viewed timestamp sort.
- Header and sidebar art reference the existing Vercel static asset paths. This is a temporary static-image dependency only; no Vercel API/backend is used. Image loading inside Apps Script HtmlService remains unverified.

## 4. Data and security safeguards confirmed in source

- `saveEntries()` checks `expectedUpdatedAt` under ScriptLock.
- Save/import/restore paths create a backup before writing.
- Initial JSON import rejects a non-empty target.
- HTML parser rejects missing/unrecognized rows and duplicate IDs rather than committing a partial parse.
- Merge preserves stored user-owned fields and unknown fields from existing records.
- `appsscript.json` source declares V8, `executeAs: USER_DEPLOYING`, and `access: MYSELF`.
- Actual deployed Web App access settings are not proven by the manifest alone.

## 5. Remaining risks / not verified

1. **Main Script Properties and Drive resources:** run `inspectGoogleEditionResources()` in the already designated main Apps Script project. Do not run `setupGoogleEdition()` first.
2. **Live library state:** the user-visible Vercel screenshot showed 426 entries. This does not establish the entry count or state of the Google Edition's Drive library.
3. **Apps Script runtime:** source syntax is valid, but the live Web App has not been tested with the updated source.
4. **Deployment permissions:** verify the existing deployment is owner-only and executes as the deploying owner; do not create another deployment.
5. **Artwork:** confirm the external static image URLs load inside HtmlService. If not, embed the same image bytes into the main Apps Script source; do not create a second asset folder/environment.
6. **Logging:** `logEvent_` and `logRun_` intentionally catch logging errors so they do not mask the primary operation. Actual append behavior in the main Sheets remains unverified.
7. **Restore:** source validates the selected backup and read-backs entries; full-document comparison is now used after the restore write. A live restore has not been attempted.
8. **New episode count semantics:** the current counter includes records with `availableUpdate` regardless of user status. This behavior is retained from the earlier implementation and remains a product rule to review; no data was changed.
9. **Direct HDRezka fetch:** not implemented. The recorded feasibility check encountered an Anubis/CAPTCHA challenge. Continue using the saved-HTML flow; do not attempt anti-bot bypass.

## 6. Verification performed for this source update

- `Code.gs` syntax compilation: PASS.
- Inline JavaScript syntax compilation: PASS.
- Ten in-memory contract assertions: PASS (merge, preservation of status/note/rating/unknown fields, duplicate incoming/existing HDRezka IDs, and top-level metadata).
- DOM ID reference check: PASS; no missing IDs.
- No live Apps Script, Drive, Sheets, deployment, import, or write test was performed.

## 7. Operational conclusion

The Google Edition source has been updated on the single `main` branch. It is **not yet a verified live Apps Script release**. The next required action is the read-only inventory in the existing main Apps Script project, followed by review of its redacted result. Do not run setup, import, restore, or deploy before that review.

The Vercel application is a separate reference/rollback edition. Its Nightscape visual update was approved and published on 2026-12-07; no Vercel changes were part of this Google source update.


## 6. Addendum — approved Nightscape artwork (2026-12-07)

### Evidence
- The Vercel repository `BeautyNadolice/hdrezka-tracker` `main` contains both approved WebP assets:
  - `public/images/hdrezka-main-nightscape-4x.webp` (5736 × 3548).
  - `public/images/hdrezka-sidebar-nightscape-4x.webp` (1360 × 3548).
- Vercel Production commit: `94b32abff2ee15c1e0efbe05bc58a3569e741043`.
- Production deployment: `dpl_FLmnQTnn4nnZHduZnCJ2Hj9M83KK`, state `READY`, alias `hdrezka-tracker.vercel.app`.
- The user reviewed the Production screenshot and approved the result (“super”).

### Google source action
- `Index.html` now references the main Nightscape crop for the dashboard background and hero, and the vertical crop for the sidebar.
- Dark overlays preserve contrast; the sidebar artwork is hidden on narrow mobile layouts.
- `tests/ui-contract.test.js` was updated to require both new filenames and reject the superseded desktop filenames.
- Exact mapping and constraints: `ARTWORK_REFERENCE_2026-12-07.md`.

### Status / limits
- **Implemented in Google GitHub source:** YES.
- **Test assertion updated:** YES.
- **`tests/merge-contract.test.js` assertions:** PASS in an isolated JavaScript harness with synthetic in-memory fixtures; no real library file was read.
- **`tests/ui-contract.test.js` assertions:** PASS in an isolated JavaScript harness against current `Index.html`.
- **Full Node CLI suite in a local checkout:** NOT RUN / pending.
- **Copied to the existing Apps Script editor:** NO.
- **Existing Apps Script deployment updated:** NO.
- **HtmlService image loading:** NOT VERIFIED.
- **Drive/Sheets/live library:** not accessed or changed.
- No Google runtime, Drive write, import, restore or deployment was performed.

This is a targeted visual-source update, not a new general audit and not a change to the Google data contract or backend.
