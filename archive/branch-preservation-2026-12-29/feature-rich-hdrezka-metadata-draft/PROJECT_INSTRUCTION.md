# HDRezka Tracker — Google Edition project instruction

**Updated:** 2026-12-17
**Source:** `BeautyNadolice/GoogleHdRezka`, working branch `feature/rich-hdrezka-metadata-draft`
**Source version:** `0.1.8-dev`  
**Purpose:** canonical operating instructions for the existing main Google Apps Script edition.

## 1. Project boundaries

- Work with the one already designated main Google Apps Script project.
- Use its one existing Google Drive library. For this approved rich-metadata work, make repository changes only on `feature/rich-hdrezka-metadata-draft` until the user separately authorizes another branch.
- Do not create a second Apps Script project, deployment, Drive folder, test library, or parallel dataset.
- Google Edition is the canonical primary site. Vercel is a read-only visual/behavioral reference only. Do not change Vercel source, data, settings or Production deployment.
- Do not change the existing Google Web App URL or deployment identity without a separate explicit decision.
- Never put personal library data, cookies, OAuth tokens, API keys, Script Property values, or private Drive IDs into GitHub or chat.

## 2. Before touching the existing Google project

1. Confirm that the Apps Script editor is open on the already designated main project.
2. Read the current source and manifest; compare them with the current working branch `feature/rich-hdrezka-metadata-draft` and the live Apps Script project.
3. Copy only the standalone `inspectGoogleEditionResources()` function into the existing main Apps Script editor and run it. It is read-only, uses only Apps Script built-ins, and does not create resources or write to Drive.
4. Review the report for the presence of `ROOT_FOLDER_ID`, `BACKUP_FOLDER_ID`, `LOG_SHEET_ID`; root folder; exactly one valid `library.json`; backup folder ownership; and `SYNC_RUNS` / `SYNC_EVENTS` sheets.
5. If any resource is missing, ambiguous, invalid, or outside the main root, stop and investigate. Do not run `setupGoogleEdition()` and do not create replacement folders/files.
6. Do not paste IDs or secrets into the report. The inspector is designed to return only presence/metadata, not actual IDs.

## 3. Google Edition architecture

- `Code.gs`: Apps Script server-side backend.
- `Index.html`: HtmlService frontend, calls backend using `google.script.run`.
- `appsscript.json`: V8 manifest; source specifies execute-as-deployer and owner-only access.
- Google Drive: canonical `library.json`, backup JSON files.
- Google Sheets: `SYNC_RUNS` and `SYNC_EVENTS`.
- Synchronization/import is manual. No Cron, queue, scheduled sync, OAuth cookie bridge, or background browser automation is part of this Google Edition.

## 4. HDRezka import

Direct Apps Script `UrlFetchApp` did not retrieve the authenticated library page in the recorded feasibility check; it encountered an Anubis/CAPTCHA challenge. Do not bypass anti-bot controls.

Supported flow:
1. Open the user's own HDRezka library in a normal browser session.
2. Save the complete page as HTML.
3. Open **Імпорт HTML** in the Google Edition.
4. Review the preview: source row count, parsed count, skipped/duplicate rows, sample titles, additions, updates, and resulting total.
5. Confirm only when the preview is complete and plausible.
6. The app creates a backup before writing, locks the library, merges source-owned fields while preserving user-owned/unknown fields, writes, and verifies the complete document by read-back.

Any missing container, partial list, duplicate ID, malformed title, or unrecognized row must stop the import. Do not weaken parser validation to force a result.

## 5. Library data rules

- Preserve IDs, HDRezka IDs, array order, source fields, user fields, unknown fields, and top-level metadata.
- Do not silently normalize corrupted UTF-8 or rewrite stored status values.
- Legacy `Жду перевод` and `Жду следующий сезон` are displayed as **Очікую нові серії**; the underlying values remain unchanged.
- Legacy `Брошено` is displayed as **Припинив перегляд (старий статус)**; do not reinterpret it as **Не зацікавило**.
- **Не зацікавило** is a new selectable status and is only written after an explicit user choice.
- Do not assume the Google Drive library has 426 entries based on a Vercel screenshot. Verify the main Google library via the read-only inspector.

## 6. Writes, backups, and restore

- All writes must use ScriptLock.
- Reject missing/stale `expectedUpdatedAt` values where the operation uses optimistic concurrency.
- Create a backup before every library write/restore.
- Verify that the backup folder belongs to the main app root.
- Read the written file back and compare the complete document, not only `entries`.
- On timeout or uncertain write result, inspect actual Drive state before retrying. Never repeat a write blindly.
- The initial JSON import is allowed only if the existing target library is empty. A non-empty target must be rejected; never overwrite it with initial import.

