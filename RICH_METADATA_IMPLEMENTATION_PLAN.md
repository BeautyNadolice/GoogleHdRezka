> **Current-state notice — 2026-12-29:** This plan is historical/forward-looking documentation, not a claim that every planned feature is complete. The rich metadata parser and read-only single-page preview are now merged into `main` (merge commit `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`). The canonical UI uses two columns on wide screens and one on narrow screens, with row-major order. Batch Stage 5D transfer/commit, full episode catalogue capture, watched-episode extraction and player-resume integration remain open. The canonical current operating rules are in `PROJECT_INSTRUCTION.md`; handoff is in `HANDOFF_CURRENT_RU.md`.

---

# HDRezka Tracker — Rich metadata implementation plan

**Status:** implementation draft; no production code or data changed.  
**Working branch:** `feature/rich-hdrezka-metadata-draft`  
**Canonical target:** Google Edition only. Vercel remains read-only reference.

## 1. Confirmed Google Edition architecture

- `Index.html` is the HtmlService frontend.
- `Code.gs` is the Apps Script backend.
- `library.json` in the existing Google Drive app folder is the canonical library.
- Google Sheets is used for operation/sync logs (`SYNC_RUNS`, `SYNC_EVENTS`), not as the primary title database.
- The frontend calls Apps Script using `google.script.run`.
- Current source version is `0.1.8-dev`.
- Current supported HDRezka library import is a user-saved HTML file. The source documentation records that direct Apps Script fetch previously received an Anubis/CAPTCHA challenge.

## 2. Confirmed current gaps

### Google Edition
- The list HTML parser reads title, kind, current season, current episode, date, poster and text from the saved `/continue/` page.
- It does not parse a standalone title page into rich metadata.
- Existing editor fields include title, original title, kind, status, season, episode, total episodes, dubbing, URL, source site, poster URL and note.
- The table currently displays a single full-width list, not two columns.
- There is no title detail/preview modal.
- Existing `SOURCE_FIELDS` is an allowlist used during HTML-import merge. New source-owned metadata fields must be explicitly added there or they will not update existing records through that merge path.
- Existing `mergeEntries_` deliberately preserves user-owned fields and unknown fields. This behavior must remain.

### Vercel reference
- `app/api/metadata/route.ts` fetches a supplied URL and extracts generic Open Graph / JSON-LD metadata, canonical URL, poster, description, kind and schema season/episode/episode-count where available.
- It does not currently parse the complete HDRezka title detail layout, translator list, Premium class, franchise parts, IMDb-specific field, release state, trailer-only state or detailed synopsis block.
- The Vercel continue-list scraper uses a real Chromium browser and user-provided HDRezka cookies to pass the site's browser challenge, then parses the user's continue list. That browser/cookie architecture cannot be copied into Apps Script as-is.
- Vercel's library progress display is driven by fields already stored in its Google Drive `library.json`; the UI shows season and episode from those fields. This is not proof that its metadata route discovers all progress automatically.

## 3. Source-owned metadata fields (reserved in Code.gs)

The `SOURCE_FIELDS` allowlist has now been extended on this working branch to reserve the planned fields below. This is a data-model preparation only: no parser, fake test values, UI integration, Drive write or deployment has been added. Populate a field only when supported by actual source HTML; omit unknown values rather than inventing them.

