# HDRezka Tracker — Google Edition: canonical project instructions

**Updated:** 2026-12-29  
**Repository:** `BeautyNadolice/GoogleHdRezka`  
**Canonical branch:** `main`  
**Source version:** `0.1.8-dev`

## 1. Canonical architecture

There is one intended live application: the existing Google Apps Script Web App.

- `Index.html` is the HtmlService frontend.
- `Code.gs` is the Apps Script backend.
- Frontend-to-backend calls use `google.script.run`.
- `appsscript.json` configures the Apps Script V8 project.
- Google Drive holds the private canonical `library.json` and backup JSON files.
- Google Sheets holds operation/synchronization logs.
- GitHub `main` stores source code, tests, sanitized fixtures and project documentation. It does not host the live page or the user's personal library.

A GitHub merge or commit does not update the live Apps Script project or its deployment.

## 2. Current baseline

On 2026-12-29, PR #1 (rich metadata parser, preview UI, contracts, fixtures and tests) was merged into `main`. Merge commit: `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`.

CI run `51838223134` completed successfully. Its `node-contracts` job passed fixture safety, metadata parser/merge contracts, read-only preview entry point, merge contract and UI contract.

The metadata workflow is still preview-only. Do not claim that batch Stage 5D transfer, metadata commit, full per-episode capture, or live deployment has been completed.

The frontend library is a row-major two-column card grid on wide screens and a one-column layout on narrow screens. Filtering and sorting happen before the array is rendered. The order is item 1 left/item 2 right, then item 3 left/item 4 right. Mobile preserves the same DOM sequence.

## 3. Safety boundaries

- Never create another Apps Script project, deployment, Drive root, live library, or parallel dataset.
- Never run setup, import, sync, restore or deploy against the live system without explicit user authorization.
- Do not change the live deployment URL, execution identity, access policy or Script Properties casually.
- Before any live work, inspect the existing project and run the read-only `inspectGoogleEditionResources()` function. Review its redacted output first.
- Do not run `setupGoogleEdition()` blindly; it can create Drive resources.
- Use local/in-memory fixtures for tests. Tests must never write synthetic data to the real Drive library.
- Preserve backups, ScriptLock, optimistic concurrency checks and full-document read-back verification on every write path.
- If a write result is uncertain, inspect actual Drive state before retrying.

## 4. Never publish private data

Do not commit to GitHub or include in handoff archives:
- live `library.json` or personal library exports;
- user statuses, progress, notes, ratings, favorites, watch timestamps;
- cookies, tokens, session IDs, authorization headers, credentials, API keys;
- private Drive/Sheet IDs or Script Property values;
- raw saved pages or diagnostic reports that may contain account/session data.

Use sanitized fixtures with synthetic or anonymized values only. Keep code, contracts, test plans and redacted reports.

## 5. Data ownership and merge rules

Source-owned metadata and user-owned fields must remain separate.

User-owned fields include status, progress, notes, ratings, favorites, watched timestamps and all equivalent legacy keys. A metadata refresh must never overwrite them. Preserve unknown fields.

Identity:
- `titleId` is the numeric ID from the canonical HDRezka title-page URL.
- It is not the local row `id` and not legacy `rezkaId`.
- Metadata enrichment matches by `titleId`; URL fallback is allowed only under the documented contract.
- Preserve the existing local `id`, legacy `rezkaId`, order and user fields during enrichment.

Missing values:
- Omit absent source fields.
- Do not replace missing values with empty arrays, empty strings or null if doing so could erase known data.
- Preserve legacy `date`; premiere date belongs in `releaseDate`.
- Do not invent personal status, progress or ratings for newly added entries.

Episode/progress semantics:
- Season navigation and episode catalogue are source data.
- Selected/current episode on a page is not proof of personal viewing progress.
- Watched-episode markers are a separate signal.
- Player `resume` position is a separate signal and may be absent or stale.
- Never collapse these into one field or silently replace manual progress with inferred progress.

Other metadata:
- IMDb only. Do not parse, store or use Kinopoisk.
- `franchiseUrl` must point to a real separate franchise page. Never use the current title URL as a fallback.
- Preserve source-language metadata values exactly; only UI chrome is translated.

## 6. HDRezka domain policy

Primary domain: `rezka.ag`. Approved mirrors: `hdrezka-home.tv`, `www.hdrezka-home.tv`, `hdrezkavktest.org`.

Do not block the primary domain. Do not allow arbitrary subdomains, plain HTTP or lookalike domains. Do not bypass anti-bot controls.

A 400 ms delay is not a global default requirement. The user tested the primary site without delay and reported no errors; earlier errors may have been mirror-specific. Keep delay configurable and do not slow the primary domain without evidence.

## 7. UI contract

- All UI labels, navigation, controls, headings, filters, status labels, messages and empty states are Ukrainian.
- Titles, original titles, descriptions, genres, country names, translation/dubbing names and all other source values remain in the language and spelling returned by HDRezka.
- Keep international names such as IMDb and Premium unchanged.
- Wide/desktop library: two columns with row-major order (1 left, 2 right; 3 left, 4 right).
- Narrow/mobile library: one column with unchanged sequence.
- Sort/filter the full array first; then render in natural DOM order. Do not use independent column sorting or CSS column-flow.
- Films do not display series-only personal season/episode controls.
- Do not assign a default personal rating. Display an explicit unrated state instead.
- Never claim the UI has been verified in a real browser unless it has been tested there.

## 8. Current functionality and gaps

Implemented in current GitHub `main`:
- Apps Script backend and HtmlService UI.
- Safe library read/write/import infrastructure, backup and read-back safeguards.
- Saved-library HTML import with preview and validation.
- Rich metadata parser for sanitized title-page HTML.
- Read-only metadata enrichment preview and `titleId` matching contract.
- Source/user field separation and regression tests.
- Two-column row-major card layout in source.

Still incomplete / not verified:
- Batch transfer of Stage 5D normalized metadata JSON into Google Edition.
- A safe, explicitly confirmed metadata commit path for batch enrichment.
- Full per-episode catalogue extraction and persistence.
- Separate reliable extraction/representation of watched episode markers and player resume.
- Live Apps Script resource inventory and runtime.
- Current live deployment source/version and deployed access settings.
- Browser visual verification of the current UI.

## 9. Development and branch hygiene

- Work on `main` as the canonical source branch.
- If a temporary branch is necessary, create it only for a bounded change, run tests, merge after verification, then delete it promptly.
- Before deleting a branch, compare it with `main` and preserve any unique work. Never delete the only copy of unmerged changes.
- Do not force-push or rewrite main history. Use normal commits/merges.
- Keep PRs small, reviewed and test-backed. Close/merge completed PRs.
- Keep the repository self-contained for handoff: source, sanitized fixtures, tests, contracts, current README and current handoff.
- Do not commit the user's live library or private diagnostic artifacts.

## 10. Live update gate

A live update requires separate explicit authorization. Before it:
1. Inspect the currently designated Apps Script project.
2. Run and review `inspectGoogleEditionResources()`.
3. Compare the live source with GitHub `main`.
4. Preserve Script Properties, Drive resources and deployment identity.
5. Copy only verified files.
6. Run syntax/contract checks.
7. Update the existing deployment only when authorized.
8. Verify the actual Web App separately.

Never imply that a GitHub change has already reached the live page.
