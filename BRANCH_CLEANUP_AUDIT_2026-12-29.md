# GitHub branch cleanup audit — 2026-12-29

Canonical branch: `main`  
Canonical application source: root `Code.gs`, `Index.html`, `appsscript.json`.

## Unique branch material preservation

All files reported as changed/unique on the four divergent refs were copied into `main` as historical snapshots under `archive/branch-preservation-2026-12-29/`. The archive index lists every preserved category and explains that these files are not active application source.

- `feature/direct-brave-google-sync`: BraveSync.gs and historical Code.gs/Index.html preserved.
- `feature/google-edition-json-import`: historical Index.html preserved.
- `feature/rich-hdrezka-metadata-draft`: unique specs, handoffs, source snapshots, tests, sanitized fixtures, workflow and Stage 5D reports/checklists preserved.
- `handoff/approved-ui-google-transfer-2026-12-05`: design/handoff docs, reference React/CSS, SyncManager, historical Google source snapshots, tests, manifests and encoded artwork assets preserved.

A scan of the archived Brave/Google server source snapshots and SyncManager reference found no GitHub token, AWS access-key, private-key, or literal bearer/cookie pattern. Private library exports, raw Stage 5D reports and personal raw HTML captures were excluded.

## Branch comparison and deletion readiness

| Branch | Comparison before archival | Decision |
|---|---|---|
| `backup/main-before-repair-2026-12-20` | 0 ahead; 39 behind | No unique commits; safe to delete after main verification. |
| `build/google-edition-rich-metadata-2026-12-25` | 0 ahead; 5 behind | Its work is merged in PR #1; safe to delete. |
| `repair/metadata-contract-2026-12-20` | 0 ahead; 39 behind | No unique commits; safe to delete after main verification. |
| `feature/direct-brave-google-sync` | 6 ahead before archive | Unique files preserved; safe to delete after checking archive index. |
| `feature/google-edition-json-import` | 3 ahead before archive | Unique file preserved; safe to delete after checking archive index. |
| `feature/rich-hdrezka-metadata-draft` | 471 ahead before archive | Unique files preserved; safe to delete after checking archive index. |
| `handoff/approved-ui-google-transfer-2026-12-05` | 51 ahead before archive | Unique files preserved; safe to delete after checking archive index. |

## Important distinction

Preserving branch files in the archive does not merge their old commits into the active source tree. This is intentional: it avoids replacing the current Google Edition with stale/experimental implementations while ensuring unique materials remain in `main`.

No remote branch was deleted. The connected GitHub action set did not expose a branch-delete operation. The user can now manually delete the seven non-main refs after reviewing `archive/branch-preservation-2026-12-29/README.md`.