## 7. UI contract

- Follow the approved 2026-12-05 dark navy/violet Ukrainian dashboard.
- Keep the compact left navigation, service status strip, seven summary cards, status/type summaries, updates card, continuation placeholder, and library table.
- Do not claim direct HDRezka authorization; the Google Edition currently uses saved-HTML import.
- Do not show a fabricated continuation count. Continuation search is not connected.
- Use **Порядок бібліотеки** for the current ordering; do not label it "recently viewed" until a dedicated viewing timestamp is used.
- The header/sidebar artwork now references the approved Nightscape assets `hdrezka-main-nightscape-4x.webp` and `hdrezka-sidebar-nightscape-4x.webp` from the existing Vercel static domain. The approved visual source and exact paths are in `ARTWORK_REFERENCE_2026-12-07.md`. Confirm those requests in HtmlService; this is still NOT VERIFIED. If blocked, embed the same image bytes in the existing main Apps Script source; do not create a second Drive folder or project.

## 8. Source update and deployment procedure

- Update source only in `BeautyNadolice/GoogleHdRezka` branch `feature/rich-hdrezka-metadata-draft`. Do not merge/rebase/cherry-pick into `main` without explicit approval.
- Preserve the previous Git commits as rollback history.
- After source changes on the feature branch, run syntax checks, in-memory contract checks, DOM reference checks, and repository tests.
- A GitHub commit does not update the live Apps Script project automatically.
- Before copying source into the existing Apps Script editor, confirm the editor is the main project and preserve its Script Properties and deployment identity.
- Do not create a new Web App deployment as a test. Update the existing deployment only when the user explicitly asks for a live update and the main project's resources/settings have been audited.
- Do not modify Vercel, its GitHub repository, its deployment, or its data. It remains a read-only reference.

## 9. Current source status

- Source version: `0.1.8-dev`.
- Dark Ukrainian dashboard and table UI committed to `main`.
- Edit handler, read-only resource inspector, backup-folder scope checks, and full-document read-back checks are in source.
- Local source syntax, inline JS syntax, ten in-memory contract assertions, and DOM reference checks passed.
- Live Script Properties, Drive library, Sheets logs, Web App deployment settings, HtmlService runtime, and artwork loading remain unverified.

**Next step:** run `inspectGoogleEditionResources()` in the existing main Apps Script project and review its redacted output. Do not run setup/import/restore/deploy before that.


## 10. Approved artwork update — 2026-12-07

- User approved the Nightscape look after viewing the Vercel Production screenshot.
- Google `Index.html` source now uses the matching main/background and vertical sidebar Nightscape crops, with dark overlays and a mobile fallback.
- `tests/ui-contract.test.js` now checks both approved asset names and rejects the superseded desktop artwork names.
- Reference: `ARTWORK_REFERENCE_2026-12-07.md`.
- This changes GitHub source only. Do not copy to Apps Script or update the existing Web App deployment until the read-only resource inventory has been reviewed and the user explicitly authorizes that live update.
- HtmlService image loading remains unverified; if external URLs are blocked, embed the same approved bytes in the existing project rather than adding infrastructure.


### Source-only test status — 2026-12-07

The current `tests/merge-contract.test.js` and `tests/ui-contract.test.js` assertions were executed against the current GitHub source in an isolated JavaScript harness using in-memory fixtures and no real `library.json`; both passed. The full Node CLI suite in a local checkout remains pending. HtmlService artwork loading and live Apps Script runtime remain unverified.


## 11. Architecture decision confirmed — 2026-12-12

The user explicitly confirmed:
- **Google Edition is the primary and canonical site** for the Tracker.
- **Vercel remains a read-only reference version** for visual/behavioral comparison only.
- Rich metadata UI, library cards, Details, system statuses and future integration work target Google Edition (`Index.html` + `Code.gs`).
- Google Drive `library.json` remains the canonical personal library; Google Sheets remain operation/sync logs.
- Do not change Vercel source, data or Production deployment.

## 12. Active branch and production boundary

- All current source/documentation changes for this work stay on `feature/rich-hdrezka-metadata-draft`.
- Do not merge, rebase, cherry-pick or push changes to `main` without separate explicit approval.
- A GitHub commit on the feature branch does not update the existing Apps Script project or deployment.
- Do not run `setupGoogleEdition()`, do not create a deployment, and do not write to Drive or the live library as part of audit/design work.
- The existing live Apps Script project must be inspected read-only before any separately approved live source update.


## Operational update levels — 2026-12-17 (persistent project decision)

This staged roadmap is a durable project rule. Keep it in handoffs and progress updates so later chats do not restart the architecture discussion or confuse extension releases with project stages.

