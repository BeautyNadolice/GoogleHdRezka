# Stage 5D — Diagnostic 33 isolated Brave test copy

**Prepared:** 2026-12-17  
**Base archive:** HDRezka-Tracker-v1.6.4-REPORT-FIX(1).zip  
**Base SHA-256:** c6d0546632ad51a19a84208befb9e243fcf7c08ab1433780613fb20e3042b5a5  
**Output archive:** HDRezka-Tracker-v1.6.4-DIAGNOSTIC-33.zip  
**Output SHA-256:** 4fd1907cd113fdf27bc56fecf2cb31403129b7bc21dd68c989c8471a33f4573e

## Purpose and identity separation

This is a new unpacked Brave test copy for the 33 targeted source-page rechecks. It is not a replacement or update to the user's installed extension.

- Extension name: HDRezka — DIAGNOSTIC 33 (test copy).
- Manifest version: 1.6.4; version_name: 1.6.4-diagnostic-33.
- Added its own orange/purple magnifier icon set (16, 32, 48, 128 px) with a cyan diagnostic dot.
- Added a visible DIAGNOSTIC 33 banner in the popup.
- Separate local storage keys: hdrezkaDiagnostic33QueueV1 and hdrezkaDiagnostic33AutoModeV1.
- The diagnostic copy does not use or clear the existing Stage 5D queue keys.

## Scope and safety

- Contains exactly 33 preconfigured canonical title URLs, titleIds, report labels and per-record checkFields.
- No /continue/ scan or personal-list reading.
- No Google Preview, Sync, Apps Script URL/Secret settings, options page, Google bridge file, Google host permissions, or network/fetch code in the diagnostic popup/background.
- No cookies, session data, legacy rezkaId, personal status/progress, notes, ratings, or row IDs are read or stored.
- Only exact HTTPS hdrezka-home.tv / www.hdrezka-home.tv title pages are permitted. rezka.ag remains blocked pending a real URL and sanitized page sample.
- The schedule parser in this diagnostic copy emits true when .exists-episode is observed and null (unknown) when the marker is absent. It no longer labels marker absence as false.
- Added DOM evidence inspection for titleId match, generic SEO title, translator container presence/count, duration selector/text, IMDb selector/text, description, genres, poster placeholder, and schedule marker counts.
- titleId 47809 is in the queue with translators/duration/IMDb checks and is expected to be flagged INVALID_PAGE if the generic site-wide title persists.
- CAPTCHA, Anubis, login walls or unknown page markup must stop the run; no bypass is implemented.

## Verification

- JavaScript syntax checks: all 5 runnable JS modules passed.
- JavaScript test scripts: 6/6 passed, including 33-target uniqueness/canonical ID checks and DOM inspection classification.
- Python test scripts: 8/8 passed, including isolated storage/no-Google checks, domain policy, manifest, icon assets and popup wiring.
- ZIP integrity test passed; 31 files included.
- This is source-level/unit verification only. It has not yet been loaded into Brave and has not run the 33 live pages.

## User test procedure

1. Extract the ZIP into a new folder.
2. Open brave://extensions and enable Developer mode.
3. Choose Load unpacked and select the extracted HDRezka-Tracker-v1.6.4-DIAGNOSTIC-33 folder.
4. Confirm the new extension name and orange diagnostic icon. Keep the user's existing extension installed and untouched.
5. In the new popup, click Prepare queue (33 pages), then start the diagnostic run.
6. Stop immediately on CAPTCHA/Anubis/login wall/unknown markup.
7. Download the HTML diagnostic report after the run. Do not run any Google Sync (this copy has no such path).

No original ZIP, installed extension, Google Edition source, Apps Script, Drive library, Vercel, or main branch was changed.
