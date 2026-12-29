# GitHub branch cleanup audit — 2026-12-29

Canonical branch: `main`  
Current main commit at audit start: `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`

## Branch comparison

Compared each remote branch against `main` after PR #1 was merged.

| Branch | Relation to main | Unique work / decision |
|---|---|---|
| `backup/main-before-repair-2026-12-20` | 0 ahead, 39 behind | Historical backup only; appears safe to delete after confirming main contains desired repair work. |
| `build/google-edition-rich-metadata-2026-12-25` | 0 ahead, 5 behind | Its 34-commit work was merged through PR #1. Appears safe to delete after confirming merge commit. |
| `feature/direct-brave-google-sync` | 6 ahead, 40 behind | Has unique `BraveSync.gs`, `Code.gs` and `Index.html` changes. Do not delete until reviewed; direct sync must not be enabled without explicit design/security review. |
| `feature/google-edition-json-import` | 3 ahead, 40 behind | Has unique `Index.html` changes. Review and preserve any useful import work before deletion. |
| `feature/rich-hdrezka-metadata-draft` | 471 ahead, 40 behind | Contains unique docs/specs and a large historical code/test line. Do not delete before reviewing the unique documents and confirming no needed implementation is lost. |
| `handoff/approved-ui-google-transfer-2026-12-05` | 51 ahead, 67 behind | Contains unique UI handoff docs, screenshots/assets, reference source snapshots and migration checklists. Preserve useful design references before deletion. |
| `repair/metadata-contract-2026-12-20` | 0 ahead, 39 behind | Historical repair branch; appears safe to delete after confirming main includes intended fixes. |

## Important limitation

The connected GitHub action set available during this cleanup exposes branch search, file operations, commit creation and ref updates, but no branch-delete operation. No remote branch was deleted, and this document must not be read as a completed deletion report.

Before deletion, review the three divergent branches and preserve useful unique work on `main` or in an explicit archive. Then delete the seven non-main refs using a GitHub interface or integration that provides an explicit branch-delete operation. Do not force-move `main` or rewrite its history.

## Security / archive scope

The real library, private user data, raw diagnostic reports, cookies, tokens, private Drive IDs and unredacted saved pages are excluded from GitHub. Keep source archives reproducible from `main` and sanitized fixtures only.