- `original`
- `imdbRating`
- `releaseDate` (keep existing `date` compatibility; decide canonical field after fixture review)
- `country`
- `genres` (array of strings)
- `quality`
- `ageRating`
- `duration`
- `description`
- `releaseState` (source wording/state, e.g. completed/all episodes; separate from user's watch status)
- `trailerUrl`
- `translators` (array: name, language if present, premium boolean from source marker, active boolean, source translator ID if present)
- `franchiseUrl`
- `franchiseParts` (array: title, year, IMDb rating, URL, source order, current flag)
- `sourceMetadataUpdatedAt`

Do not replace or reinterpret existing user fields: `status`, `note`, `watchedAt`, `lastViewedAt`, `favorite`, ratings and unknown fields.

## 4. Detail card and library layout requirements

- Clicking poster or title opens a detail card.
- Poster on the left; core facts on the right.
- Collect and display IMDb ratings only. Do not fetch, parse, store or display Kinopoisk ratings. If IMDb is unavailable for a title/franchise part, leave the rating blank.
- Show release date, country, genres, quality, translations, age and duration.
- Synopsis/description below the poster and core facts; no literal heading "Про что фильм". A small "Аннотация" heading is acceptable, or just the text.
- No trailer-play button in the card. Trailer URL can be retained as metadata for unreleased-title handling if useful.
- Show source release state below the original title, distinct from personal watch status.
- Add two distinct personal library statuses: `Не вышел` (for a title whose premiere is still in the future; show expected release date when known) and `Ожидается хорошая озвучка` (for a title already released, while the user waits for a preferred high-quality dub/translation). These must not be conflated. The second status must not display or imply a future premiere date.
- Show personal progress compactly: season, current episode and total episodes (e.g. 1 сезон · 5 / 12 серий). This is separate from whether all episodes have been released.
- Franchise list shows each linked part's title and year; show IMDb rating only if a verified IMDb-specific value is available. Ignore the Kinopoisk rating present in the franchise table. Current part is highlighted.
- Library layout should become two columns on wide screens, with compact entries showing poster, title, type, personal status, season/episode, ongoing/update marker and edit control. Responsive layout collapses to one column on narrow screens.

## 5. Editor requirements

- Keep title, original title, kind, user status, season, current episode, total episodes, dubbing/translation, page URL, poster URL and note.
- Remove the visible "Source/site" input for new UI. Do not delete the stored `sourceSite` property from existing records; preserve backward compatibility and unknown fields.
- Keep poster URL as an internal/editable technical field if needed.
- Enrich dubbing/translation from the source with individual translator entries and Premium state; do not infer Premium from translator name.
- Original title should be populated from the dedicated HDRezka field, not guessed from the localized title.

## 6. HTML fixture evidence received

Saved HTML fixtures have now been inspected:
- two unreleased film pages (How to Train Your Dragon 2 and Road House 2);
- a Doctor Stone TV4 anime title page;
- a film page used to inspect translator Premium markers.

Confirmed evidence and selectors are recorded in `RICH_METADATA_FIXTURE_FINDINGS.md`. Key conclusions:
- unreleased pages expose explicit waiting text, expected release dates, title/original title, synopsis, poster and franchise markup;
- franchise parts use `.b-post__partcontent_item`; `.current` marks the selected title; `.td.num`, `.td.title`, `.td.year` and `.td.rating` expose row details;
- franchise row ratings in the inspected fixture are Kinopoisk, not IMDb;
- translator controls are in `#translators-list`; `.b-translator__item.active` marks selected translation; `.b-prem_translator` marks Premium in the inspected film fixture;
- Doctor Stone popularity is stored in the `title` attribute of `span.b-rgstats__help`; `.b-rgstats__list_item` contains translator label and percentage. No view count or minimum threshold was found.
- Re-opened the exact saved Doctor Stone title-page fixture and confirmed IMDb extraction: scope to `span.b-post__info_rates.imdb`; score is its nested `.bold`, vote count is its nested `i`. The same ratings row also contains Kinopoisk and World Art, both explicitly ignored. The IMDb redirect is a `/help/<base64>/` URL; validate any decoded destination host before retaining an IMDb identity.
- Cross-checked the same IMDb-only score/vote structure in the saved film fixture «Соперники Амзиа Кинга / Гнев улья» (IMDb 6.5; 10 347 votes). This confirms the selector on the inspected anime and film fixtures, but not every HDRezka template.
- The Doctor Stone fixture confirms release date/country/quality/age rows, genres via `span[itemprop="genre"]`, duration via `[itemprop="duration"]`, and full synopsis via `.b-post__description_text`. In this capture, `meta[itemprop="description"]` is truncated, so prefer the visible full synopsis and use schema description only as fallback.
- This is still one anime/series-style page fixture, not proof of identical selectors on all series/cartoon templates.

Remaining fixture gaps: direct trailer URL extraction and template differences for additional series/cartoon pages. IMDb's exact rating element is verified for the saved Doctor Stone fixture only; verify coverage on film and other page templates before treating it as universal. Do not ship guessed selectors based only on screenshots or third-party parser libraries.

## 7. Retrieval strategy and safety

- Do not assume Apps Script `UrlFetchApp` can fetch authenticated HDRezka pages; the existing feasibility record says it received Anubis/CAPTCHA.
- First implement a parser against saved HTML fixtures. This is deterministic and testable without network access.
- Then evaluate a browser-assisted capture path using the existing Brave extension / active authenticated browser session. Keep cookies and sync tokens out of GitHub and logs. Do not build cookie scraping or anti-bot bypass.
- A plain URL fetch can be an optional best-effort path only if it returns a normal HDRezka page. It must fail safely and explain when the user needs to use browser-assisted HTML capture.
- Never let a metadata refresh overwrite user-owned status, notes, watch progress, ratings or unknown fields.
- No live Drive write, deployment, setup, import, restore or production Vercel change as part of this draft.

## 8. Implementation sequence

1. Complete fixture inventory and settle all source field semantics (including IMDb vs Kinopoisk and popularity percentages).
2. Implement parser functions against saved HTML fixtures; extract only observed fields.
3. Add fixture-based parser tests and merge-preservation tests, including no-empty-array overwrite behavior.
4. Add safe preview-before-save metadata import/update operation, with backup and read-back if it writes the main library.
5. Add the detail card and personal progress display, including franchise navigation.
6. Convert the wide table to two-column responsive library entries while retaining filters, sorting, editing and delete protections.
7. Add the two confirmed personal statuses and update editor/filter options; hide source-site input without deleting legacy stored values.
8. Run source syntax, parser fixture, merge preservation, DOM contract and responsive UI checks.
9. Only after user review and the existing Apps Script read-only resource inspection, prepare a controlled update to the existing Apps Script project.

## 9. Confirmed ratings decision (2026-12-12)

The user explicitly confirmed that the Tracker must collect IMDb only. Kinopoisk is out of scope: do not request it, parse it, persist it, or show it. The rating column in the inspected HDRezka franchise markup is Kinopoisk and must be ignored. If an IMDb-specific rating is not available, show no rating rather than substituting another provider.

## 10. Confirmed status decision (2026-12-12)

The user explicitly confirmed two separate personal statuses:

- `Не вышел` — the title itself has not yet premiered. Display the expected release date from HDRezka when available.
- `Ожидается хорошая озвучка` — the title has already been released, but the user is waiting for a good-quality voice-over/translation. Do not treat this as an unreleased title and do not attach a future premiere date to this status.

These are personal library statuses (`status`), not substitutes for source metadata. Keep `releaseState` and `releaseDate` source-owned and independent. Import preview may suggest the appropriate personal status based on explicit page evidence, but must ask for confirmation. Metadata refresh must never silently change an existing personal status.

## 11. Current decision

No production implementation is committed yet. Fixture evidence is now sufficient to begin an isolated parser prototype, but direct trailer URL extraction and additional page-template coverage remain open. IMDb extraction is verified for the Doctor Stone fixture only. The working branch is isolated from `main`; no Google Drive data, Apps Script deployment or Vercel production resource has been changed.


## 12. Confirmed synchronization and system-status behavior (2026-12-12)

The user clarified that the library should use compact **system statuses on the title row/card**, not separate notification messages. The Vercel screenshot supplied on 2026-12-12 is the visual/behavioral reference for this row layout; Vercel itself remains read-only and must not be changed.

### User-owned and system-owned state

- User-owned personal status is selected by the user (examples confirmed: watching, watched, postponed, not released, waiting for a good voice-over).
- System-owned status is calculated by Tracker and is not manually selectable. Examples: `Нові серії`, `Статус перегляду неясний`, `Реліз вийшов — перевір озвучку`, and a short new-franchise-part state where appropriate.
- A system status is displayed in place of the ordinary personal-status badge on the compact row, but it must not overwrite the stored personal status.
- Keep progress and availability text as separate fields/visual elements, following the supplied Vercel example: season/current episode plus a compact phrase such as «дивитись ще 13 серій у 4 сезоні».
- UI strings should be Ukrainian and short. For new episodes use exactly the concise label «Нові серії»; do not enumerate episode numbers in the status badge. Availability/progress text alongside it can show the remaining count and season.

### New episode detection

- Compare the latest source-verified available episode/season data with the last user-confirmed watch progress.
- If additional episodes exist beyond the user's progress, calculate the system status «Нові серії».
- Do not advance user progress merely because new episodes appeared. If the user remains on episode 2 while episodes 3–6 are released, progress remains episode 2 and availability reflects the new total.
- Multiple new episodes still produce one compact status, not multiple notifications.
- If the user marks a title as watched, ordinary newly added episodes must not automatically replace that personal status with «Нові серії». A genuinely new season or franchise continuation may still be surfaced as a separate system event/state.

### Missing progress must never erase known progress

- A missing progress field in a sync response is **unknown**, not zero, not episode 1, and not a deletion instruction.
- Preserve the last successfully captured season, episode, and known episode total when the source response omits them or parsing fails.
- Track the result of progress retrieval separately from the progress value itself (e.g. last successful observation, consecutive failed/unknown checks, last check time and diagnostic reason).
- After repeated checks fail to establish current progress, show a small red secondary message «Статус перегляду неясний». Do not replace the last known progress text.
- A single transient failure should not immediately produce a persistent warning; the threshold for repeated failures must be configurable/explicitly settled during implementation.
- A later successful observation clears the uncertainty state and updates progress only from verified data.
- Explicit user action (e.g. marking as watched or editing progress) remains authoritative; source refresh must not silently undo it.

### Release and translation checks

- For a title previously marked «Не вийшов», when the source explicitly indicates that the release has occurred, show a short system status such as «Реліз вийшов — перевір озвучку». Do not decide whether a translation is acceptable.
- For a released title with personal status «Очікується хороша озвучка», detect newly appearing **non-Premium** translator options. Show a short system status «Вийшла нова озвучка» / «Перевір озвучку» for user review.
- Premium-only additions do not trigger this status and do not clear or change the personal waiting status. Premium is treated as paid and not suitable for satisfying this user's waiting criterion.
- The user manually inspects the new translator and decides whether to retain the waiting status or change it. Tracker never grades translation quality or changes personal status automatically.
- The same short system-state approach applies to new franchise parts/seasons; do not send repeated standalone notifications for unchanged events.

### Four synchronization jobs

1. Initial full library population: collect all available verified metadata for each imported title, with preview and explicit confirmation.
2. Routine library sync: update watch-list progress, newly available episodes, and newly added items from the user's continue/watch-later list.
3. Continuation/franchise scan: detect new seasons, films, OVAs, specials and related parts using HDRezka franchise relationships, not title-name similarity alone.
4. Release/translation scan: detect release-state changes and new non-Premium translation options for titles the user is waiting on.

### Two acquisition adapters, one processing pipeline

Prepare the design for both browser-assisted Brave capture and a future Google Apps Script direct-fetch adapter. Both must feed the same validation, parsing, normalization, matching, diff, preview, merge and audit pipeline. The direct Google adapter is an unproven future option; a one-time cookie transfer does not guarantee durable authenticated access. Never log or store credentials/cookies in the library, GitHub or sync logs. Do not implement cookie extraction or anti-bot circumvention. If direct retrieval fails or expires, the browser-assisted route remains the fallback.


## 13. Initial rich-metadata population for the existing library (2026-12-12)

Important distinction: the existing personal library is **not empty**. The previously imported baseline contains 425 records (Anime 229, Multfilm 28, Serial 49, Film 119). What is initially empty/incomplete is the new rich-metadata layer. Therefore this phase is an enrichment of existing records, not a fresh import and not a replacement of the library.

### Initial enrichment workflow

1. Read the current library and create an immutable audit snapshot/backup before enrichment. No record is removed, reordered, re-created or assigned a new local ID.
2. Build an inventory of all 425 records, including title, kind, existing `rezkaId`, URL, poster, source and current personal fields. Classify records by whether a reliable HDRezka page URL/ID is already known.
3. Resolve missing page matches using stable HDRezka ID first, then exact canonical URL. Title-only or fuzzy matches are candidates only and must be reviewed; never silently merge on title similarity.
4. Fetch/capture source pages in controlled batches. Initial pass should gather the fullest available metadata per matched page, not only progress. Use the same parser and normalized metadata contract for browser-assisted and any future direct-Google retrieval.
5. Produce a preview report before any write: total inventory, matched, unmatched, ambiguous, inaccessible, parse-failed, partial, fully enriched; per-field coverage; duplicate source IDs; and a sample of proposed changes.
6. Apply only verified source-owned fields. Missing, inaccessible, or unparseable pages leave existing values unchanged. Empty arrays and blank strings are not deletion instructions.
7. Preserve every personal field, local ID, record order, unknown field and existing source data not explicitly updated. Do not silently change personal status or watch progress during metadata enrichment.
8. Commit in small resumable batches with a stable run ID and per-record outcome. A failed batch must not cause already successful batches to be repeated destructively or cause unprocessed records to be marked complete.
9. Before each write, re-read the current library under lock and verify optimistic concurrency. Create a backup, merge only the approved delta, write, read back and compare. On conflict or mismatch, stop rather than retrying blindly.
10. After all batches, generate a completion report and retain a list of records needing manual URL resolution or another capture attempt.

### Per-record enrichment outcomes

Use distinct outcomes such as `matched_full`, `matched_partial`, `unmatched`, `ambiguous_match`, `source_unavailable`, `parse_failed`, and `pending`. These are operational outcomes, not personal watch statuses. They must not be presented as user-selected statuses.

### Scope separation

- Initial enrichment fills rich title metadata and captures a baseline of source translator/franchise/release information where available.
- It does not import the continue list again, change current progress, or reset the existing 425 records.
- The first successful enrichment snapshot becomes the comparison baseline for later detection of new episodes, new franchise parts, release changes and newly appearing non-Premium translators. Do not infer that an item is newly added merely because the first enrichment discovers it for the first time.
- Routine progress synchronization is a separate subsequent job and must continue to preserve last-known progress when the source omits it.

### Matching and data safety

- Primary identity: stable `rezkaId`.
- Secondary identity: exact canonical HDRezka URL after safe host/path normalization.
- Never use localized title alone as an automatic identity key; franchise members can have similar titles and titles may change.
- If one source page appears to match multiple library records, or one library record has conflicting source IDs/URLs, mark it ambiguous and require review.
- Keep source URL and source ID provenance so future mirror/domain changes can be reconciled without duplicate entries.

### Initial scan completion criteria

The initial scan is complete only when every existing record has an explicit outcome, every accepted match has a source snapshot timestamp/version, all proposed field updates have passed preview and merge-preservation tests, and unresolved records are listed. “Complete” does not mean every field is populated: unavailable source fields remain blank/unchanged rather than guessed.


## 14. Franchise navigation, continuation discovery and duplicate prevention (2026-12-12)

### Franchise is a source relationship, not an automatic library grouping

- Use the HDRezka franchise link and its ordered parts list as the authoritative relationship when present.
- Do not infer franchise membership solely from similar titles, shared words, character names or matching years.
- The detail card should show the franchise parts in HDRezka source order, including title and year when available; the current part is highlighted.
- Selecting a franchise part should open/select that title within the same detail experience (or navigate to its source page when no local metadata exists), without confusing the selected franchise part with the user's personal watch status.
- Franchise membership does not mean every part is already in the user's library. The card may display related parts that are not imported.

### Newly discovered franchise part

- When a later scan discovers a franchise part absent from the library, record it as a discovery candidate/system event; do not silently create a library record or assign a personal status.
- Show a concise system state such as «Нова частина» on the relevant parent/franchise card and let the user open the franchise list to inspect it.
- Offer an explicit user action to add the selected part. Before adding, show its title, year, type and canonical HDRezka URL; collect full metadata through the normal preview/validation pipeline.
- If the user declines or postpones adding it, retain the discovery state without repeatedly generating the same event on every sync. A later source change (new URL/ID, release transition or genuinely new part) may create a new event.
- Adding one part must not automatically add every other part in the franchise.

### Duplicate prevention and identity

- First compare stable HDRezka `rezkaId`; then compare exact canonical page URL.
- If the part is already in the library, link it to the franchise relationship; do not create a second record.
- If a part has no stable ID and URL is missing/ambiguous, do not auto-add. Mark it for review.
- Keep one library record per actual HDRezka title page, even when it appears in multiple franchise lists. Store relationships separately rather than copying/cloning entries.
- Do not merge distinct seasons/OVAs/movies merely because their names are similar. Conversely, do not create duplicate entries for a title already present under a slightly different localized display title when its HDRezka ID or canonical URL matches.

### Franchise change detection

- Compare ordered franchise snapshots only after successful page parsing. A failed or partial parse must not be interpreted as removal of old parts.
- New source-order items create discovery candidates. Reordering or changed labels update franchise metadata but do not create a new title if identity matches.
- Missing rows in a later incomplete snapshot do not delete stored relationships. Removal requires a verified complete source snapshot or explicit user action.
- The source's `current` flag identifies the current page's row in the franchise list; it is not a watch-progress field and must not overwrite the user's season/episode.


## 15. Title detail card and responsive library UI (design baseline, 2026-12-12)

### Library row/card

- Retain the compact information hierarchy shown in the user's Vercel reference screenshot: poster, title, type, status badge, season/current episode and remaining available episodes, plus edit action.
- On wide screens, use a responsive two-column library grid; on narrow screens, one column. Do not force a horizontally scrolling table on mobile.
- System status occupies the status-badge position while active, but personal status remains stored. Progress/availability and the red progress-uncertainty note are separate lines.
- The uncertainty note is small and red, secondary to the main status/progress. Do not replace last-known progress.
- Poster and title open the detail card. Edit remains a separate explicit action and must not accidentally open the detail card.

### Detail card layout

Use a responsive modal/detail panel with a clear close/back action and this order:

1. **Header:** poster on the left; title, original title, kind/year and compact status/progress facts on the right. Source release state is shown separately from personal/system status.
2. **Core facts:** IMDb rating and IMDb link only when verified; release date/year, country, genres, quality, age rating and duration. Omit unavailable fields rather than showing empty labels or placeholders.
3. **Synopsis:** full available HDRezka description below the header/core facts. Do not use the heading «Про что фильм»; use no heading or a concise «Анотація».
4. **Translations:** list available translator names, language where known, Premium marker, and active/selected marker. Show source popularity percentages separately and label them as popularity, not quality. Do not infer a translator is good based on popularity. Premium must be visibly distinguished as paid and must not count as an acceptable non-Premium option for the user's waiting rule.
5. **Franchise:** show ordered related parts with title/year; highlight current part; show IMDb rating only if verified from an IMDb-specific source. Selecting a part opens its local detail if present, otherwise shows a compact source preview with explicit add action.
6. **Technical/source details:** avoid cluttering the main card with parser IDs, sync diagnostics, source metadata timestamps or raw URLs. Keep them in an optional expandable technical section only if needed for troubleshooting. No trailer-play button.

### Missing data and loading states

- Do not display fake placeholders, zero ratings, blank labels or invented values.
- If a section has no verified data, omit it or show a concise neutral “not available” state only when the user needs to understand why a feature is absent.
- Loading, source unavailable, parse failure and stale cached metadata are distinct states. A failed refresh must not make previously saved metadata disappear.
- Clearly distinguish stored/cached metadata from newly refreshed data when a refresh failed.

### Interaction and accessibility

- Poster/title opens details; edit button opens editor; franchise part selection is separate from edit.
- Close/back returns to the same filtered/sorted library position.
- Keep keyboard focus usable in modal and provide visible focus states; buttons need descriptive labels, not icon-only actions without accessible text.
- On mobile, stack poster above or beside title facts depending on available width; collapse long sections (translations/franchise) behind compact section headings without hiding the most important status/progress.
- Keep personal status editing in the editor. System statuses are read-only and cannot appear as selectable editor options.

### Preserve existing workflows

- Keep current search, filters, sorting, editing and delete protections.
- Remove the visible Source/site editor input as previously agreed, while preserving legacy stored `sourceSite` values.
- Keep poster URL as an internal technical field if needed; do not make the user manage it in the main detail view.
- Do not add a trailer-play control to the detail card.


## 14. Translator snapshot history and acknowledgement (2026-12-12)

### Translator identity and snapshot completeness

- Treat a translator option as an identity, not as a row position or currently selected option.
- Identity priority: stable HDRezka `data-translator_id` first. If absent, use a conservative normalized composite of visible translator name plus explicitly verified language and any explicit age label (for example, 18+). Do not merge two options merely because their names look similar when their language/age differs or is unknown.
- A translator snapshot records the complete observed option set and, per option, its stable ID when present, visible name, verified language, explicit Premium marker, explicit active marker, and any explicit age label. Record capture time and source page URL at snapshot level.
- Active/selected is volatile presentation state. A change of active translator is not a newly added translation and must not trigger the waiting-for-voice-over system status.
- Translator ordering, popularity percentage/rank changes, and display-name-only cosmetic changes are not new-option events. Popularity remains viewer preference, not quality.
- Compare snapshots only when the translator list was parsed successfully and completely. Missing container, truncated/partial capture, parser error, or ambiguous duplicate identities is an unknown observation: preserve the last good snapshot and do not add/remove options or create events.

### What qualifies as a new available voice-over

- A first successful capture establishes the baseline and never generates a “new translation” event.
- After baseline, a genuinely new translator identity qualifies for review only when its current Premium state is explicitly false.
- An existing Premium option that is explicitly changed to non-Premium may qualify as a newly available ordinary option. An ordinary option changing to Premium does not qualify and must not be treated as acceptable.
- A new Premium option alone never qualifies. Unknown/missing Premium state is not equivalent to non-Premium and must not trigger the event.
- A renamed option with the same stable translator ID is the same option, not a new one. If there is no stable ID and identity cannot be resolved safely, mark the comparison ambiguous and require review rather than raising a confident event.
- Do not infer language from a name, flag, or branding unless the source fixture provides an explicit, deterministic mapping. Preserve unknown language as absent.

### User acknowledgement and event lifecycle

- Run the new ordinary-translation check only while the personal status is «Ожидается хорошая озвучка» and the title is already released.
- When the user manually confirms/re-applies «Ожидается хорошая озвучка» after inspecting the available options, store the latest complete successful translator snapshot as the reviewed baseline. This prevents the same already-seen option from triggering again on the next sync.
- If the user changes to another personal status, pause this check. Do not clear the snapshot history; if the user later reselects the waiting status, take a fresh reviewed baseline at that confirmation point.
- A detected new ordinary option creates one review event tied to its translator identity and first-seen snapshot. Repeated syncs with the same unchanged option must not recreate or re-show the same event.
- The event is acknowledged when the user opens/reviews the translation options or explicitly confirms the waiting status again. Keep event acknowledgement separate from personal status and from the active translator selection.
- Tracker never chooses a translator, changes the selected `dubbing` value automatically, grades quality, or changes the user's personal status.

### Required isolated tests

1. First snapshot with several ordinary and Premium options creates no event.
2. A new explicitly non-Premium stable ID creates one event while waiting status is active.
3. Repeated identical snapshot does not repeat the event.
4. Active translator switch alone creates no event.
5. Reordering or popularity percentage changes alone create no event.
6. New Premium-only option creates no event.
7. Premium-to-ordinary transition creates one review event; ordinary-to-Premium does not.
8. Unknown Premium flag creates no event.
9. Same stable ID with renamed label is not a new option.
10. Missing/partial translator list preserves last complete snapshot and creates no event.
11. No-ID fallback identity handles explicit language/age distinctions conservatively; ambiguous identity is flagged for review.
12. Re-applying the waiting status records a new reviewed baseline; options already present at that point do not re-trigger.
13. Changing away from waiting status pauses detection; reselecting it takes a fresh baseline.
14. Translator checks never mutate personal status, selected dubbing, watch progress, or unknown record fields.

No parser, UI, Drive data or deployment changes are included in this design update.

## 15. System-status precedence and simultaneous events (2026-12-12)

### One primary badge, independent secondary warning

- A compact library row has one primary system-status badge at a time. Never concatenate several long statuses into one badge.
- Progress-observation uncertainty («Статус перегляду неясний») is a separate small red secondary warning, not a competing primary badge. It must not hide the last-known progress or replace a meaningful primary event.
- Keep source facts, personal status, derived primary status, secondary warning and event acknowledgement as separate state. Choosing which badge to display must never delete or acknowledge the underlying event.

### Eligibility before precedence

First determine which states are genuinely eligible; do not rank states that should not exist:

- «Реліз вийшов — перевір озвучку»: only after explicit source evidence of release for a title whose personal status is «Не вийшов». It asks the user to inspect release/translation availability.
- «Вийшла нова озвучка»: only for an already released title whose personal status is «Ожидается хорошая озвучка», and only for a newly available explicitly non-Premium option under the translator snapshot contract.
- «Нова частина»: only for a newly detected HDRezka franchise part/continuation not already linked to the library record, based on a successful complete franchise snapshot.
- «Нові серії»: only when verified available episodes exceed the user's last confirmed progress, and the personal status is not «Переглянуто» under the existing watched-title exception.
- No event should be generated from missing/partial source data, first-baseline discovery, or an unchanged previously observed condition.

### Primary badge precedence when multiple eligible states coexist

Use this deterministic order for the single primary badge:

1. «Реліз вийшов — перевір озвучку»
2. «Вийшла нова озвучка»
3. «Нова частина»
4. «Нові серії»

The first two are tied to mutually exclusive personal-status contexts in normal operation, but the order remains deterministic if imported/legacy data temporarily makes both eligible. A newly discovered franchise continuation takes precedence over routine episode availability because it may represent a separate title to inspect/add. Episode availability remains visible in the progress/remaining-episodes text even when another primary badge is shown.

### Multiple events and acknowledgement

- Keep all eligible event records internally, even when only one can occupy the primary badge.
- A lower-priority event is pending, not discarded. When the higher-priority event is acknowledged or no longer eligible, promote the next pending event without requiring a new source change.
- Acknowledgement is per event/identity, not a global “clear all” operation. Merely displaying a badge does not acknowledge it.
- A user opening the relevant detail section may acknowledge the corresponding event only if that interaction clearly presents the new item/option; otherwise require explicit review/confirmation.
- Do not repeatedly show an acknowledged event while its source snapshot remains unchanged. If a distinct new episode batch, franchise part or translator identity appears later, it is a new event.
- If a user changes personal status, recompute eligibility but preserve event history. A state that becomes ineligible should be hidden, not deleted; if it becomes eligible again, do not resurrect an already acknowledged unchanged event.
- The small progress-uncertainty warning is resolved only by a later successful progress observation; it is not acknowledged by opening the card.

### Presentation fallback

- Keep one primary badge and, when applicable, the independent red uncertainty note.
- Do not add a row of multiple colored badges on narrow screens. Pending lower-priority events remain discoverable in the detail card, with concise labels and explicit review actions.
- Progress and remaining episode count remain visible regardless of which primary badge wins.

### Isolated precedence tests

1. New franchise part plus new episodes: primary «Нова частина»; progress still reports available episodes.
2. New dub plus new franchise part: primary «Вийшла нова озвучка»; franchise event remains pending.
3. Release detected plus any stale lower-priority pending event: release status is primary; other event history is retained.
4. Multiple pending events: acknowledging the primary promotes the next eligible pending event.
5. Progress uncertainty plus any primary event: primary badge remains; uncertainty is a separate red secondary note.
6. Watched title plus ordinary new episodes: no «Нові серії»; separately verified new franchise part may still appear.
7. Acknowledged unchanged event does not return on repeated sync.
8. Changing personal status hides ineligible states without deleting history or silently changing the personal status.

No parser, UI, Drive data or deployment changes are included in this design update.

## 16. Watch-progress synchronization contract (design, 2026-12-12)

### Separate what the user watched from what the source offers

- Do not use one season/episode pair to represent both user progress and source availability. These are different facts.
- User progress is the last position the user confirmed/recorded. Source availability is the latest position/count HDRezka explicitly reports as available.
- Keep existing legacy `season`, `episode`, and `totalEpisodes` readable during migration. Before changing their meaning or writing new fields, inspect the current Code.gs and library schema and produce a migration map. Never silently reinterpret existing values.
- Proposed logical model: user progress (season + episode, with optional episode identity); source availability (season(s), latest available episode/total where explicitly known); observation health (last successful check, last attempted check, consecutive unknown/failure count and reason).
- Source refresh may update source availability only. It must not advance, reset or overwrite user progress.

### Source observation rules

- A progress value is usable only when the captured page clearly identifies the title and the relevant season/episode/count. Store source URL and capture time with the observation.
- Distinguish a successful observation with a known value, a successful observation that explicitly establishes no available episode, an unknown/omitted value, an inaccessible page, and a parse failure. Unknown is never zero.
- Missing season/episode/count, a changed page layout, an empty parsed field, or a failed request is not evidence that episodes were removed.
- Keep the last successful source-availability snapshot when a later check is unknown or fails. Do not clear the user's last confirmed progress.
- Compare only successful, sufficiently complete observations. A partial response may update an independently verified field, but cannot be treated as a complete snapshot or used to infer deletions.

### New-episode calculation

- Compare source-verified available episode positions with the user's last confirmed progress within the same season/episode sequence.
- Show «Нові серії» only when at least one source-verified episode is beyond the user's progress. Do not infer this from a changed total alone if season identity or numbering is ambiguous.
- Keep the user's progress unchanged. Display progress and availability separately, e.g. «4 сезон · переглянуто 2» plus «доступно ще 13 серій» only when the counts support that calculation.
- If the user progress is unknown, do not claim a precise remaining count. Show only verified availability or no count.
- If the source reports a new season, compare it as a season transition, not as episode 1 being greater than an earlier season's episode number. Preserve the last confirmed progress until the user updates it.
- A title marked «Переглянуто» does not receive «Нові серії» for ordinary episode additions. A genuinely new season or franchise part may be surfaced through the corresponding separate event, without changing the personal status.

### Seasons, specials, OVAs and nonstandard numbering

- Treat season identity as part of the episode key. Episode 1 in season 2 is not episode 1 in season 1.
- Do not merge specials, OVA/ONA, films, recap episodes or franchise parts into a numbered TV season solely because the title is similar.
- Prefer a stable source episode ID or canonical episode URL when the captured source exposes one. Otherwise use a conservative composite of title-page ID, season identifier, episode number and explicit special/type label.
- Preserve source labels such as «Special», «OVA», «ONA», «Фильм» and source numbering when present. Do not normalize unusual numbering into a guessed sequential count.
- If HDRezka numbering is missing, duplicated, reordered or ambiguous, retain the raw observed label and mark availability comparison as uncertain; do not generate a false new-episode event.
- A special or OVA that is an explicit franchise part is handled by the franchise relationship workflow. It is not automatically counted as a new episode in the main season.

### User edits and reconciliation

- Explicit user progress edits are authoritative and update the user's progress baseline.
- After an explicit progress edit, recalculate pending «Нові серії» against the latest known source availability. Do not delete the source snapshot.
- If a user marks a title watched, keep that personal status even when new ordinary episodes appear. The progress can remain as recorded.
- If a user corrects progress downward or changes season, accept the edit; do not automatically “correct” it back from HDRezka.
- A source-side reduction in episode count is not a request to reduce user progress. Retain the last-known availability snapshot and mark the new observation for review if the contradiction is material.

### Failure handling

- Track last attempt separately from last successful observation.
- One failed/unknown check does not show a persistent warning.
- Repeated failures may show «Статус перегляду неясний» as a secondary warning, while keeping last-known progress and availability visible. The failure threshold must be a named configurable constant and settled during implementation/tests.
- A successful, sufficiently complete observation clears the uncertainty counter. A partial observation must not clear uncertainty for fields it did not verify.
- Never interpret a temporary site challenge, login state, missing player, empty page or parser mismatch as zero episodes or as a completed title.

### Required isolated tests

1. User progress stays at episode 2 when source availability grows from 2 to 6.
2. Missing episode/count preserves last-known values and creates no deletion.
3. Explicit zero/no episodes is distinct from missing/unknown.
4. New season is not compared numerically with the previous season's episode number.
5. Specials/OVA/ONA/films are not silently folded into a numbered season.
6. Ambiguous or duplicate episode numbering creates no confident «Нові серії» event.
7. A watched title does not receive «Нові серії» for ordinary episode additions.
8. Explicit user progress edits remain authoritative after sync.
9. A source-side count reduction never lowers user progress.
10. One failure does not create a persistent uncertainty warning; repeated failures follow the configured threshold.
11. Partial observations do not erase other fields or falsely clear their uncertainty.
12. Parser failure and source unavailability preserve cached progress and availability.

### Evidence boundary

The currently inspected saved fixtures establish title-page metadata, translator and franchise structures, but do not yet establish a complete, stable set of selectors for episode progress across series/anime/cartoon templates. Before implementing the progress parser, inspect actual saved `/continue/` and episode/player HTML fixtures and record selectors per page template. Until then, the above is the behavioral contract, not a claim that the source parser is ready.

## 17. Existing Code.gs merge-path audit for initial enrichment (2026-12-12)

The current working-branch `Code.gs` was inspected read-only. This is a code-path audit, not a production change.

### Confirmed safe existing behavior

- `parseLibraryText_` preserves the full top-level JSON document and validates the entries array.
- `mergeEntries_` retains the existing array order, preserves the existing local `id`, copies all old record properties first (therefore retaining unknown fields), and explicitly preserves the fields listed in `USER_FIELDS`.
- `commitHtmlImport` acquires a script lock, re-reads current data, creates a backup, writes, reads back and compares the serialized result.
- `commitHtmlImport` re-merges against the latest library while holding the lock, so it avoids using a stale client-side merged array.

### Critical mismatch for metadata-only enrichment

The existing HTML-import merge path is **not safe to reuse unchanged** for the initial rich-metadata enrichment:

1. `mergeEntries_` matches only `rezkaId || id`. It does not attempt exact canonical URL matching. It cannot safely resolve an existing record that has a URL but no stable Rezka ID.
2. If the incoming `rezkaId` does not match the existing `rezkaId || id`, the incoming record is appended as a new record. That is unacceptable for enrichment because it can create duplicates among the existing 425 records.
3. `SOURCE_FIELDS` currently includes legacy `season`, `episode` and `totalEpisodes`. The merge copies these fields whenever present in the incoming record. They must not be emitted by the rich-metadata-only parser until the legacy progress semantics have been mapped and a separate progress update path is approved.
4. The `USER_FIELDS` allowlist does not include `season`, `episode` or `totalEpisodes`. Those properties are currently treated as source-owned by this merge implementation. This confirms that the current code does not yet separate user-confirmed progress from source episode availability.
5. The existing `commitHtmlImport` is an import/continue-list operation. Calling it for rich metadata would mix enrichment with import behavior and could append records or alter fields outside the intended metadata scope.

### Required dedicated enrichment path

Before any write to the main library, implement and test a separate metadata-only merge path with these properties:

- Accept only a validated metadata patch for an already matched existing record. Do not accept new entries in this operation.
- Match stable `rezkaId` first. If absent, match exact canonical URL after strict safe normalization. If neither gives one unique match, return `unmatched` or `ambiguous_match`; never append and never use fuzzy title matching for an automatic write.
- Use an explicit metadata-only field allowlist that excludes personal status, progress, legacy `season`/`episode`/`totalEpisodes`, selected `dubbing`, notes, ratings, dates, favorites, local ID, order and unknown fields.
- Omit absent, blank and empty-array values; do not treat them as deletion instructions.
- Re-read under lock, verify the expected library version/hash, create a backup, merge only approved metadata fields, write, read back and compare. Stop on any conflict or mismatch.
- Keep initial enrichment outcomes in a resumable audit manifest, not by inserting temporary status fields into user records without a separately approved schema change.
- Make the preview report show per-record match reason and all proposed field changes, plus counts for duplicate IDs, URL collisions, ambiguous matches and records that would otherwise be appended (which must be zero).

### Migration gate for progress fields

Before any future progress sync writes `season`, `episode` or `totalEpisodes`, inspect representative current library records and document what those legacy values mean in practice. Then define a migration map to separate user progress from source availability. Until that is done, the metadata enrichment patch must never write these three fields.

No code, Drive library, Apps Script deployment or Vercel resource was changed during this audit.

## 18. Read-only legacy library schema inventory (2026-12-12)

A helper named `previewLibrarySchemaInventory()` has been added to `Code.gs` on the isolated working branch. It calls the existing `readLibrary_()` path and returns aggregate counts for selected legacy/source/user fields, value distributions for `season`, `episode`, `totalEpisodes`, `status` and `dubbing`, and up to 40 redacted progress samples.

The report deliberately excludes titles, local IDs, HDRezka IDs, URLs, notes and other free-text fields. It performs no Drive write, backup, property update, setup, import, restore or deployment action. The function also logs the JSON report to the Apps Script execution log for convenient copying.

**Execution is still pending.** The helper must be copied into the existing main Apps Script project and run manually by the user. The returned report is required before a reliable migration map can be finalized. No assumptions about the meaning of existing `season`, `episode` or `totalEpisodes` values should be made until that report is reviewed.

The helper is a temporary audit utility on the feature branch; it is not exposed through the Web App UI and is not deployed.

## 19. Live legacy library schema inventory results (2026-12-12)

The user executed `previewLibrarySchemaInventory()` in the existing main Apps Script project. Execution completed successfully at **2026-12-12T03:03:51.209Z**; the library snapshot timestamp was **2026-12-12T00:06:10.655Z**. This was a read-only operation.

- Total: **425** records — Anime 229, Film 119, Series 49, Cartoon 28.
- All 425 records are HDRezka records and have `id`, `rezkaId`, `url`, `sourceSite`, `kind` and `status`.
- All 425 current `status` values are `Смотрю`. This is observed data; it is not permission to change personal statuses.
- `season`, `episode` and `totalEpisodes` are each present on one record only, and all three are empty strings on that same record. They are absent on the other 424 records. There is no usable stored watch-progress value in these tracked legacy fields.
- `dubbing` and `note` are each present once as empty strings; absent on 424 records.
- `notes`, `rating`, `userRating`, `watchedAt`, `lastViewedAt`, `userStatus` and `favorite` are absent on all 425 records.

### Implementation consequences

1. Do not migrate the one set of empty legacy progress properties. Keep those legacy names backward-compatible and exclude them from metadata-only writes.
2. Model user-confirmed progress and source availability as distinct new concepts. Missing progress means unknown/not captured, not zero or watched.
3. The inventory does not establish whether other unknown properties or a separate Vercel library contain progress. No claims are made about those sources.
4. Do not create optional user fields with placeholder values. Add them only through a real user action or the approved schema.
5. The initial rich-metadata pass remains an in-place enrichment of the existing 425 records. It must not append, reorder, recreate, or reset personal status.

The inventory did not write to Drive, change any library record, or deploy code.

## 20. Metadata-only enrichment preview prototype (2026-12-12)

A pure `previewMetadataEnrichment_(currentEntries, patches)` helper and a dedicated `tests/metadata-enrichment.test.js` test file have been added on the isolated working branch.

The prototype implements:
- ID-first matching; exact canonical URL fallback only when the patch has no usable ID.
- Conservative URL normalization without relying on browser-only APIs.
- HDRezka-only URL fallback; no title/fuzzy matching.
- Explicit outcomes for unmatched, ambiguous and duplicate-target patches.
- A strict metadata allowlist; personal status, legacy progress, selected dubbing, notes, ratings, date semantics, identity, order and unknown fields cannot be changed.
- Blank/null/empty-array omission and a hard zero-append result.
- Pure in-memory preview only. It is not connected to `commitHtmlImport`, Drive or the Web App.

### Verification status

- [x] Prototype and dedicated test source committed to the feature branch.
- [ ] Execute `node tests/metadata-enrichment.test.js` against a local checkout and record exact output.
- [ ] Execute existing merge/UI tests after the new helper is added.
- [ ] Add and test the separately approved live commit path only after preview tests pass and the user explicitly authorizes a Drive write workflow.

No Google Drive library, Apps Script deployment, Vercel Production resource or live record has been changed.

### 2026-12-12 isolated prototype verification

- [x] Compile the exact current `Code.gs` fetched from the feature branch with a JavaScript V8 function compiler — PASS.
- [x] Execute 11 isolated behavior groups against the exact fetched `Code.gs` source in an in-memory V8 harness — PASS. Covered ID matching, URL fallback, no append, user/progress preservation, unknown-field preservation, manual-record exclusion, ambiguous ID/URL, no ID-to-URL fallback, empty-value preservation, duplicate patch-target rejection and unsafe URL rejection.
- [ ] Run the committed Node test file with `node tests/metadata-enrichment.test.js` in a local repository checkout. The repository test file itself has not been run by the Node CLI in this environment.
- [ ] Run existing merge and UI Node test files.
- [ ] No Apps Script runtime test has been performed; no Drive writes are implemented or authorized.


## 21. Franchise and translation parser draft (2026-12-12)

A conservative parser draft has been added on feature/rich-hdrezka-metadata-draft for:
- Available translator items: ID, visible name, explicit language label, explicit Premium marker and active selection.
- Translation popularity: separate viewer-preference percentages and source rank; no invented counts or thresholds.
- Explicit franchise relationship: franchise URL and source-ordered parts with title, year, source order, current flag and approved HDRezka URL when present.
- Franchise rating field is ignored because inspected fixture evidence identifies it as Kinopoisk. IMDb remains the only supported rating.

Synthetic tests were added for these mappings. They are contract tests, not a substitute for regression against the sanitized real page captures. CI run 48925499417 for test commit 77465227 initially failed because the parser selected only LI translator items. Commit 0383c6c992b679443920cf177960b9f5f0410066 fixed DIV translator items, generic #translators-list lookup and nested Premium marker detection. GitHub Actions run 48925609660 completed SUCCESS; Fixture safety, Metadata parser and merge contracts, Merge contract and UI contract all passed. This remains synthetic test coverage, not full live-template validation.

Next required gates:
1. Confirm the latest GitHub Actions run succeeds; inspect logs and fix any failures.
2. Run the new parser against sanitized fragments derived from the actual Doctor Stone and film captures. Never commit raw saved pages because they contain session/account data.
3. Validate translator item tag/class placement and language flag labels, and ensure popularity percentages parse from the encoded title attribute.
4. Validate franchise rows including a current row without an anchor, a prior row with an anchor, and the absence of an approved URL.
5. Verify the parser does not emit empty arrays when a block is missing or incomplete.
6. Only after these checks, consider extending parser coverage to series/cartoon page templates.
7. Do not connect this parser to live Drive writes or deploy it. A production metadata-only write path requires separate explicit authorization and its own preview/backup/lock/concurrency/read-back safeguards.


## 15. Parser hardening follow-up (2026-12-12)

The parser now prefers the visible `.b-post__description_text` synopsis over schema/Open Graph copies, because the saved Doctor Stone capture demonstrates that the schema description may be truncated. Schema description and Open Graph remain fallbacks only.

The balanced-block scanner now respects quoted `>` characters, skips HTML comments and does not count self-closing tags as nested openings. This improves the fragment parser but does not make it a general-purpose HTML parser; script/style contents, malformed markup and unusual template structures still require fixture-led review.

New regression assertions cover these scanner boundaries and a franchise current row that has no anchor/data-url. The previous row's approved anchor URL is still retained. The source branch contains these changes, but a new CI run covering them has not yet been confirmed. Earlier successful CI does not validate these follow-up commits.

Remaining next steps:
1. Add a clearly labeled sanitized Doctor Stone regression fragment covering actual translator list, encoded popularity tooltip and franchise rows. Current tests for popularity/franchise relations are synthetic, not byte-extracted from the saved capture.
2. Obtain actual sanitized bytes or a user-supplied trimmed fragment; the current Project file retrieval path exposed search snippets but did not authorize raw-byte materialization.
3. Run and inspect the complete GitHub Actions workflow for the latest branch commit.
4. Review the parser against additional representative series/cartoon pages before expanding template claims.
5. Keep the parser isolated; no Drive writes, deployment, import or Vercel Production changes.


## 16. Corrected saved-capture findings (2026-12-12)

A reinspection of the actual saved Project HTML files corrected earlier inventory assumptions:
- Amzia King has seven translator controls, including `Оригинал (+субтитры)` ID `238`; the sanitized fixture now matches the title-attribute-based source markup.
- Doctor Stone TV4 has six translator controls and five franchise parts. The current franchise row is unlinked; prior rows have source URLs. Displayed franchise year strings include `год`; the parser now extracts the numeric year token.
- The Doctor Stone popularity element is only a tooltip trigger/configuration (`data-attrs`). The saved HTML has no tooltip title, no `.b-rgstats__list_item` rows and no percentages. The earlier percentage observations are not verified by the currently available saved files. Popularity extraction remains synthetic-only and must be omitted in real metadata until an actual tooltip payload is captured.

A new minimized/reconstructed sanitized relations fixture is at `tests/fixtures/doctor-stone-relations.html`. It preserves only observed translator/franchise values and selector structure; it is not a byte-for-byte raw capture. No account/session values, scripts, comments, player payloads or Kinopoisk rating cells are retained.

CI run `48926832497` for commit `e79ccb2` passed all four checks. The parser remains isolated from Drive writes and deployment.


## 17. Additional page-template inventory

A Project-file search for saved HDRezka series and cartoon title-page captures did not surface representative HTML fixtures. Do not extend template-coverage claims or change selectors for those page types yet. The next safe step is to obtain one saved series page and one saved cartoon page, sanitize the relevant metadata blocks, and run the same parser/merge contracts. Do not use direct fetch or anti-bot workarounds to fill this gap.


## Additional series-template validation — By the Grace of the Gods TV1 (2026-12-12)

A real saved TV1 page has now been inspected and represented by the sanitized fixture tests/fixtures/by-the-grace-of-the-gods-tv1-relations.html. It verifies the UL translator template with three controls (StudioBand 105, AniLibria 19, Original/subtitles 238), active StudioBand, no Premium markers, and the franchise link shared with TV2.

Scope limits:
- The page visibly contains Season 1 and 12 episode controls, but the current rich-metadata parser does not extract season/episode navigation. This is evidence from the source page, not parser capability.
- The title page has no franchise-parts table; only franchiseUrl is supported by this fixture.
- The popularity trigger has no tooltip payload; translationPopularity stays omitted.
- This is one additional anime-series page template, not proof of all series or cartoon templates.


## Cartoon page fixture coverage update — 2026-12-12

The parser now supports both `time[itemprop="duration"]` and the observed cartoon-template `td[itemprop="duration"]` markup. CI run #42 (`48931895711`) passed all four checks. The sanitized Horton fixture provides one real-page-derived cartoon title-page regression case for shared title metadata and an explicit franchise URL. The fixture confirms that season/episode navigation is present in the page but remains outside the current rich-metadata parser contract. No progress values are inferred from the selected episode or episode-action controls. Translator options, popularity and franchise parts are omitted when absent. This single fixture does not establish universal cartoon-template support; obtain another representative cartoon page before generalizing selectors or designing progress extraction.


## Season and episode navigation (2026-12-12)

The metadata parser now extracts `seasonNavigation` as catalogue structure, separate from personal watch progress. Each season entry contains `seasonNumber`, `selected`, `episodeCount`, and `episodes`; each episode contains `episodeNumber`, `selected`, and `quality` (null when the saved page has no quality value). The field is included in source metadata and metadata-enrichment allowlists. It does not write `season`, `episode`, watched status, or user progress.

Verified against sanitized saved-page fixtures:
- Horton (Rezka ID 82657): season 1 has 7 episodes; season 2 has 6; selected season 2 / episode 6; only that selected episode carries `480p` in the capture.
- Kis-Meow (Rezka ID 88323): season 1 has 31 episodes; selected season 1 / episode 1; only that selected episode carries `480p` in the capture.

The `data-cdn_url` player value is deliberately not retained. `null` quality on non-selected entries means the saved HTML did not expose a quality value; it is not proof that an episode is unavailable. CI run #49 passed all four checks on commit `9c58dda234025a596972086992c45141de578993`.


## Selected episode row details (2026-12-12)

The parser also extracts the page's `tr.current-episode` row into `selectedEpisode`: `seasonNumber`, `episodeNumber`, localized `title`, `originalTitle`, `releaseDate`, and `available` when the corresponding cells are present. This is the episode currently selected on the page, not proof that the user watched it. The field is included in source metadata and metadata-enrichment allowlists; it does not overwrite the user's `season`, `episode`, status, watched dates, or other progress.

The row also contains a `.watch-episode-action` control whose title/action reflects account-specific watched state. That control, its action IDs, and any account watch-state are deliberately excluded from fixtures and parser output. The episode's internal `data-id` and player URL fields are not retained. The `.exists-episode` marker is interpreted only as catalogue availability, not as watched state.

Verified against the saved Horton page: selected season 2 episode 6, localized title «Рыбка не в своей стихии / Путешествие с икотой», original title "Fish Out of Water/Hiccup Trip", release date 5 May 2026, availability marker present. CI run #54 (`48932851245`) passed all four checks on code commit `84b6e2ba61475d9a3274a2080045498837ee4718`.


## Episode schedule catalogue rows (2026-12-12)

The parser now extracts rows from each `table.b-post__schedule_table` into `episodeSchedule`. Each item may contain the original `positionLabel`, parsed `seasonNumber` and `episodeNumber` for standard labels, or `releaseYear` and `episodeNumber` for year-prefixed labels such as `2026 сезон 1 серия`; it may also contain localized `title`, `originalTitle`, raw `releaseDate`, catalogue `available` marker, and `selected` row flag. The source order across tables is retained.

This is catalogue/schedule metadata, not personal watch progress. The parser does not read or store `data-id`, `.watch-episode-action`, account watch-state, player URLs, or `data-cdn_url`. A missing `.exists-episode` marker is represented as `available: false`; it does not mean watched/unwatched. Raw date text is preserved rather than normalized because source cells vary between full dates and year-only values.

Evidence from saved pages:
- Horton: four schedule tables, containing 1 + 1 + 6 + 7 rows. The first two use year-prefixed position labels (2026 and 2025); the latter two contain season 2 and season 1 episodes. The schedule rows include available and not-yet-marked entries.
- Kis-Meow: one schedule table with 31 rows, season 1 episodes; source date text is year-only (2024).

Sanitized fixtures cover all four Horton table shapes and representative Kis-Meow rows. CI run #61 (`48933122618`) passed all four checks on parser/test commit `eddc4b12f8ec5d42e82e8de25d76fb286b798df8`. This is a parser contract test, not a claim that every row in the source pages is copied into the fixtures.


## Read-only rich metadata details UI (2026-12-12)

Google Edition `Index.html` now exposes a read-only **Details** action for each library row. The details modal renders source-owned metadata only when present: original title, kind, release date/year, country, genres, IMDb rating, duration, quality, age rating, release state, description, selected episode, season navigation, episode schedule, translators, franchise parts, and franchise link.

The details view is read-only. It does not call `saveEntries`, does not change the user's personal `status`, `season`, `episode`, `watchedAt`, notes, ratings, or selected dubbing, and does not infer personal watch progress from HDRezka catalogue availability. All displayed text is HTML-escaped; external links are passed through the existing HTTP(S)-only URL validator and use `rel="noopener"`.

The UI contract test checks the modal, row action, handler, and rendering paths for `seasonNavigation`, `selectedEpisode`, and `episodeSchedule`. CI run #63 (`48933292416`) passed all four checks on commit `e16ef37a670adf144fd5ef73a3da95cade618af9`. CI #62 also passed for the UI implementation commit `0ec95edabe3dd3b0624dd7aac012d12b2e740105`.


## 22. Canonical target and audit reconciliation — 2026-12-12

### Confirmed architecture decision

The user explicitly confirmed that **Google Edition is the primary/canonical site**. Vercel remains a **read-only reference version** for visual and behavioral comparison. All rich-metadata UI, Details, library-card, system-status and integration work in this plan targets Google Edition (`Index.html` + `Code.gs`). Google Drive `library.json` remains the canonical personal library; Google Sheets remain operation/sync logs. No Vercel source, data, settings or Production deployment may be changed.

### Active source boundary

- Work only on `feature/rich-hdrezka-metadata-draft`.
- Do not merge, rebase, cherry-pick or update `main` without separate explicit approval.
- A GitHub commit does not update the existing Apps Script project or deployment.
- No `setupGoogleEdition()`, Drive writes, library imports/restores, or live Apps Script deployment during audit/design stages.

### Reconciled current-code observations

- The current Google Edition already contains a read-only Details modal and fixture-backed rendering tests. Earlier statements in this plan that Details is absent are historical and superseded by the later implementation sections and current code.
- The current library renderer still emits a single HTML table with `<tr>` rows. The approved two-column responsive card grid is not implemented.
- The editor still renders the visible Source/site input (`f-sourceSite`). The agreed UI must hide/remove this control while preserving legacy stored `sourceSite` data and unknown fields.
- The editor does not yet expose the two separately approved personal statuses `Не вышел` and `Ожидается хорошая озвучка`. Existing legacy statuses and display aliases must remain backward compatible.
- The Details modal renders available metadata sections but still needs the approved complete layout and behavior: poster/core-facts header, verified IMDb-only rating/link, synopsis, translation popularity separated from quality, Premium distinction, current franchise-part highlight and safe local-part selection/add preview.
- System-event eligibility, precedence, acknowledgement, source snapshots and progress-health state remain design contracts; they are not yet a complete runtime feature.
- The existing `commitHtmlImport`/general merge path must not be reused for metadata-only enrichment. The dedicated preview helper is in-memory only; a separately gated metadata-only commit path is still absent.

### Audit conclusion / next implementation gate

The architecture decision is settled. Before changing UI code, finish the source-contract audit by recording exact current field ownership, editor/status legacy mapping, current render/filter/sort/delete event wiring, and the complete Details rendering gaps. Then implement the responsive card UI as an isolated feature-branch change with updated DOM/behavioral tests. No live library or Apps Script changes are part of that step.


## 23. Responsive library card UI — first implementation slice (2026-12-12)

Implemented on the isolated feature branch:
- Replaced the single wide HTML table with semantic `article.library-card` entries inside a CSS grid.
- Wide layout uses two columns; at widths up to 850px it collapses to one column, with smaller poster sizing on narrow mobile screens.
- The poster/title/content area is one explicit Details button; edit and manual-delete actions remain separate controls.
- Existing filtering, sorting, record order, personal status labels, source labels, progress text and available-update text continue to be generated from the same existing fields.
- No library records, backend merge behavior, status values, Drive resources, Apps Script deployment or Vercel resources were changed.

Verification: workflow #75, run ID `48934725175`, on UI/test commit `00ae276830cc45a0c5851832b15b19de5d575e71` completed SUCCESS. All four checks passed: fixture safety, metadata parser/merge contracts, merge contract and UI contract. The following documentation-only commits do not change the tested UI/code payload.

Remaining UI work: verify actual rendered desktop/mobile appearance in HtmlService after a separately authorized test process; complete the agreed Details layout and franchise interactions; implement the two personal statuses and system-status presentation only after the status/state model is specified and tested.


## 24. Franchise local-identity preview — safe duplicate detection (2026-12-12)

Implemented in Google Edition on `feature/rich-hdrezka-metadata-draft`:

- Franchise-part preview now classifies local matches as `existing`, `ambiguous`, `not_found`, or `unverifiable`.
- A valid numeric HDRezka ID is the primary identity. When an ID is supplied, URL matching is not used as a fallback if that ID has no local match.
- Exact normalized HTTP(S) URL matching is used only when the franchise item has no stable numeric ID.
- URL comparison ignores query strings and fragments, normalizes host casing, and removes a trailing slash.
- The currently opened library entry is excluded from duplicate matching.
- Multiple matches are reported as ambiguous; the UI does not auto-select one.
- This remains a read-only preview. It does not create records, link franchise entries, call `saveEntries`, or write to Google Drive. A separately specified and explicitly authorized relationship/commit workflow is still required.

Behavioral tests cover stable-ID precedence, no ID-to-URL fallback, URL-only matching when ID is absent, unsafe/unverifiable URLs, ambiguous duplicates, and exclusion of the current entry.

Verification: CI run #126, run ID `49010891838`, completed SUCCESS. All four checks passed: fixture safety, metadata parser/merge contracts, merge contract and UI contract.

The failed intermediate runs #121–#125 exposed test harness/escaping issues while implementing this guard. They were corrected; the final tested code is commit `f5444cd0527be87a781014f7301bcc561c948897` with test harness commit `45291b7b3796df5f6b88574b186b89fa2c28b3fe`. No Apps Script deployment or live library write was performed.

## 25. Editor source-field removal and preservation

- The visible `sourceSite` input is removed from the add/edit dialog.
- The editor save payload no longer reads or overwrites `sourceSite`.
- Existing records retain any legacy `sourceSite` value because edit continues to merge only explicitly editable fields into the original record.
- Unknown fields and rich source metadata remain preserved by the same object-merge behavior.
- New manually created records no longer get a `sourceSite` value from this dialog.
- UI contract regression checks the removed control and exercises the actual `saveEntry` handler against a legacy record, asserting preservation of `sourceSite`, unknown fields, and source metadata.
- This is a branch-only UI change. It does not update the live Apps Script project or Google Drive library.



## 26. Episode-position and personal-progress ownership audit — 2026-12-12

Read-only inspection of the Vercel Production reference (`BeautyNadolice/hdrezka-tracker`, commit `94b32abff2ee15c1e0efbe05bc58a3569e741043`) confirmed that `season` and `episode` are parsed from the saved-list `.td.info` text. They are catalogue/list position, not a per-episode user watch record. The Vercel `watched` flag is only a title-level `.watched-row` / `.view.watched` marker. Its library merge explicitly refreshes source-owned `season`, `episode`, `availableUpdate` and `date`.

Google Edition follows the same saved-list parsing semantics. The current Details UI previously called those values `Мій прогрес`; it now labels them `Дані зі списку HDRezka` for source records and shows a separate `Мій прогрес` section only when the explicit `userProgress` object exists.

Backend ownership was made explicit: `userProgress` is now part of `USER_FIELDS`, but not `SOURCE_FIELDS` or `METADATA_ENRICHMENT_FIELDS`. A regression contract verifies that a source refresh can update the catalogue episode while preserving the user's independent episode, status and note. No migration of the existing 425 records was performed; the recorded read-only inventory found no usable episode progress in legacy `season` / `episode` / `totalEpisodes` values.

Remaining implementation tasks:
- Add an explicit editor control for `userProgress` (positive integer season/episode, with validation) and save it only through the ordinary user-edit path.
- Decide how the Tracker obtains a verified latest-available episode per season. Do not equate `selectedEpisode` with the latest episode; it is merely the page's selected player row.
- Keep `totalEpisodes` as legacy/uncategorized until its source semantics are verified. Do not use it to calculate remaining episodes by assumption.
- Derive a remaining-episode phrase only when user and source positions can be compared within a verified season and a complete available-episode count is known.
- Define progress-observation health and its repeated-failure threshold before implementing uncertainty warnings.
- Keep `availableUpdate` as an independent source signal; never overwrite `userProgress` or personal status.

## 27. Explicit personal progress editor — 2026-12-12

Implemented on the Google Edition feature branch:
- Added numeric season and watched-episode inputs separate from the legacy HDRezka source-position fields.
- Both values are required together; partial progress is rejected. Clearing both removes the personal progress object.
- Save writes `userProgress` with positive integer season/episode and an ISO `updatedAt` timestamp.
- New manual entries can start with explicit progress; existing entries can update or clear it.
- Library cards prefer personal progress when present; otherwise an HDRezka source position is shown with an `HDRezka:` prefix.
- Backend `validateEntries_()` validates the object shape, positive integer values and parseable timestamp.
- The removed `sourceSite` control is no longer accessed by either the editor open or save handler; legacy `sourceSite` remains preserved on the record.

Remaining: determine the latest available episode from verified source data, classify `totalEpisodes`, calculate remaining episodes only with complete same-season data, and define the repeated-failure threshold for progress-health warnings. No source-derived value may advance `userProgress`.

## 28. Same-season episode selector comparison — 2026-12-12

Implemented a conservative card-level remaining-episode indicator. It reads only explicit `userProgress` plus the matching season's `seasonNavigation` episode list. The list must be a unique, positive, contiguous sequence from episode 1; the helper refuses cross-season comparisons, gaps, duplicates, invalid progress, and a conflict where the schedule explicitly confirms a higher episode than the selector.

The card shows `У списку HDRezka ще N серій` only when N is positive. It does not use `totalEpisodes`, `selectedEpisode`, player quality, release dates, or the schedule's unmarked rows as a count. It does not change personal status, system status, or user progress.

Parser availability was corrected at the same time: `available: true` is emitted only for an explicit `.exists-episode` marker. Empty/unmarked schedule cells (including future schedule rows) now omit the field rather than being incorrectly stored as `false`.

Fixture evidence: Horton selector 1–7 and 2 seasons 1–6; Kis-Meow selector 1–31; Returner's Magic S2 selector 1–10 while schedule rows 11/12 are future/unmarked and row 10 is explicitly available. This supports a selector-listed count but does not establish a general explicit negative-availability marker.
## 29. Episode selector evidence gate (2026-12-13)

Cross-template review of Horton, Kis-Meow and Returner's Magic TV2 confirms that b-simple_episode__item is navigation/catalogue structure, not a reliable playable/available signal. Selector entries may have null CDN attributes; the selected entry's quality label is also insufficient evidence. Only explicit .exists-episode on a schedule/selected row is positive evidence for that exact episode. Missing marker remains unknown.

Do not derive system “Нові серії” from seasonNavigation.episodeCount or the highest selector number. Before implementing the event, obtain representative complete source observations (including saved-list and schedule/player context), define completeness/health, and prove season transitions and same-season comparisons. Keep the existing selector summary explicitly labelled as a count of listed HDRezka entries.
## 30. Ordinary series page capture (2026-12-13)

Inspected the user-supplied saved HTML for live-action series “Бажа” (ID 93144). It has selector counts S1=12, S2=12, S3=10 and 34 schedule rows; all 34 schedule rows present have `.exists-episode`. Every selector identity has a matching marked schedule row in this capture. The active selector is S1E1 while the schedule `current-episode` row is S3E10; selected navigation state and schedule-current state are therefore distinct.

Parser clarification: the legacy `selectedEpisode` property comes from the schedule row carrying `current-episode`, not the active player selector item. Keep the existing property for compatibility, but document it as schedule-current metadata and never claim it proves playback. Selector entries remain catalogue navigation only; `.exists-episode` remains the positive availability signal. This is one ordinary-series capture, not proof of all templates or complete future schedules.

Next implementation gate: use explicit schedule rows to compare against `userProgress` only when the source snapshot is sufficiently complete and identity coverage is unambiguous. Treat same-season continuation and a newer-season transition as separate cases; do not infer “no new episodes” from missing rows or missing markers.

## 32. Second standard-series capture: Klinika (2026-12-13)

- Inspected the user-supplied saved page for “Клиника” (HDRezka ID 93131).
- The page contains selector counts S1=9 and S2=10 and 19 schedule rows with explicit `.exists-episode` markers. Each selector identity in this capture has a matching explicitly marked schedule row.
- Both the active selector item and the schedule `current-episode` row identify S2E10. The selected item has quality `480p` while its CDN URL is `null`; neither quality nor selector state is proof of playback.
- A sanitized capture-derived regression test reconstructs the season/episode structure and excludes account-specific watch controls and IDs.
- This is a second ordinary-series sample. It strengthens coverage of the standard two-season template but does not prove complete-snapshot guarantees or universal template coverage.

- Follow-up inspection of the saved HTML and its archived page script clarified that “загрузить еще серии” is a local visibility toggle, not remote pagination: its handler hides the control and reveals already-present hidden `<tr>` elements in the same table. The separate “Показать полный график” control reveals the already-present collapsed schedule block and its hidden rows.
- In this capture, all 19 episode rows are already present in the HTML before either control is clicked: five older S2 rows have inline `display: none`, and the S1 table is inside `.b-post__schedule_block_hidden`. The parser scans all schedule-table rows regardless of CSS visibility and naturally ignores the control row because it has no episode position/title.
- Therefore, the two controls do not establish that the schedule is paginated or incomplete. However, the fact that all 19 rows are present and match the 19 selector entries still does not prove that the page's schedule is globally complete; no explicit end-of-schedule/completeness marker has been established. Do not label this capture a verified complete observation.

## 33. Anime-series schedule capture: Doctor Stone TV-4 (2026-12-13)

- Re-opened the saved user-provided Doctor Stone TV-4 page (HDRezka ID 76759) from the personal Library. The raw page is not committed because it contains account-specific page state.
- The player selector contains one season tab (S4) and 37 episode entries (E1-E37). The schedule contains one table with 37 episode rows; all 37 rows carry an explicit `.exists-episode` marker.
- The active selector item is S4E24, with selector quality `480p` and CDN URL `null`. The schedule's `.current-episode` row is S4E37. These are distinct source markers and neither establishes personal progress or actual playback.
- A sanitized capture-derived regression test reconstructs the one-season/37-episode shape and verifies the selector/schedule distinction without account IDs, watch-action attributes, player payloads, cookies or session data.
- The saved capture contains the 37-row schedule block in its HTML and no pagination/reveal control for that schedule. This is stronger evidence of a complete schedule block in this particular saved page than the Klinika sample, but it is not a verified acquisition-layer completeness guarantee or proof for all anime templates.
- Every selector identity in this capture has a matching explicitly marked schedule row. Selector membership remains navigation only; positive availability still comes exclusively from `.exists-episode` in schedule rows.

## 34. Current HTML acquisition boundary (2026-12-13)

- Google Edition's existing library import accepts a user-saved HTML export of the HDRezka library. The browser reads the selected file locally, parses the saved-list rows, and requests a read-only import preview; it does not fetch title pages.
- The UI explicitly states that direct Apps Script requests are not used because HDRezka returns a protection page. The current backend contains no `UrlFetchApp` page-acquisition path.
- The read-only `previewFranchiseCandidateHtml` flow likewise accepts a user-selected saved title-page HTML file and parses it after identity validation. It is not a general metadata refresh or background page-fetch service.
- Consequently, current code has no automatic per-title observation cadence, HTTP response classification, retry history, or acquisition-level completeness signal. A complete-looking saved HTML document is evidence about that file only, not a guarantee about how it was acquired.
- Do not implement scheduled system-update detection or automatic clearing of prior update signals on top of the current manual import flow. First design and validate a permitted acquisition workflow with explicit outcomes (`complete`, `partial`, `failed`) and provenance; keep Drive/library writes and production deployment separately gated.
- This is a documentation-only architecture finding. No parser, UI, Drive, Sheets, Apps Script deployment, or Vercel behavior changed.

## 35. Offline comparison primitive completed (2026-12-13)

- Implemented `derivePublicProgressUpdate_(record, observation)` as an isolated pure comparison helper, plus regression tests. It has no caller, network access, storage writes, scheduled execution or UI effect.
- The helper consumes an already-normalized observation envelope and exact positive schedule rows only; it never infers availability from selector navigation or personal legacy fields.
- CI #176 passed all four checks: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49062544449.
- Next implementation work remains gated: no live adapter, extension permission change, observation store, scheduled checks, Drive/library writes or deployment until applicable collection permission and source acquisition behavior are established.

## Stage 1 — metadata preview entry point and UI separation (2026-12-17)

**Status: implemented on the isolated feature branch; automated verification pending. No deployment or production data was changed.**

- Added `previewMetadataHtmlEnrichment(html)` as a read-only Apps Script entry point for one saved title-page HTML capture (maximum 1.5 MB).
- The endpoint uses the existing parser and `previewMetadataEnrichment_()` against the current library. It returns a compact preview only; it does not return a replacement library array and does not call any writer, backup, Drive mutation, Sheets mutation, or operation logger.
- The parsed patch is matched by exact canonical URL because the endpoint deliberately removes `rezkaId` and `id`. This avoids confusing the personal-list row ID with the numeric ID of the title page. The legacy `rezkaId` in the library remains untouched.
- Added a separate “Метаданные · проверка” UI action and modal. It accepts one saved title-page HTML file and shows the match result and changed-field list. It has no commit/save button.
- The existing `/continue/` list import and its `previewHtmlImport()` / `commitHtmlImport()` path remain separate and unchanged.
- Added an isolated Node contract test using the sanitized Doctor Stone fixture and a mocked read-only library source; added it to the branch workflow.

**Stage 1 boundary:** this proves the application-side capture → parser → exact-URL match → preview path. It does not yet acquire pages automatically through Brave, support 425-file batch processing, or write metadata. Those belong to later stages.

### Stage 1 verification update (2026-12-17)

- GitHub Actions run #194 (`49991392724`) on commit `5a8770ef95fc4e1b216057c3c5605601dccbba9d` completed successfully.
- All five workflow steps passed: fixture safety, metadata parser/merge contracts, read-only metadata HTML preview entry point, merge contract, and UI contract.
- Earlier attempts #191–#193 exposed missing UI markup (first the modal, then the toolbar action). Both were corrected in the feature branch; the successful #194 run confirms the UI contract now passes.
- Stage 1 is complete for the code-only preview path. No physical Brave/Apps Script deployment test has been performed; this is intentionally deferred until the isolated test environment is prepared.
- Original `main`, deployed Apps Script, Google Drive library, and extension package remain untouched.

## Stage 2 — Brave capture audit (2026-12-17)

**Status: audit completed; implementation BLOCKED. No extension files or production systems were changed.**

- Re-opened and inspected the exact user-provided Brave extension ZIP v1.5.7. Confirmed Manifest V3, popup-only injection, no background worker/content script, `/continue/`-only scan, existing list-only payload, and no title-page metadata queue/capture.
- Confirmed the legacy `rezkaId` is the personal-list row ID and must not be repurposed as the title-page ID.
- Identified that the current manifest does not declare separate title-page host access beyond `hdrezka-home.tv`; actual mirror/domain behavior must be confirmed before changing permissions.
- Identified an API contract mismatch to resolve: Stage 1's saved-HTML preview accepts raw HTML for local parser validation, whereas the intended Brave transport must send only normalized allowlisted metadata patches. A separate metadata-preview API action is required.
- Searched the linked GitHub workspace. Available repositories are `GoogleHdRezka`, `hdrezka-tracker` (Vercel), and `Uslugikosmetyczni`; no dedicated extension source repository was found. To preserve project separation, extension files were not copied into either Google Edition or Vercel repository.
- Created `BRAVE_METADATA_CAPTURE_SPEC.md` with the verified architecture, safe acquisition workflow, API changes, narrow permissions, acceptance criteria and blockers.

**What is needed to continue Stage 2 implementation:** identify the GitHub repository that owns the Brave extension source, or explicitly authorize creating a separate extension repository from the v1.5.7 ZIP. Until then, no extension code or permissions should be changed.


## 2026-12-18 identity clarification for Stage 5D metadata enrichment

The original workflow text above predates the 2026-12-17 metadata-only identity decision. For the Stage 5D → Google Edition metadata enrichment path, its earlier wording "stable HDRezka ID first" must be read as the transient page `titleId` extracted from the approved canonical page URL, not the legacy library `rezkaId`.

The operative rules are:
- incoming numeric `titleId` must match the numeric ID in the incoming approved canonical URL;
- existing records are located by the numeric ID in their approved canonical page URL;
- exact canonical URL fallback is permitted only when incoming `titleId` is absent;
- no fuzzy/title matching, no append, and no mutation of local `id`, legacy `rezkaId`, personal fields, order, or unknown fields.

This clarification applies only to metadata-only enrichment. The legacy saved-library import path and its `mergeEntries_` identity behavior (`rezkaId || id`) remain unchanged. See `RICH_METADATA_DATA_CONTRACT.md`, section 20, for the current executable contract.
