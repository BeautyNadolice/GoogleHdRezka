# Stage 5D — source audit of Brave extension v1.6.4 REPORT FIX

**Audit date:** 2026-12-17  
**Artifact:** HDRezka-Tracker-v1.6.4-REPORT-FIX(1).zip  
**ZIP SHA-256:** c6d0546632ad51a19a84208befb9e243fcf7c08ab1433780613fb20e3042b5a5  
**Scope:** source and included tests only. No extension installation, browser runtime, Google API, Drive, Apps Script, Vercel, or production library changes.

## 1. Verification executed

- JavaScript syntax checks: 5/5 passed (metadata-parser.js, metadata-queue.js, background.js, popup.js, options.js).
- JavaScript test scripts: 4/4 passed.
- Python test scripts: 6/7 passed.
- The only failing Python script is tests/test_auto_mode.py. It asserts manifest version 1.6.3 and the old counter expression s.progress.captured+5, while the supplied artifact is 1.6.4 and uses successfulThisRun / runTargetCount. This is a stale test contract and must be updated before treating the test suite as clean.
- These files are executable assertion scripts, not conventional pytest test functions. Running pytest stops during collection on the stale module-level assertion; direct script execution is the meaningful check for this archive.

## 2. Confirmed source behavior and defects

### 2.1 Schedule availability is binary marker detection, not a three-state fact

In metadata-parser.js, each parsed row sets availability to the boolean result of finding .exists-episode inside the availability cell. Therefore isAvailableOnSite:false means only that the expected marker was not found in the parsed cell. It does not distinguish an explicit unavailable state from a missing cell, changed markup, or absent marker. Do not interpret the 260 false values in the Stage 5D report as confirmed unavailable episodes.

**Required future contract:** true only for an observed marker; otherwise unknown unless an explicit, independently verified unavailable marker is added. Keep expected broadcast date separate from site availability. Preserve episode:0 specials.

### 2.2 Missing translators are ambiguous

The parser uses querySelectorAll('#translators-list .b-translator__item') and emits translators only when the resulting array is non-empty. A genuinely empty list and a missing/changed selector both produce no property.

This explains why the report cannot distinguish a valid zero-translator page from a parser miss. A known zero-translator series (Bedolaga) is valid; omission is not proof of failure, but neither is it proof that the source has no translators.

**Required future contract:** inspect the container/selector state separately and represent [] only when the expected translator container is present and valid but contains no items. Use an explicit unknown/parse-failure state when the container is absent or malformed. Never convert an omitted field to an empty array without evidence.

### 2.3 Generic SEO title is accepted as a real title

The parser takes og:title as title without checking that it is a title-page name. The queue capture function does not validate title quality before setting status to captured.

This permits the Stage 5D failure seen on titleId 47809: a generic site SEO title can be stored and counted as a successful capture.

**Required future validation:** reject generic site-wide SEO titles, empty/short titles, and obvious fallback strings. Compare the captured title against the queue's source title only as a diagnostic guard; do not silently replace source values or use fuzzy title matching for identity.

### 2.4 Poster URL validation is HTTPS-only, not an image-host/content validation

safeHttpsAsset() accepts any HTTPS URL without embedded credentials. It does not restrict the image host and does not reject generic placeholders such as /i/share.jpg. The current parser test intentionally uses static.hdrezka.ac, so a narrow title-page host allowlist cannot simply be reused for assets.

This permits the generic share.jpg placeholder in the 47809 capture.

**Required future validation:** maintain a separately verified poster-asset host policy and reject known generic placeholders. URL validation alone does not prove that the image is a real poster or that it loads. Do not auto-replace existing library posters based only on URL inequality.

### 2.5 Queue success is structural, not quality-gated

metadata-queue.js marks an item captured when its canonical URL matches a queue item. It copies whichever allowlisted fields are present and always writes an episodeSchedule array, even if required metadata fields are absent. background.js then increments successfulThisRun for any matched, non-duplicate capture.

Thus the Auto Mode success counter means “matched and stored a patch”, not “all required metadata passed quality validation”. This is why 426/426 completion cannot by itself prove 426 valid captures.

**Required future model:** separate processing outcome from quality disposition, for example captured_valid, captured_partial, invalid_capture, parse_failed, unmatched, and duplicate. Keep invalid records in the report/queue for review; do not count them as import-ready.

### 2.6 Two-domain support is not implemented consistently

- metadata-parser.js accepts canonical title hosts hdrezka-home.tv, www.hdrezka-home.tv, and rezka.ag.
- metadata-queue.js accepts only hdrezka-home.tv.
- background.js accepts hdrezka-home.tv and www.hdrezka-home.tv, but not rezka.ag.
- The popup's manual capture gate accepts only hdrezka-home.tv and www.hdrezka-home.tv, and explicitly says rezka.ag is not connected.
- manifest.json does not declare rezka.ag host permission.
- tests/test_domain_policy.py tests a proposed policy, not actual dual-domain runtime support. tests/test_popup_domain_gate.py correctly characterizes the popup as home-domain-only.

Do not claim dual-domain capture. Keep rezka.ag blocked until a real user-visible URL and sanitized page sample are verified, then align manifest, popup, worker, parser, and queue policy together. Do not broaden permissions based only on the parser's allowlist.

## 3. Other confirmed behavior

- Title-page titleId is derived from the canonical title URL and remains separate from legacy personal-list rezkaId and local id.
- Queue identity is exact canonical URL; no fuzzy matching is present in the queue.
- The Stage 5D queue is stored in chrome.storage.local; the background worker does not send queue patches to Apps Script or Google Drive.
- The legacy /continue/ scan and ordinary Preview/Sync handlers remain in the popup source; the metadata queue is a separate workflow. Do not alter the legacy flow while correcting metadata capture.
- Schedule parsing reads season/episode, title, expected broadcast date and the existence marker; it does not read the personal watch-action cell .td-3 or row data-id.
- Empty schedules are valid for feature films. The absence of schedule rows is not evidence that an episodic title has no upcoming episodes.

## 4. Corrected interpretation of the 426-record audit

- 426/426 queue completion is a processing result, not a quality pass.
- 260 isAvailableOnSite:false values are unverified marker-absence results, not confirmed unavailable episodes.
- 30 omitted translators properties are ambiguous; some may be valid empty lists, others selector/parser misses.
- titleId 47809 is confirmed invalid_capture and must be blocked from any preview/import until recaptured and validated.
- The other missing-field records remain source-recheck candidates. The original source pages are required to distinguish source-absent values from parser misses.
- Keep existing library titles/posters and all user-owned/unknown fields untouched. No incoming poster URL should be auto-applied.

## 5. Next gates

1. **Level B:** classify the 33 unique records with missing translator/duration fields; titleId 82111 is already among the 30 missing-translator records and also needs an IMDb-source check, using normal user-visible page inspection or sanitized source evidence. Do not revisit records already verified unless new evidence contradicts them.
2. **Capture quality contract:** define title, poster, description, genres, IMDb and translator states; separate valid empty from unknown/missing; introduce explicit invalid/partial outcomes.
3. **Level C:** build the read-only batch metadataPreview endpoint using normalized allowlisted patches, titleId-first identity, exact URL fallback only when titleId is absent, no appends, and no writes. Keep the existing single-HTML preview and legacy list sync paths unchanged.
4. **Level D:** remains blocked until Level C is reviewed and the user separately approves a controlled metadata-only write.

## 6. Non-actions

No code in this ZIP was modified. No updated extension ZIP was produced or installed. No GitHub extension source repository was created. No Apps Script, deployment, Drive file, production library, Vercel source/deployment, or main branch was changed.
