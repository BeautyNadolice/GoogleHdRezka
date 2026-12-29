# HDRezka Tracker — current handoff (2026-12-29)

## Canonical location

- Repository: https://github.com/BeautyNadolice/GoogleHdRezka
- Branch to use: `main`
- Current Google Edition source version: `0.1.8-dev`
- Latest merge of rich metadata work: `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`
- PR #1: https://github.com/BeautyNadolice/GoogleHdRezka/pull/1 (merged)
- Successful CI run: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/51838223134

## Architecture

The live page is served by Google Apps Script, not by GitHub:
- `Index.html`: HtmlService frontend.
- `Code.gs`: server backend, called via `google.script.run`.
- Google Drive: private canonical `library.json` and backups.
- Google Sheets: operation logs.
- GitHub `main`: source code, tests, sanitized fixtures, contracts and handoff.

A GitHub commit does not update the live Apps Script project or its deployment.

## Verified current state

- PR #1 merged into `main`; it brought the rich metadata parser, read-only HTML metadata preview, merge/data contracts, sanitized fixtures and regression tests.
- CI run 51838223134: the `node-contracts` job completed successfully; all listed steps passed.
- `Index.html` includes the library card renderer. It filters and sorts the complete array first, then renders the array in DOM order inside a CSS grid with two columns on wide screens and one column at the <=850px breakpoint. The sequence is row-major: 1 left, 2 right, 3 left, 4 right.
- Metadata enrichment remains preview-only. There is no confirmed batch metadata commit path to Drive.
- Current repo source version remains 0.1.8-dev.

## Important data rules

- UI is Ukrainian. Source metadata values retain their original HDRezka language and spelling. IMDb/Premium remain unchanged.
- `titleId` is the canonical title-page ID; it is not local row `id` or legacy `rezkaId`.
- Preserve user-owned status, progress, notes, ratings, favorites and timestamps. Preserve unknown fields.
- Catalogue season/episode, selected episode, watched markers and player resume are distinct data.
- `releaseDate` is premiere date; do not overwrite legacy `date`.
- Missing metadata is omitted, not converted to empty placeholders.
- IMDb only; no Kinopoisk.
- `franchiseUrl` must be a real separate franchise URL, never the current title URL.
- Primary HDRezka host is `rezka.ag`; approved mirrors: `hdrezka-home.tv`, `www.hdrezka-home.tv`, `hdrezkavktest.org`.
- A 400ms delay is configurable, not mandatory by default.

## Remaining work

1. Implement and test a normalized Stage 5D JSON batch-transfer contract from the browser extension to Google Edition.
2. Add a safe metadata-only batch preview and explicit commit path, preserving user-owned and unknown fields.
3. Inspect the supplied saved-page examples for per-episode IDs, titles, dates, availability and watched markers.
4. Keep current episode selection, watched state and player resume separate; inspect resume only if reliably available and never capture cookies/tokens.
5. Add source/UI tests for episode catalogue and progress semantics.
6. Run the read-only resource inspector in the existing live Apps Script project before any live source update.
7. Perform real browser visual verification of the two-column UI when a safe test session is available.

## Do not do

- Do not create a second Apps Script project, deployment, Drive library or parallel dataset.
- Do not run live sync/import/restore/deploy without explicit authorization.
- Do not upload personal library exports, cookies, tokens, private IDs, or raw user HTML/diagnostic files to GitHub.
- Do not claim GitHub CI proves the live Apps Script deployment works.
- Do not merge a metadata parser preview with the live batch commit path; they are separate stages.

## Branch policy

Use `main` as the canonical working branch. Temporary branches should be short-lived, verified, merged, and deleted after confirming no unique work remains. As of this handoff, the repository had the following historical branches at the time of cleanup review:
- `backup/main-before-repair-2026-12-20`
- `build/google-edition-rich-metadata-2026-12-25` (merged into main via PR #1)
- `feature/direct-brave-google-sync`
- `feature/google-edition-json-import`
- `feature/rich-hdrezka-metadata-draft`
- `handoff/approved-ui-google-transfer-2026-12-05`
- `repair/metadata-contract-2026-12-20`

The connected GitHub action set used for this task does not expose a branch-delete operation. Do not claim these refs were deleted. Review each against `main` and remove obsolete refs using a GitHub interface/tool that explicitly supports branch deletion.


## Дополнение — сохранение уникальных веток (2026-12-29)

Все уникальные файлы четырёх веток с расходящейся историей сохранены в `archive/branch-preservation-2026-12-29/` как исторические снимки. Смотри `archive/branch-preservation-2026-12-29/README.md` и `BRANCH_CLEANUP_AUDIT_2026-12-29.md`.

После проверки этого архива можно вручную удалить все семь неосновных refs. Три refs не имели уникальных коммитов; четыре расходящиеся ветки теперь имеют копии уникальных файлов в main. Архивные снимки не являются активным кодом и не должны автоматически копироваться поверх корневых файлов Google Edition.

Текущая дата обновления handoff: 2026-12-29.
