# Repository inventory and archive policy

**Updated:** 2026-12-29  
**Canonical branch:** `main`

## What belongs in this repository

- Current Apps Script application source: `Code.gs`, `Index.html`, `appsscript.json`.
- Tests and sanitized fixtures under `tests/`.
- Data contracts, implementation plan, progress log, project instructions, README and current handoff.
- Future browser-extension source only when it is cleaned, independently tested, clearly versioned and does not duplicate or overwrite the canonical Apps Script source.

## What must remain outside GitHub

- The user's real `library.json` and any full library export.
- Raw Stage 5D HTML reports/CSVs that may include private title history or session-related material.
- Raw saved HDRezka pages unless sanitized and verified to contain no account/session data.
- Cookies, browser storage, tokens, Script Properties, credentials, private Drive/Sheet IDs.
- Runtime caches, `__pycache__`, `.pytest_cache`, generated logs and local temporary archives.

## Archive handling

A handoff archive should be reproducible from the canonical repository. Prefer a GitHub source archive (ZIP) of `main` plus the current handoff document. Do not commit generated ZIPs that contain duplicate/stale source trees or Python cache artifacts. Never put personal library data into a source archive.

## Current caution

The local browser-extension archive from 2026-12-29 is a separate extension bundle, not the canonical Apps Script source tree. Its embedded `google-edition/` copy is not authoritative and must not overwrite the canonical root `Code.gs`, `Index.html` or `appsscript.json`. One embedded manifest variant specifies anonymous access, so it must not be copied into the main Apps Script project. The canonical Apps Script source is the root files on GitHub `main`.
