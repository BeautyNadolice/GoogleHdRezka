# HDRezka Tracker — handoff to next chat (2026-12-17)

> **This is the current operational handoff.** Read this file first, then the linked project documents listed below. Do not restart the audit, repeat completed tests, or ask the user to resend reports/screenshots already referenced here.

## 1. Project identity and working location

- Project: HDRezka Tracker — Google Edition.
- GitHub repository: `BeautyNadolice/GoogleHdRezka`.
- Active branch: `feature/rich-hdrezka-metadata-draft`.
- Branch HEAD observed during handoff preparation: `23851ed97e23d9db45144eaf8a8f66e164f7badf`.
- Current extension test line: Brave extension 1.6.4, local-only Stage 5D.
- Google Edition source files are `Code.gs` and `Index.html`.
- Vercel is read-only visual/behavior reference.

## 2. Read these documents first

1. `PROJECT_INSTRUCTION.md` — project-wide constraints and architecture.
2. `RICH_METADATA_PROGRESS_LOG.md` — historical decisions and full stage chronology.
3. `RICH_METADATA_IMPLEMENTATION_PLAN.md` — staged implementation roadmap.
4. `RICH_METADATA_DATA_CONTRACT.md` — field ownership, merge rules and preservation contract.
5. `BRAVE_METADATA_CAPTURE_SPEC.md` — browser acquisition architecture.
6. `STAGE5D_SOURCE_AUDIT_2026-12-17.md` — original 1.6.4 source audit and defects.
7. `STAGE5D_SOURCE_RECHECK_33.md` and `STAGE5D_DIAGNOSTIC_33_BUILD.md` — earlier diagnostic scope and build.
8. `STAGE5D_SMALL_BATCH_AND_FRANCHISE_VALIDATION_2026-12-17.md` — latest 5-item browser validation and franchise clarification (created with this handoff).

Do not treat an older dated handoff as more current than this file. Older documents remain historical evidence.

## 3. Non-negotiable safety rules

- Do not modify `main`, merge/rebase/cherry-pick, or push to `main`.
- Do not deploy Apps Script or modify the existing deployment.
- Do not modify Vercel or Production.
- Do not write to, replace, delete, rename, or create a parallel Google Drive library.
- Do not run `setupGoogleEdition()`.
- Do not press Google Sync during local Stage 5D tests.
- Do not create a second Apps Script project, deployment, Drive library or parallel application.
- Do not read/export cookies, session tokens, credentials, personal viewing status/progress, notes, ratings, favorites, selected dubbing or personal list row identifiers in the metadata acquisition path.
- Preserve all existing library fields, including unknown fields, order, local IDs, user status, progress, notes, ratings, favorites, selected dubbing and dates.
- IMDb only. Never collect Kinopoisk or World Art.
- Never bypass CAPTCHA, Anubis, login walls or other anti-bot controls.
- Keep original extension archives and installed extensions untouched. Work in a new isolated unpacked test folder.

## 4. Architecture and data ownership

### Canonical application
Google Edition remains the canonical application: the existing Apps Script project, existing Web App deployment identity/URL, existing Drive `library.json`, and existing Sheets operation logs.

### Acquisition layer
Stage 5D Brave is only a temporary public-catalogue metadata acquisition mechanism. Queue, progress, errors, timing and HTML report stay in `chrome.storage.local`/local browser output. It does not write to Google Drive.

### Two distinct metadata domains
1. **Title/part/franchise relationship:** a film/series may be one part of a larger franchise. The site's franchise catalogue and title-page “all parts” block are the evidence sources. Capture franchise URL and related title/part identities as a separate relationship.
2. **Season/episode structure:** seasons and episodes belong to one episodic title. Capture season navigation and episode schedule separately.

Never treat franchise parts as seasons, or seasons as franchise entries.

### Field ownership
- Stable catalogue metadata (title, original title, description, poster, genres, cast, country, rating, duration, franchise relations, etc.) is sourced from public pages. Initial values should be preserved; changed values should be proposed for per-field user approval rather than silently overwritten.
- Dynamic site data (new seasons/episodes, schedules, availability, translators/dubs) may be refreshed automatically only when validly captured. Missing/failed source data must not clear existing data.
- Personal fields/progress are user-owned and must never be overwritten by site metadata.
- Do not assume `userProgress` is already implemented in existing library records. Inspect actual legacy fields such as `season` and `episode` before designing migration.

## 5. Current Stage 5D test evidence

### Test build 1 — unknown availability fix
- Artifact: `HDRezka-Tracker-v1.6.4-REPORT-FIX-UNKNOWN-AVAILABILITY-TEST.zip`.
- Local test copy changed schedule availability parsing so absence of `.exists-episode` means unknown/null, not false.
- Added a synthetic regression case.
- Python and JS test scripts passed.
- User ran the 5-record sample; report: `HDRezka-Stage5D-report-2026-12-17T15-24-53-190Z.html`.
- Report result: 5/5 captured, no errors. All five had title, poster, IMDb, genres, description, duration and translator data. The anime record had 12 season-1 episodes, all marked available.
- This sample did not test a missing availability marker, because all captured schedule rows had `isAvailableOnSite:true`.

### Test build 2 — queue safety
- Artifact: `HDRezka-Tracker-v1.6.4-QUEUE-SAFETY-TEST.zip`.
- SHA-256: `2d444443758bdd86ff20249950ff4dc1f28ecd9ac63c0a3296ff0c9de7619afb`.
- The archive was inspected locally. Its `metadata-queue.js` capture path:
  - validates `titleId` against the numeric ID in the canonical URL;
  - copies only allowlisted metadata fields;
  - skips empty arrays;
  - includes `episodeSchedule` only if it is a non-empty array;
  - rejects capture when no useful metadata fields are available.
