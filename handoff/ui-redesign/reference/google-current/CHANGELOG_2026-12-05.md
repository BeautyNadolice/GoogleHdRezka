# Google Edition changelog — 2026-12-05

## Source version 0.1.8-dev

### Backend
- Added standalone read-only `inspectGoogleEditionResources()`; it can be copied alone into the existing main Apps Script project before synchronizing the rest of the source.
- Backup folder create/list operations now verify the folder belongs to the main app root.
- Save, initial JSON import, HTML import and restore verify the complete `library.json` document after write, including top-level metadata.
- Empty operation history response now includes the `url` property expected by the UI.
- Added safe source version increment to `0.1.8-dev`.

### Google UI
- Replaced the light Russian prototype with the approved dark navy/violet Ukrainian dashboard direction.
- Added compact status cards, status/type summaries, updates/continuations panels and table-based library.
- Added Ukrainian display labels while preserving legacy stored status values.
- Added `Не зацікавило` as a selectable user status; kept legacy `Брошено` distinct.
- Fixed the edit handler by defining `openEdit(id)`.
- The Google Edition is accurately described as saved-HTML manual import; no direct HDRezka authorization is claimed.
- The continuation card explicitly states that continuation search is not connected.

### Documentation and tests
- Updated README and main-project test plan.
- Added `AUDIT.md` and `PROJECT_INSTRUCTION.md`.
- Added `tests/ui-contract.test.js`.
- Added matching dated instructions, audit, continuity, README and test plan files to the ChatGPT Library project folder.

### Verification
- Code syntax compilation: PASS.
- Inline JavaScript syntax compilation: PASS.
- Ten in-memory contract assertions: PASS.
- DOM reference check: no missing IDs.
- UI contract test source syntax: PASS.
- Live Apps Script, Drive, Sheets, deployment and HtmlService image loading: NOT VERIFIED.

### Deployment boundary
No live Apps Script source synchronization or deployment was performed. No Drive library write/import/restore was performed. Vercel remains untouched.