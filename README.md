# HDRezka Tracker — Google Edition

**Source version:** 0.1.8-dev  
**Repository:** `BeautyNadolice/GoogleHdRezka`  
**Branch:** `main`  
**Scope:** the single designated Google Apps Script Web App and its one existing Google Drive library.

This repository is the source of the Google Edition. It is not a second application environment. Vercel remains a separate reference/rollback edition. Its Nightscape visual update was explicitly approved by the user on 2026-12-07; do not make further Vercel changes unless separately requested.

## Source files

- `Code.gs` — Apps Script backend: Drive library read/write, ScriptLock, optimistic concurrency, validation, merge, HTML/JSON import, backup/restore, operation logs, and read-only resource inspection.
- `Index.html` — Ukrainian dark dashboard, status filters, statistics, library table, manual add/edit, saved-HTML import, operation history, and backup restore.
- `appsscript.json` — Apps Script V8 manifest. Source settings specify `USER_DEPLOYING` and `MYSELF`; the actual deployed Web App settings still need to be verified in the existing project.
- `tests/` — local source/contract checks only. They must use in-memory fixtures and must never write synthetic data to the real Drive library.

## Main-project boundary

- There is **one** main Apps Script project, **one** main Drive library, and this repository's `main` branch.
- Do not create another Apps Script project, Web App deployment, Drive folder, test library, or parallel dataset.
- Do not change the existing deployment URL or deployment identity as part of a source update.
- Do not change the Vercel application, its repository, deployment, data, or settings.
- Do not put personal `library.json`, cookies, OAuth tokens, API keys, Script Property values, or private Drive IDs in GitHub.
- The current source version is not proof that the live Apps Script deployment has been updated.

## Critical safety rule before setup or import

**Do not run `setupGoogleEdition()` blindly.** It can create Drive folders, a backup folder, a spreadsheet, and an empty `library.json` when properties/resources are missing. First run the new read-only `inspectGoogleEditionResources()` from the editor of the already designated main Apps Script project and review its result. The inspector is standalone: it can be copied by itself into the existing main Apps Script editor before the rest of the source is synchronized. It does not write or create anything and does not return Drive IDs.

If any Script Property is absent, a folder is missing, multiple `library.json` files exist, the JSON is invalid, or the backup folder is outside the root folder, stop. Do not initialize, import, or repair resources until the existing state is understood.

## HDRezka import

- Direct `UrlFetchApp` retrieval is not used. The recorded feasibility check returned an Anubis/CAPTCHA challenge instead of the authenticated library page.
- The supported flow is user-assisted: open the user's library in a normal browser session, save the complete page as HTML, preview the parsed records, review counts and sample rows, then explicitly confirm import.
- The parser rejects missing containers, unrecognized rows, corrupted titles, invalid IDs, duplicates, and incomplete input. Do not weaken the gate to force an import.
- No automatic scheduler, OAuth integration, background browser automation, or direct cookie collection is included in this Google Edition.

## Data safeguards

- Preserve entry IDs, HDRezka IDs, original order, user statuses, notes, ratings, timestamps, unknown entry fields, and top-level `library.json` metadata.
- Legacy stored values `Жду перевод` and `Жду следующий сезон` are displayed under the single Ukrainian UI label **Очікую нові серії**. Stored values are not migrated.
- Legacy `Брошено` is shown as **Припинив перегляд (старий статус)**. It is not silently mapped to **Не зацікавило**.
- **Не зацікавило** is a new UI status option; it is only written when the user explicitly selects it.
- Every write/restore uses ScriptLock, checks the expected library revision where applicable, creates a backup first, writes, then verifies the complete document by read-back.
- The initial JSON import is permitted only when the target library is empty. A non-empty library is rejected; it is never overwritten by the initial-import path.

## UI implementation

The Google Edition now follows the approved 2026-12-05 direction: dark navy panels, violet accents, compact status cards, status/type summaries, Ukrainian labels, and a table-based library view. HDRezka is accurately labelled as a **manual HTML import** source; the UI does not claim that the Google Edition has direct HDRezka authorization. The **Продовження** card states that continuation search is not connected rather than showing a fabricated count.

The header and sidebar now reference the approved Nightscape assets documented in `ARTWORK_REFERENCE_2026-12-07.md`: `hdrezka-main-nightscape-4x.webp` and `hdrezka-sidebar-nightscape-4x.webp`. This is a static-image dependency only; no Vercel backend/API is used by Google Edition. Actual image loading inside Apps Script HtmlService remains unverified. If blocked, embed the same image bytes into the existing main Apps Script source; do not create another environment or data folder.

## Local verification status — 2026-12-05

- Apps Script source syntax compilation: PASS.
- Inline browser JavaScript syntax compilation: PASS.
- Ten in-memory merge/validation/metadata contract assertions: PASS.
- DOM reference check: no missing element IDs.
- The source manifest says owner-only, execute-as-deployer.
- **Not verified:** live Apps Script runtime, actual Script Properties, actual Drive root/library/backup folder, Sheets logging, deployed access settings, image loading inside HtmlService, or any live write/restore/import.
- The live resource inventory function is `inspectGoogleEditionResources()`. Run it only in the already designated main project and share its redacted result before any setup/import/write.

See [PROJECT_INSTRUCTION.md](PROJECT_INSTRUCTION.md), [AUDIT.md](AUDIT.md), [CHANGELOG_2026-12-05.md](CHANGELOG_2026-12-05.md), and [tests/TEST_PLAN.md](tests/TEST_PLAN.md) for operating rules and evidence.


## Approved visual baseline — 2026-12-07

The user approved the Nightscape artwork after reviewing the live Vercel Production screenshot. Google `Index.html` now references the same main and sidebar crops. See [`ARTWORK_REFERENCE_2026-12-07.md`](ARTWORK_REFERENCE_2026-12-07.md) for asset paths, dimensions, production commit/deployment evidence and the remaining HtmlService verification gate. This is a source-only update; the existing Apps Script deployment has not been updated.


## Data-loss safeguard — 2026-12-08

The backend now rejects ordinary `saveEntries()` requests that omit an existing HDRezka record. This protects source records against accidental removal by an incomplete client payload. Manual records can still be deleted normally. The guard does not change HTML import merge behavior or explicit backup restoration. The current source-only contract checks pass; live Apps Script deployment remains unchanged.