- All local JS/Python test scripts were reported PASS when this ZIP was built. The user then installed it as a separate unpacked copy and ran a 5-record browser batch.
- User's report: `HDRezka-Stage5D-report-2026-12-17T15-37-00-020Z.html`.
- Report result: 5/5 captured, 0 failed, 0 pending, 0 opened. Rows: titleIds 93576, 90587, 89473, 86878, 27261.
- Four records are films and show `episodeSchedule: []`. This is expected for films and is NOT a defect.
- One record is the anime `Марш смерти в рапсодию параллельного мира [ТВ-1]` (titleId 27261), with 12 episodes in season 1.
- Do not misinterpret empty schedules on films as missing data.

### Important reporting nuance still open
The exported HTML report still shows `episodeSchedule: []` for four films. Since queue normalization skips empty arrays, the report may be serializing raw parser output before normalization rather than the normalized queue patch. This exact code path has not yet been traced. Do not claim that queue persistence is broken, and do not claim the report proves omission from stored safePatch, until the export path is followed through and tested. Add a regression test that checks both persisted queue metadata and report output.

## 6. Franchise clarification from user screenshots

The user provided three screenshots of titleId 27261:
- The “Все части аниме ‘Рапсодия иного мира, что началась с марша смерти’” block shows exactly one part: TV-1.
- The player shows “Сезон 1” and episodes 1–12.
- The title page shows IMDb 6.5, release date 11 January 2018, Japan, four genres, 720p, duration 25 minutes, poster, cast and synopsis.

Therefore the available screenshot evidence confirms:
- one listed franchise part (TV-1) in that block;
- one season (season 1) with 12 episodes in the player.
It does NOT show four seasons or four separate parts. The user's earlier uncertainty about “four” is resolved by distinguishing seasons from franchise parts.

The user's requirement is broader and important:
- A title that belongs to a multi-entry franchise should be linked to its other films/series/parts.
- Use the website's franchise catalogue (the user previously supplied `https://hdrezka-home.tv/franchises/`) and the title page's “all parts” block. A direct read of that catalogue URL was attempted during this handoff but the current web reader returned it as inaccessible; this is a tool-access limitation, not evidence that the site/catalogue is unavailable to the user in Brave.
- Capture franchise relations separately from season navigation and episode schedule.
- The current queue safety allowlist does not include `franchiseUrl` or `franchiseParts`; franchise capture is not yet implemented/verified in this Stage 5D queue.
- A one-entry franchise block may simply mean this title has no other currently listed part; do not invent sequels.
- If page access is blocked or evidence unclear, ask the user for the exact franchise URL or a screenshot of the relevant section. Do not ask for already supplied 27261 screenshots again.

## 7. What is actually proven now

Proven:
- Two user-run five-record Stage 5D browser runs completed 5/5 with no reported errors.
- Basic metadata capture works on the tested `hdrezka-home.tv` pages.
- The tested anime page's season-1 schedule contains 12 episodes.
- The user's screenshots independently confirm season 1/12 episodes and one franchise part TV-1.
- The latest queue-safety ZIP source has guards against empty-array schedule capture and mismatched titleId.

Not proven:
- Full 426-record quality validation.
- Any Google-side transfer, preview or write.
- Safe merge against the existing library.
- Preservation of real user fields through an actual commit.
- Missing availability marker => null in a live page capture.
- Multi-part franchise extraction with two or more related entries.
- `rezka.ag` runtime support.
- Server-side Google-hosted scheduled acquisition.

## 8. Immediate next steps — do not skip or reorder

1. **No need to rerun the same five records.** Preserve both HTML reports and screenshots as test evidence.
2. Inspect the latest ZIP's actual `popup.js` report-export path and `background.js` capture result path. Determine whether report JSON is raw parser output or the normalized persisted queue patch.
3. Add a test proving empty schedule behavior by content type:
   - films/non-episodic titles: empty schedule is valid and should not create a destructive update;
   - series: absent/unreadable schedule is unknown and must not clear an existing schedule.
4. Add a live/synthetic test for missing `.exists-episode`: it must yield `null`/unknown, never false.
5. Design franchise extraction as a separate data field/relationship. Inspect the supplied `/franchises/` catalogue and a known multi-part title page. If the website cannot be read safely, ask the user for a specific URL/screenshot. Do not infer franchise membership from title similarity alone.
6. After local capture semantics are verified, proceed to Google Edition Level C: read-only batch preview using normalized allowlisted JSON and `titleId`-first matching. No Drive write.
7. Do not launch the full 426-record run until these gates are complete and the user explicitly agrees.

## 9. Small-batch reports and files already supplied

- First queue test report: `HDRezka-Stage5D-report-2026-12-17T15-24-53-190Z.html`.
- Second queue-safety test report: `HDRezka-Stage5D-report-2026-12-17T15-37-00-020Z.html`.
- Latest queue-safety test ZIP: `HDRezka-Tracker-v1.6.4-QUEUE-SAFETY-TEST.zip`, SHA above.
- User screenshots for titleId 27261: franchise parts block, season/episode player, title metadata card.

## 10. Required behavior in the next chat

- Start by reading the documents in section 2 and this handoff.
- Acknowledge the two successful 5/5 runs and the franchise/season clarification.
- Do not say that the empty film schedules are a defect.
- Do not say the queue-safe normalization failed merely because the HTML report serializes empty arrays; trace the export path first.
- Do not ask the user to resend existing reports or screenshots.
- Continue from the immediate next steps in section 8.
- Ask only one precise question if a specific missing URL/screenshot is genuinely needed.
- Keep the user informed about exactly what is proven, what is inferred, and what remains unverified.
