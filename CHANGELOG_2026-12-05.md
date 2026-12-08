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

## 2026-12-07 — approved Nightscape visual baseline

- User reviewed the live Vercel Production screenshot and approved the Nightscape artwork.
- Vercel Production source commit: `94b32abff2ee15c1e0efbe05bc58a3569e741043`; deployment `dpl_FLmnQTnn4nnZHduZnCJ2Hj9M83KK` is `READY`.
- Google `Index.html` now uses `hdrezka-main-nightscape-4x.webp` for the main background/hero and `hdrezka-sidebar-nightscape-4x.webp` for the sidebar, with contrast overlays and a mobile fallback.
- Updated `tests/ui-contract.test.js`, `README.md`, `PROJECT_INSTRUCTION.md`, `AUDIT.md`, and `tests/TEST_PLAN.md`.
- Added `ARTWORK_REFERENCE_2026-12-07.md` as the visual asset/source-of-truth note.
- Google GitHub source only. The existing Apps Script project and deployment have not been updated; HtmlService image loading is not verified.
- No Drive/Sheets/library writes, import, restore or live sync were performed.
- Full Node test suite after this update remains pending.

### Source test follow-up — 2026-12-07
- `tests/merge-contract.test.js` assertions: PASS in an isolated JavaScript harness with synthetic in-memory fixtures; no real library file was read.
- `tests/ui-contract.test.js` assertions: PASS in an isolated JavaScript harness against current `Index.html`.
- Full Node CLI suite in a local checkout: pending.


## 2026-12-08 — protect imported HDRezka records

- Added a server-side guard to ordinary `saveEntries()` so an existing HDRezka-sourced record cannot be removed through a normal UI save, even if a stale/buggy client submits an incomplete array.
- Manual-record deletion remains allowed; HTML import merge and explicit backup restore are unchanged.
- Added merge-contract assertions for blocked source deletion, allowed manual deletion, and allowed source-record retention.
- Isolated V8 contract run: PASS (24 assertions across merge/data-safety and UI contracts); no real `library.json` accessed.
- Full Node CLI suite from a local checkout remains pending. Live Apps Script has not been updated.
