# HDRezka Tracker — Google Edition

**Canonical repository:** `BeautyNadolice/GoogleHdRezka`  
**Canonical branch:** `main`  
**Source version:** `0.1.8-dev`  
**Current source scope:** Google Apps Script Web App (backend + HTML frontend), tests, sanitized fixtures, contracts and handoff documentation.

## What runs the application

The user-facing page is served by the existing **Google Apps Script Web App**:

- `Index.html` — frontend rendered by Apps Script HtmlService.
- `Code.gs` — server-side application logic, called by the frontend through `google.script.run`.
- `appsscript.json` — Apps Script V8 manifest and source deployment settings.
- Google Drive — canonical private `library.json` and backup JSON files.
- Google Sheets — operation/synchronization logs.

GitHub is the source-code repository and change history. It is **not** the live website, the user's library database, or the Apps Script runtime. A commit to GitHub does not update the deployed Web App automatically.

## Current repository state — 2026-12-29

- The reviewed rich-metadata implementation was merged into `main` in PR #1.
- Merge commit: `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`.
- PR: https://github.com/BeautyNadolice/GoogleHdRezka/pull/1
- CI run `51838223134`: all steps in `node-contracts` completed successfully.
- The main branch contains the Google Apps Script backend, frontend, rich metadata parser/preview, data contracts, sanitized HTML fixtures and regression tests.
- Metadata enrichment remains **read-only preview**. The batch acquisition/commit path is not complete.
- The frontend library is a card grid: two columns on wide screens, one column on narrow screens. The filtered/sorted list is built first and rendered in DOM order, left-to-right, row-by-row.
- The source repository still has historical non-main branches. Keep `main` canonical; delete obsolete branches only after confirming their unique work is preserved. The current connected GitHub action set does not expose a branch-delete operation.

## Historical branch preservation

Unique files from all divergent historical branches have been copied into `archive/branch-preservation-2026-12-29/` as read-only reference snapshots. Review `archive/branch-preservation-2026-12-29/README.md` before deleting non-main branches. Archived files are not active application source and must not overwrite the root Google Edition files.

## Repository layout

- `Code.gs` — Apps Script backend: Drive library access, locking, validation, merge, imports, backups, logs, read-only resource inspection and metadata preview.
- `Index.html` — Ukrainian dashboard and card-based library UI.
- `appsscript.json` — Apps Script V8 manifest.
- `tests/` — local/CI contract tests.
- `tests/fixtures/` — sanitized test-only source HTML.
- `RICH_METADATA_DATA_CONTRACT.md` — field ownership, matching and merge contract.
- `RICH_METADATA_IMPLEMENTATION_PLAN.md` — implementation scope and known gaps.
- `RICH_METADATA_PROGRESS_LOG.md` — chronological engineering notes.
- `PROJECT_INSTRUCTION.md` — canonical operating and safety instructions.
- `HANDOFF_CURRENT_RU.md` — concise transfer brief for another chat/developer.

## Data and security boundaries

Never commit or upload:
- the user's real `library.json`, exports of the live library, personal statuses/progress/notes/ratings;
- browser cookies, session data, authorization headers, OAuth tokens, API keys or Apps Script Script Properties;
- private Drive/Sheet IDs, private HTML captures containing account/session information, or unredacted diagnostic exports.

Sanitized fixtures and source code are allowed. A sample file is not a substitute for the live library.

## Critical safeguards

- Do not run `setupGoogleEdition()` blindly. First inspect the existing Apps Script project's resources with `inspectGoogleEditionResources()`.
- Do not create another Apps Script project, deployment, Drive root, library or parallel dataset.
- Do not run live import, sync, restore or deployment without explicit authorization.
- Preserve record IDs, HDRezka IDs, original ordering, all user-owned fields and unknown fields.
- Never let source metadata overwrite personal status, progress, notes, ratings, favorites or timestamps.
- `date` is a legacy field; premiere date belongs in `releaseDate`.
- Match metadata by canonical-page `titleId`; do not confuse it with local row `id` or legacy `rezkaId`.
- Missing source values are omitted, not converted to empty values that erase existing data.
- Use IMDb only; do not parse or store Kinopoisk.
- `franchiseUrl` must be a real separate franchise page URL; never fall back to the current title URL.
- The primary domain is `rezka.ag`; approved mirrors are `hdrezka-home.tv`, `www.hdrezka-home.tv`, and `hdrezkavktest.org`. Do not block the primary domain or allow arbitrary lookalike hosts.
- A 400 ms delay is not mandatory by default. Keep delay configurable and account for differences between the primary domain and mirrors.

## UI contract

- All interface labels, controls, messages, headings, filters and empty states must be Ukrainian.
- Metadata values (titles, original titles, descriptions, genres, country names, translator names, etc.) remain exactly as received from HDRezka.
- Keep international labels such as IMDb and Premium unchanged.
- Desktop/wide layout: two columns, populated row-wise: item 1 left, item 2 right, item 3 next row left, item 4 next row right.
- Narrow/mobile layout: one column, preserving the same sequence.
- Apply filtering and sorting to the complete list before laying it out. Never sort columns independently or use CSS multi-column flow.
- Film entries must not show series-only personal season/episode controls.
- Keep catalogue season/episode data, selected episode, watched-episode markers and player resume position as distinct concepts.
- Do not automatically overwrite manually chosen status/progress or assign a default personal rating.

## Live update procedure

1. Inspect and test the source on `main`.
2. Run the repository tests and review the diff.
3. Audit the existing main Apps Script project and its resource inventory.
4. Only with explicit authorization, copy the verified source into that existing project while preserving Script Properties and deployment identity.
5. Update the existing Web App deployment only when explicitly requested.
6. Verify the live page separately. GitHub CI does not verify Apps Script runtime or the live deployment.

See `PROJECT_INSTRUCTION.md`, `HANDOFF_CURRENT_RU.md`, `RICH_METADATA_DATA_CONTRACT.md`, `RICH_METADATA_IMPLEMENTATION_PLAN.md` and `RICH_METADATA_PROGRESS_LOG.md`.