### Architecture baseline (do not reinterpret)
- Google Edition is the canonical application: the existing single Apps Script project, existing Web App deployment identity/URL, existing Google Drive `library.json`, and existing Google Sheets operation logs.
- Vercel is read-only visual/behavioral reference only. Do not treat it as the active metadata backend and do not modify its source, data, settings, or Production deployment.
- The existing production Drive library is the source of truth. Never replace it with a scratch queue, test dataset, or newly created parallel library.
- Brave Stage 5D is a temporary acquisition/test mechanism. Its queue and captured metadata stay in `chrome.storage.local`; no Google Drive access is used during collection.
- Do not create a second Apps Script project, deployment, Drive library, or parallel Google environment.
- Extension version numbers (for example 1.6.4) are not the same as Google Edition source version (0.1.8-dev) or roadmap stage numbers.

### Ordered update levels / delivery gates

1. **Level A — Local acquisition (current Stage 5D / Brave extension).**
   - Collect only public, allowlisted title metadata from the user's normal browser session.
   - Keep queue, progress, errors, timing and HTML diagnostic report local.
   - Never read/export cookies, Secret, session tokens, personal viewing status/progress, notes, ratings, or personal list row identifiers.
   - Do not write to Google Drive during this level.

2. **Level B — Full queue validation (current 426-record audit).**
   - Finish the current 426-item queue and retain the generated HTML report.
   - Reconcile attempted, successfully captured, pending, duplicate, skipped and failed counts against actual saved records; a displayed “N/N” is not proof unless N new results are confirmed persisted.
   - Check titleId/canonical URL identity, metadata completeness, schedule extraction, per-item timing and errors.
   - Preserve the queue and reports until the audit is reviewed. Do not clear or rebuild the queue merely to fix a counter.

3. **Level C — Google-side preview/transfer design.**
   - Reuse the existing Google Edition `Code.gs` / `Index.html` and existing Apps Script deployment identity.
   - Transfer only normalized allowlisted metadata plus stable title identity and canonical URL; never send raw account-bearing HTML or browser credentials.
   - Preview matching by stable HDRezka titleId first; exact canonical URL only as the documented fallback when ID is absent. No fuzzy title matching, no appends, and no user-field changes.
   - Keep this read-only until the user explicitly approves a separate write stage.

4. **Level D — Controlled metadata commit to the existing Drive library.**
   - Only after preview review and explicit user approval.
   - Require metadata field allowlist, omission of unknown/blank fields (including empty arrays), backup, ScriptLock, optimistic concurrency/fresh re-read, idempotency, write, full read-back comparison and audit log.
   - Preserve personal statuses, progress, notes, ratings, favorites, selected dubbing, order, stable local IDs, unknown fields and all existing records.
   - Never run `setupGoogleEdition()` or create replacement resources.

5. **Level E — Google-hosted scheduled acquisition (future target; not implemented/verified).**
   - Goal: scheduled work without the user's PC or Brave being open, using only existing/free Google services where technically and policy-compliant.
   - First prove a permitted server-side acquisition route. The documented direct Apps Script `UrlFetchApp` attempt encountered Anubis/CAPTCHA; do not bypass anti-bot controls, scrape cookies, or pretend Apps Script can render an authenticated browser page.
   - If public metadata cannot be fetched reliably from Apps Script, keep browser-assisted acquisition as the compliant source and design a safe transfer; do not promise PC-off automation until a real Google-hosted path is tested.
   - Respect Apps Script quotas/runtime limits; use resumable batches, checkpoints, logs and reports.

6. **Level F — Ongoing scheduled maintenance (future, after Level E).**
   - Only after a Google-hosted collector is proven: scheduled incremental checks, change detection, retries, audit reports and safe metadata-only updates.
   - Keep the existing Google Edition and canonical Drive library; no Vercel dependency and no parallel data store.

### Current position and next action
- Current active position as of 2026-12-17: **Level A completed for this Stage 5D run: 426/426 queue entries processed across the 5-record test and 421-record main report.** Count/uniqueness/URL/JSON structural checks were previously completed.
- Level B remains in progress. Report-level quality review found 30 records without `translators`, four without `duration` (one is the invalid record `titleId=47809`), one additional missing IMDb rating (`titleId=82111`), and the invalid row 265 / `titleId=47809`. Source-level classification is pending targeted verification of 32 unique pages; see the latest section in `RICH_METADATA_PROGRESS_LOG.md`.
- After Level B source checks are complete, proceed to Level C design. Do not jump directly to scheduled cloud acquisition or production writes.
- Carry these levels forward verbatim or update their status in every future handoff. Never silently reorder, skip, or redefine the gates.
