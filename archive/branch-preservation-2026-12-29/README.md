# Preserved branch material — 2026-12-29

All unique files from the divergent historical branches have been copied into this canonical `main` branch under this directory. These are **historical snapshots for recovery/reference**, not active source files. Do not copy them over the root `Code.gs`, `Index.html` or `appsscript.json` without a fresh review.

## Preserved branches

### 1. `feature/direct-brave-google-sync`

Snapshot path: `archive/branch-preservation-2026-12-29/feature-direct-brave-google-sync/`

Preserved:
- `BraveSync.gs`
- historical `Code.gs`
- historical `Index.html`

Important: the direct Brave-to-Google sync design is historical/unapproved. It must not be activated or deployed just because its source is now preserved.

### 2. `feature/google-edition-json-import`

Snapshot path: `archive/branch-preservation-2026-12-29/feature-google-edition-json-import/`

Preserved:
- historical `Index.html`

### 3. `feature/rich-hdrezka-metadata-draft`

Snapshot path: `archive/branch-preservation-2026-12-29/feature-rich-hdrezka-metadata-draft/`

Preserved:
- historical `Code.gs`, `Index.html`, project instruction and handoff snapshots;
- Brave metadata capture spec and Stage 3 test-copy notes;
- public metadata provider contract;
- rich metadata data contract, fixture findings, implementation plan and progress log;
- Stage 5D diagnostic/build, source audit, 33-title recheck and small-batch/franchise validation notes;
- test plan, parser/merge/UI tests and sanitized HTML fixtures;
- metadata parser GitHub Actions workflow.

### 4. `handoff/approved-ui-google-transfer-2026-12-05`

Snapshot path: `archive/branch-preservation-2026-12-29/handoff-approved-ui-google-transfer-2026-12-05/`

Preserved:
- UI design specification, icon inventory, Google source state, migration checklist and start/handoff instructions;
- approved UI reference React/CSS source and SyncManager component;
- Google Edition 0.1.7 baseline and 2026-12-05 current-source snapshots, including manifests, tests and audit/changelog;
- UI reference assets. Original WebP assets are stored as `.webp.base64.txt` text files because the GitHub text-file action cannot create binary blobs. Existing `.base64` companion text files are preserved as-is.

## Branches that had no unique commits

The following refs compared as 0 commits ahead of `main` at the audit:
- `backup/main-before-repair-2026-12-20`
- `build/google-edition-rich-metadata-2026-12-25` (its work was merged through PR #1)
- `repair/metadata-contract-2026-12-20`

They can be deleted after the user confirms the current main history and archive are visible.

## Deletion readiness

The divergent branches' unique files are now preserved under `archive/branch-preservation-2026-12-29/`. The user can delete the non-main refs manually after reviewing this index. No branch deletion was performed by the assistant.

## Security and source boundaries

- No live personal library export was copied.
- No raw Stage 5D reports or raw personal saved-page captures were copied.
- A pattern scan of the archived Brave/Google server source snapshots and SyncManager reference found no GitHub token, AWS access-key, private-key, or literal bearer/cookie pattern.
- Archived source is not an approval to enable a sync method or overwrite the canonical application.
