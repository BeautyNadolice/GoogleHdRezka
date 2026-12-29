# HDRezka Tracker — Rich metadata data contract

**Status:** reserved design contract; not yet populated from live HDRezka pages.  
**Scope:** Google Edition only. Vercel Production is not changed.

## Rules

1. Metadata is source-owned. Personal viewing state remains user-owned.
2. Missing or unverified source data is omitted, not replaced with guessed values or strings such as `TEST`.
3. Never use placeholder values in the real `library.json`. Test fixtures belong in isolated test files.
4. Existing fields remain compatible: `date`, `dubbing`, `sourceSite`, `season`, `episode`, `totalEpisodes`.
5. Do not treat the HDRezka release state as the user's personal watch status.
6. Do not infer Premium from a translator's display name. Use an explicit source marker.
9. Ratings policy: collect and display IMDb only. Never fetch, parse, store, map, or display Kinopoisk ratings. If a source block contains only a Kinopoisk rating, ignore that rating entirely.
7. Do not infer translator quality from popularity. Popularity is a separate optional signal.
8. Keep cookies, sync tokens, account credentials and other secrets out of metadata and logs.

## Top-level fields

| Field | Type | Meaning |
|---|---|---|
| `title` | string | Display title |
| `original` | string | Original-language title |
| `kind` | string | Anime, film, series, cartoon, etc. |
| `poster` | string | Poster URL |
| `url` | string | Canonical title-page URL |
| `imdbRating` | string or number | IMDb rating only; the only rating provider collected |
| `imdbUrl` | string | IMDb page URL, only if supplied by source |
| `releaseDate` | string | Release / expected release date as displayed by source |
| `releaseYear` | string or number | Release year |
| `country` | string or string[] | Country / countries |
| `genres` | string[] | Genres |
| `quality` | string | Available source quality label |
| `ageRating` | string | Age label such as 16+ / 18+ |
| `duration` | string | Runtime / duration |
| `description` | string | Synopsis / description |
| `releaseState` | string | Source release state, independent of personal watch status |
| `trailerUrl` | string | Trailer URL, e.g. YouTube, if present |
| `season` | string | Existing current-season compatibility field |
| `episode` | string | Existing current-episode compatibility field |
| `totalEpisodes` | string or number | Known total episodes, if source provides it |
| `dubbing` | string | Legacy single-translation compatibility field |
| `translators` | object[] | Available translation options |
| `translationPopularity` | object[] | Optional source-provided popularity ranking |
| `franchiseUrl` | string | HDRezka franchise page URL |
| `franchiseParts` | object[] | Related titles in source order |
| `sourceMetadataUpdatedAt` | ISO date string | When source metadata was last refreshed |
| `sourceMetadataVersion` | string | Parser/data-contract version |

The existing `date` field remains for legacy list/import compatibility. The parser must not silently overwrite it with a different semantic date until the actual HTML fixtures establish whether it means list-added date, premiere date or another date.

## Translator object

A `translators` item may contain:

- `name`: visible translator / studio label;
- `language`: language or flag-derived label, only when source evidence exists;
- `translatorId`: source translator ID;
- `premium`: boolean derived from the explicit Premium marker in source HTML;
- `active`: boolean derived from the selected/active source item;
- `popularityRank`: numeric rank, only if exposed by the source;
- `popularityCount`: count, only if exposed by the source;
- `popularityThreshold`: threshold, only if exposed by the source.

Premium availability and popularity must remain separate properties. Absence of popularity data means unknown, not zero or unpopular.

## Translation popularity object

The saved Doctor Stone page exposes viewer-preference percentages in a separate tooltip. A `translationPopularity` item may contain:

- `name`: translator label;
- `percentage`: numeric percentage shown by the source;
- `rank`: order in the source popularity list, if the parser preserves list order;
- `sourceLabel`: source explanation/heading where useful.

The observed tooltip provides percentages, not absolute view counts, and does not disclose a minimum-view threshold. Do not create `count` or `threshold` values unless a future fixture explicitly exposes them. Popularity is viewer preference, not objective translation quality, and is separate from Premium and active selection.

## Franchise part object

A `franchiseParts` item may contain:

- `title`: linked title;
- `year`: year displayed on franchise page;
- `imdbRating`: IMDb rating only, if independently available from a verified IMDb-specific source field for that franchise part;
- `url`: linked title URL;
- `sourceOrder`: position in the franchise list;
- `current`: whether HDRezka marks this part as current/selected.

Keep the franchise source order. The selected/current item is a visual state, not a replacement for the user's watch status. The observed franchise row rating is Kinopoisk and must be ignored; do not parse or persist it. Populate `imdbRating` only from a verified IMDb-specific value.

## Release state and personal statuses

There are two distinct situations, and the Tracker must represent them separately:

1. **The film has not been released yet** — personal library status: `Не вышел`. Store the expected premiere date in `releaseDate` when the source provides it.
2. **The film has already been released, but the user is waiting for a good-quality voice-over** — personal library status: `Ожидается хорошая озвучка`. This status does not mean the premiere is in the future; do not show an expected premiere date merely because the user is waiting for a better dub.

Keep the source-owned `releaseState` separate from the user's personal `status`. For example:
- HDRezka page explicitly says «Ожидаем фильм в хорошем качестве...» and gives a future date: source state indicates unreleased / awaiting release; the import preview may suggest personal status `Не вышел`.
- The title is already released, but the user wants to wait for a better translation: personal status `Ожидается хорошая озвучка`; this must not be inferred automatically from the source release date or page's translator list.

On first import, show the suggested personal status in the preview and apply it only after user confirmation. During metadata refresh, never silently change an existing personal status. Do not infer the unreleased state merely from a missing player; require explicit page wording or other verified source evidence.

## Merge and persistence safeguards

- Add these source-owned keys to `SOURCE_FIELDS` (already done on the working branch).
- Preserve `status`, notes, ratings, watched dates, last-viewed dates, favorites, personal progress and every unknown property.
- Do not emit a metadata key when the parser cannot determine it. In particular, do not emit an empty array as a placeholder: the current merge path treats an empty array as a non-empty value and could replace previously captured data.
- Any future write to the main library must use preview, backup, optimistic concurrency, lock, write and read-back verification.
- Tests must run against saved HTML fixtures and isolated test data, never the production Drive library.

## Remaining source-evidence gaps

The supplied fixtures now confirm unreleased page state/date, franchise markup, translator list, Premium marker, active translator and anime popularity percentages. Still to verify before production parser release:
- the exact IMDb rating element and whether it is present consistently;
- direct trailer URL extraction (the observed `.show-trailer[data-id]` is only an action trigger);
- page-template differences for series and cartoons;
- whether any other fixture exposes popularity counts or a minimum-view threshold. Until then, do not store counts or thresholds.


## System status, watch progress and sync contract (confirmed 2026-12-12)

### Ownership and display

- Personal status remains user-owned. The user selects it; source refresh never changes it silently.
- System status is derived by Tracker and is not a selectable personal status. It is rendered in the same compact status position on the library row/card, replacing the visible personal-status badge while active, but it is stored separately and never overwrites the personal status.
- Keep the numeric watch progress and source availability separate from either status. The Vercel row screenshot supplied on 2026-12-12 is the visual reference: type badge, short system badge «Нові серії», progress (season + current episode), and a compact remaining-episodes phrase.
- UI labels should be Ukrainian and concise. For newly available episodes the status text is «Нові серії»; do not enumerate episode numbers inside the badge.

### Suggested separate state fields

The implementation should model these concepts separately (exact property names may be finalized during coding):

- user-owned status;
- last known user watch progress (season, current episode, and any verified total/available count);
- source's latest available season/episode information;
- derived system status;
- progress-observation health (last successful observation, last check, consecutive unknown/failure count and diagnostic reason).

### Progress preservation rules

1. A source response that omits progress is unknown, not zero and not a request to clear stored progress.
2. Preserve the last successfully captured season, episode and known total when later syncs omit them or parsing fails.
3. Never advance personal progress simply because HDRezka has published additional episodes.
4. If new episodes exceed the user's last known progress, derive «Нові серії». Keep the user's episode unchanged; display the available/remaining count separately.
5. Repeated inability to verify current progress may produce a small red secondary text «Статус перегляду неясний». Keep showing the last known progress. A single transient failure should not immediately cause a persistent warning; failure threshold is to be settled before implementation.
6. A later successful source observation clears the uncertainty state and updates only fields actually verified.
7. Explicit user edits/actions remain authoritative.
8. If the user marks a title watched, ordinary newly added episodes do not automatically replace «Переглянуто». A genuinely new season/franchise continuation may still be surfaced separately as a system state.

### Release and translator system states

- When an expected title is explicitly detected as released, derive a short state «Реліз вийшов — перевір озвучку». This is a prompt for the user to inspect the card, not a judgment about translation availability or quality.
- For a released title with personal status «Очікується хороша озвучка», compare translator options across successful source snapshots. A newly appearing non-Premium option may derive «Вийшла нова озвучка» / «Перевір озвучку».
- Premium additions alone never trigger this state and never satisfy the user's waiting criterion. Premium is paid and is excluded from the acceptable-voice-over check.
- The user decides whether the new ordinary translation is suitable. The Tracker does not grade quality and does not change personal status automatically.
- Unchanged events must not reappear as fresh events on every sync.

### Synchronization modes

The system has four distinct jobs: (1) initial full metadata population; (2) routine progress/new-entry sync; (3) franchise/continuation scan; (4) release and non-Premium translation scan.

Data acquisition should be adapter-based: browser-assisted Brave capture and a possible future Google Apps Script direct-fetch adapter feed the same validation, parsing, normalization, matching, diff, preview, merge and audit pipeline. Direct authenticated Google retrieval is not yet proven. One-time cookie transfer does not guarantee durable access. Credentials/cookies must never be written to library metadata, GitHub or logs; do not implement cookie extraction or anti-bot circumvention. Browser-assisted capture remains the fallback.


## Initial enrichment of an existing library (confirmed 2026-12-12)

The personal library already contains 425 imported records (Anime 229, Multfilm 28, Serial 49, Film 119). The initial rich-metadata phase is **not a new library import**. It enriches these existing records in place and must not reset or replace the library.

### Identity and matching

**2026-12-17 clarification for Stage 5D rich-metadata enrichment — supersedes the earlier `rezkaId`-first rule for this metadata-only workflow.**

- Use the incoming numeric HDRezka `titleId` as the primary, transient identity key. Validate that it matches the numeric ID in the incoming canonical page URL.
- Match an existing library record by extracting the HDRezka title ID from that record's approved canonical page URL. Do not treat the legacy `rezkaId` field as the page `titleId`.
- Never copy `titleId` into `rezkaId` or the local `id`; both existing identifiers remain unchanged. `titleId` is an identity-only preview input unless a separate future decision explicitly adds a persisted field.
- Use exact canonical URL matching only as a fallback when the incoming `titleId` is absent. If an incoming `titleId` is present but does not match, report `unmatched`; do not fall back to URL or title text.
- Title-only/fuzzy matching is never an automatic merge key. Mark duplicate IDs, duplicate URL targets or uncertain candidates as ambiguous for review.
- This rule applies to the Stage 5D metadata preview/enrichment path only. Do not alter the existing legacy saved-library import/merge contract or repurpose its `rezkaId`.
- Preserve local record ID, legacy `rezkaId`, array order, personal status, watch progress, notes, ratings, dates, favorites and unknown fields.

### Batch enrichment

- Inventory every existing record and assign an operational enrichment outcome: `pending`, `matched_full`, `matched_partial`, `unmatched`, `ambiguous_match`, `source_unavailable`, or `parse_failed`.
- Collect the fullest available verified source metadata during the initial page capture. This includes title-page details, IMDb-only rating, release information, translation options/Premium flags, popularity percentages where present, and franchise relationships.
- Preview the entire batch and report counts, per-field coverage, unresolved matches, inaccessible pages, parse errors and sample changes before writing.
- Process in resumable batches. Each record must have a stable outcome and source snapshot/provenance; a failed batch must not mark remaining records complete.
- Missing/blank/empty source fields do not delete or clear existing data. Explicit deletion requires a separate deliberate user action and is outside ordinary metadata refresh.
- Before each batch write: lock, re-read, optimistic concurrency check, backup, merge approved source fields only, write, read-back and verify. Stop on conflict or mismatch.

### Baseline semantics

The first successful metadata capture is the baseline for future change detection. A translator, franchise part or release state discovered during this first capture is not automatically a “new” event. Subsequent successful snapshots are compared with this baseline to detect actual changes.

Initial metadata enrichment must not reset watch progress or personal status and must not repeat the original continue-list import. Routine progress sync is a separate job. Every existing record must have an explicit enrichment outcome before the initial scan is considered complete; unavailable metadata may remain blank rather than being guessed.


## Franchise relationships and adding newly discovered parts (confirmed design, 2026-12-12)

- HDRezka's explicit franchise link and ordered parts list are the source of truth for franchise membership. Similar title text alone is not enough to establish a relationship.
- The detail card may display related parts that are not yet in the user's library. Franchise membership and library membership are separate concepts.
- Keep the HDRezka source order and highlight the row marked `current`. The current flag is not watch progress and does not change personal status.
- Clicking a part selects/opens that title within the detail experience. If its metadata is not yet in the library, show the source title/year/link and allow the user to inspect it.
- A newly discovered part is not automatically added to the library. Show a short system state such as «Нова частина» and require an explicit user action to add the selected title. Do not add every part in the franchise automatically.
- Before adding, preview title, year, type and canonical URL, then use the normal metadata validation/import flow. Personal status is chosen by the user or explicitly confirmed in the preview; never silently assign one.
- Prevent duplicates by stable HDRezka `rezkaId` first and exact canonical URL second. If either matches an existing record, link the existing record to the franchise rather than creating a duplicate.
- One actual title page has one library record even if it appears in several franchise lists. Store franchise relationships separately from the title record.
- Ambiguous title-only matches must be reviewed, not merged or added automatically.
- Update franchise membership only from a successfully parsed complete snapshot. Missing data or a failed/partial parse must not erase previously known parts. Reordering/renaming an existing part updates its relationship metadata, not create another record.


## Title detail and library presentation contract (2026-12-12)

### Compact library item

- Preserve the hierarchy in the user's Vercel reference: poster, title, type, one compact status badge, season/current episode, remaining available episodes, and a distinct edit action.
- Two columns on wide screens; one column on narrow/mobile screens. Mobile must not require horizontal scrolling through a wide table.
- A derived system status may replace the visible personal-status badge while active, but never overwrites the stored personal status.
- Progress text always uses last-known verified values. If progress health is uncertain, show a small red secondary «Статус перегляду неясний» line without deleting or hiding progress.
- Poster/title opens details; edit opens editor only.

### Detail card sections and order

1. Header: poster, title, original title, type/year, source release state, personal/system status and compact progress.
2. Core facts: IMDb rating/link (IMDb only), release date/year, country, genres, quality, age rating and duration. Omit unavailable values and labels.
3. Synopsis: source description below header/facts. No heading «Про что фильм»; optional concise «Анотація».
4. Translation options: name, language if verified, explicit Premium marker and active/selected marker. Popularity percentages are a separate viewer-preference metric, never quality. Premium is paid and excluded from the user's acceptable-voice-over check.
5. Franchise parts: source order, title/year, current-part highlight, IMDb rating only if independently verified from IMDb. A part outside the library can be inspected and explicitly added; never auto-add.
6. Optional technical diagnostics may be hidden in an expandable section; keep parser IDs, raw URLs and sync diagnostics out of the normal reading flow.

No trailer-play button. Do not show empty labels, fake placeholders or guessed values. Failed refreshes preserve cached metadata and must be distinguishable from successful refreshes. The detail view should close back to the same library filter/sort/scroll position.

### Responsive and interaction rules

- Stack/adjust the poster and header facts on narrow screens; keep key status/progress visible.
- Long translation and franchise lists may be collapsible on mobile.
- Provide clear close/back, edit, and franchise selection actions. Do not make edit and detail-open targets overlap.
- Keyboard focus and visible focus states must remain usable in the detail panel.
- Personal statuses remain editable; system statuses are read-only and are not offered in the personal-status selector.
- Retain existing search, filters, sorting, editing and deletion safeguards.
- The visible Source/site editor field is removed, but legacy `sourceSite` data is preserved. Poster URL remains a technical field rather than a prominent detail-card field.


## Translator snapshot and review-event contract (confirmed design, 2026-12-12)

### Snapshot shape

A complete translator observation should be represented separately from the current display list. Suggested logical shape (field names may be finalized during implementation):

- snapshot: `capturedAt`, `sourceUrl`, `complete`;
- each option: `translatorId` when supplied, `name`, `language` only when explicitly verified, `ageLabel` only when explicit, `premium` only when explicit, `active` only when explicit.

Do not persist cookies, account credentials, or sync tokens in snapshots. Do not treat a partial parse as a complete snapshot.

### Stable identity

1. Use source `data-translator_id` as the primary identity.
2. If the source ID is absent, use a conservative normalized composite of visible name and only those language/age attributes explicitly supported by the source.
3. Do not use list position, active state, popularity, or Premium state as identity.
4. A stable ID with a changed display label remains the same translator option.
5. If fallback identity is ambiguous, mark the diff ambiguous; do not confidently classify it as a new option.

### Snapshot comparison

- Compare only two successful, complete observations.
- The first complete observation establishes baseline and produces no new-translation event.
- A newly observed identity triggers review only if `premium === false` is explicitly established.
- A known Premium option changing to explicitly non-Premium can trigger one review event because an ordinary option has become available.
- A new Premium option, unknown Premium state, or ordinary-to-Premium transition does not trigger an acceptable-voice-over event.
- Changes to active selection, list order, popularity percentages/rank, or cosmetic label for the same stable ID do not create an event.
- A missing, partial, inaccessible or failed translator observation does not delete prior options, reset the baseline, or create an event.

### Waiting-status acknowledgement

- Run this comparison only for a released title whose user-owned personal status is «Ожидается хорошая озвучка».
- When the user manually re-applies/confirms this status after reviewing the options, save the latest complete translator snapshot as the reviewed baseline. All options already present in that snapshot are considered seen and must not trigger on the next sync.
- When the user selects another personal status, pause this check without deleting snapshot history. If the user later selects the waiting status again, establish a fresh reviewed baseline at that time.
- A newly qualifying ordinary option creates a single review event associated with that option's identity and first-seen snapshot. Unchanged subsequent snapshots must not repeat it.
- Opening/reviewing the options or explicitly confirming the waiting status acknowledges the event. Event acknowledgement is separate from personal status.
- Never change personal status or the selected legacy `dubbing` field automatically. The user decides whether the new option is suitable and which translation to select.

### Data ownership

Translator options and snapshots are source observations. The waiting status, user acknowledgement, and selected dubbing are user-owned. A source refresh may update source observations only; it must not overwrite those user decisions.

## System-status precedence and pending-event contract (2026-12-12)

### Display model

- At most one primary system-status badge is displayed on a compact library item.
- Progress-observation uncertainty («Статус перегляду неясний») is an independent small red secondary warning. It does not compete with the primary badge and never hides last-known progress.
- Primary badge selection is presentation only. It must not delete, merge, or acknowledge any underlying event.
- Progress/current episode/remaining count remains visible regardless of the primary badge.

### Eligibility rules

- «Реліз вийшов — перевір озвучку»: explicit source release transition for a title whose personal status is «Не вийшов».
- «Вийшла нова озвучка»: released title, personal status «Ожидается хорошая озвучка», and a newly available option explicitly identified as non-Premium.
- «Нова частина»: new part discovered through a successful complete HDRezka franchise snapshot and not already represented/linked in the library.
- «Нові серії»: source-verified available episodes exceed last user-confirmed progress, except ordinary new episodes do not replace the watched status «Переглянуто».
- Initial baseline, unchanged snapshots, incomplete captures and unknown source values do not create events.

### Primary badge order

When more than one eligible event exists, show the first eligible item in this order:

1. release_became_available → «Реліз вийшов — перевір озвучку»
2. ordinary_translator_added → «Вийшла нова озвучка»
3. franchise_part_added → «Нова частина»
4. episodes_added → «Нові серії»

Release and translator events normally belong to different personal-status contexts; the fixed order is a defensive deterministic rule for legacy or inconsistent records. A franchise continuation takes precedence over routine episode availability. Episode counts/progress remain visible even when the episode event is not the primary badge.

### Pending events and acknowledgement

- Store eligible events independently, each with a stable event identity, source snapshot reference/time, state and acknowledgement time when applicable.
- Only one event is shown as the primary badge, but lower-priority events remain pending and are promoted after higher-priority events are acknowledged or become ineligible.
- Displaying a badge alone does not acknowledge it. Acknowledgement is specific to the event and requires the relevant detail content to have been reviewed or an explicit confirmation action.
- An acknowledged event does not return on unchanged subsequent snapshots. A genuinely distinct later addition creates a new event.
- If a personal status change makes an event ineligible, hide it but preserve its history. If the status later changes back, do not resurrect an already acknowledged unchanged event.
- Progress uncertainty is cleared by a later successful progress observation, not by opening or acknowledging a card.

### Compact UI

Show one primary badge, optionally one independent red uncertainty note, and the existing progress/availability text. Do not stack multiple colored status badges on narrow screens. Pending lower-priority events remain available in the detail view with concise labels and review actions.

## Watch-progress and episode-availability contract (design, 2026-12-12)

### Separate user progress from source availability

These must be stored as separate concepts:

- **User progress:** the last episode/season the user confirmed or manually entered.
- **Source availability:** the latest episode/season/count that HDRezka explicitly exposes.
- **Observation health:** last attempt, last successful observation, consecutive unknown/failure count and diagnostic reason.

Existing `season`, `episode`, and `totalEpisodes` remain backward-compatible until the current code and real library schema are inspected and a migration map is approved. Do not silently change the meaning of legacy fields. A source refresh updates source availability only; it never advances or overwrites user progress.

### Valid and invalid observations

- A valid observation must identify the title and the relevant season/episode/count, and retain capture time and source URL.
- Distinguish known value, explicit source-confirmed absence/zero, omitted/unknown, inaccessible source and parse failure.
- Missing or empty values are unknown, not zero and not deletion instructions.
- Only successful sufficiently complete snapshots participate in change/deletion comparisons.
- Failed or partial observations preserve the last successful cached values. Partial data may update only independently verified fields.
- A source-side count reduction does not reduce user progress or automatically delete the prior availability snapshot.

### New episode detection

- Compare available episode positions against the user's last confirmed progress within the same season/episode sequence.
- «Нові серії» is eligible only when one or more verified available episodes are beyond user progress and season/numbering identity is unambiguous.
- Never advance user progress because new episodes appeared.
- Show remaining count only when user progress and source availability make the calculation reliable. If progress is unknown, do not invent a remaining count.
- A new season is a season transition, not a simple numeric comparison against the previous season's episode number.
- Ordinary episode additions do not replace personal status «Переглянуто». A distinct new season/franchise continuation may be surfaced separately under its own event rules.

### Specials and nonstandard episode numbering

- Season is part of an episode's identity.
- Do not fold specials, OVA, ONA, films, recaps or franchise parts into a regular season based only on title similarity.
- Prefer stable source episode ID or canonical episode URL when present. Otherwise use a conservative key containing title-page identity, season identity, episode number and explicit special/type label.
- Preserve source labels and numbering. If numbering is missing, duplicated, reordered or ambiguous, keep the raw label and do not claim a confident new-episode event.
- A special/OVA listed as an explicit franchise part belongs to franchise handling; it is not automatically a regular-season episode.

### User edits and failure handling

- Explicit user progress edits are authoritative, including corrections downward or season changes.
- Recalculate pending new-episode state against the latest known availability after a user edit; do not discard the source snapshot.
- Track last attempt separately from last successful observation.
- One failed/unknown check does not create a persistent uncertainty warning. Repeated failures may show «Статус перегляду неясний» as a separate red secondary note; the threshold must be configured and tested before implementation.
- A successful complete observation clears uncertainty for the fields it actually verifies. Partial capture cannot clear uncertainty for unobserved fields.
- A site challenge, login page, empty page, missing player or parser mismatch is not evidence of zero episodes or a completed title.

### Fixture/evidence boundary

Current inspected fixtures do not yet prove stable episode-progress selectors across series, anime and cartoon templates. The progress parser must not be implemented from guesses. First inspect saved `/continue/` list and episode/player HTML fixtures, document the selectors by template, and add tests for normal episodes, season changes and specials.


## Existing Code.gs merge-path findings and enrichment write boundary (2026-12-12)

A read-only inspection of the current working-branch `Code.gs` found these relevant behaviors:

- `mergeEntries_` matches records by `rezkaId || id` only. It does not match by canonical URL.
- An incoming record without a matching key is appended. This is correct for list import but unsafe for metadata-only enrichment of an existing library.
- The current `SOURCE_FIELDS` allowlist includes `season`, `episode` and `totalEpisodes`, and `mergeEntries_` copies any non-empty incoming value for those fields.
- The current `USER_FIELDS` list does not include those three progress fields. Therefore the existing code does not yet encode the newly agreed distinction between user progress and source availability.
- `commitHtmlImport` performs lock, re-read, backup, write and read-back verification, but it invokes the general import merge and can append new records. Its safety properties do not make it an appropriate metadata-only operation.
- `parseLibraryText_` preserves top-level and per-record unknown data; `mergeEntries_` retains old record fields and local IDs when a match is found.

### Mandatory metadata-only write contract

Do not use `previewHtmlImport`, `commitHtmlImport` or `mergeEntries_` unchanged for initial rich-metadata enrichment.

A dedicated operation must:

1. Accept metadata patches only for existing records; it must never add a record.
2. Match by stable `rezkaId` first, then exact safely normalized canonical URL if the ID is unavailable.
3. Return `unmatched` or `ambiguous_match` for zero/multiple matches. Fuzzy title matching is review-only.
4. Use a narrow metadata allowlist that excludes user status, progress fields (`season`, `episode`, `totalEpisodes`), selected `dubbing`, notes, ratings, watched dates, favorites, local ID, record order and unknown fields.
5. Omit unknown, blank and empty-array values; none of these means delete/clear.
6. Re-read under lock, verify optimistic concurrency, create a backup, merge only approved fields, write and read back for exact verification. Stop on conflicts or mismatches.
7. Keep per-record enrichment outcomes in a separate resumable audit manifest until a record-level schema change is explicitly approved.
8. Preview all matches and proposed field deltas before write. Any proposed append count must be zero.

### Progress migration gate

The current code treats `season`, `episode` and `totalEpisodes` as source-owned merge fields. This conflicts with the newly defined separation of user progress and source availability. Do not write those legacy fields from metadata enrichment or a new progress parser until representative existing records have been inspected and a backward-compatible migration map is approved.

This finding is a design/write boundary only. It does not authorize or perform any Drive write, deployment, or code modification.

## 19. Live legacy schema inventory results (2026-12-12)

The user ran `previewLibrarySchemaInventory()` in the existing main Apps Script project. The execution completed successfully at **2026-12-12T03:03:51.209Z**. The report is read-only and records the library timestamp **2026-12-12T00:06:10.655Z**.

### Confirmed library baseline

- Total records: **425**.
- Kinds: Anime 229, Film 119, Series 49, Cartoon 28.
- All 425 records have `source = "HDRezka"`.
- All 425 records have populated string fields `id`, `rezkaId`, `url`, `source`, `sourceSite`, `kind`, and `status`.
- All 425 records have personal status string `status = "Смотрю"`.

### Legacy progress fields

- `season`: present on 1 record, and that value is an empty string; absent on 424.
- `episode`: present on 1 record, and that value is an empty string; absent on 424.
- `totalEpisodes`: present on 1 record, and that value is an empty string; absent on 424.
- The one sample is record array index 0, kind Film, source HDRezka, status "Смотрю". It contains no numeric or otherwise usable progress value.
- Therefore the current library contains **no usable stored watch-progress value in these three legacy fields**. This does not mean users have watched zero episodes; it means progress is not represented in those fields in the current data.
- The report does not establish whether progress might exist in any other uninspected/unknown property, or in the external Vercel library. Do not make claims beyond the tracked field inventory.

### Other inspected fields

- `dubbing`: present once as an empty string; absent on 424 records.
- `note`: present once as an empty string; absent on 424 records.
- `notes`, `rating`, `userRating`, `watchedAt`, `lastViewedAt`, `userStatus`, and `favorite`: absent on all 425 records.
- No value is to be synthesized merely because these optional fields are absent.

### Migration decision

- Do not migrate or reinterpret the three empty legacy progress fields.
- Keep the legacy properties backward-compatible; metadata-only enrichment must never write them.
- Model user-confirmed progress and HDRezka source availability as distinct new concepts. An absent value means unknown/not captured, not zero.
- Before a later progress sync is implemented, inspect the saved continue-list and episode/player fixtures to establish the actual progress capture semantics and selectors. The current report does not prove a reliable progress parser exists.
- Initial rich-metadata enrichment remains an in-place enrichment of the existing 425 records, never a new import. No record may be appended, reordered, recreated, or have its personal status reset.

The report confirms that all 425 current `status` values are "Смотрю"; it does not authorize changing them. The live inventory was read-only and made no Drive/library writes.

## 20. Metadata-only enrichment preview helper (working-branch prototype)

A pure helper `previewMetadataEnrichment_(currentEntries, patches)` exists on the isolated working branch. It performs a read-only preview/merge calculation only; it has no Drive, backup, lock, property, deployment or write calls and is not exposed as a normalized JSON batch Web App endpoint.

### Current matching contract — supersedes the 2026-12-12 prototype

- The transient numeric HDRezka `titleId` is the primary identity for metadata-only enrichment. It is not a library field and must never be copied into `id` or `rezkaId`.
- For each existing HDRezka record, derive its title identity from the numeric ID in its approved canonical page URL. Do not use the legacy `rezkaId` field for this workflow.
- The incoming patch's supplied `titleId` must be numeric and must equal the numeric ID extracted from its approved canonical URL. If it is invalid, missing from the URL, or mismatched, return `unmatched` (reason `titleId_url_mismatch`); do not fall back to URL matching.
- Exact normalized canonical URL matching is permitted only when the incoming patch has no usable `titleId`.
- Duplicate title IDs or URL candidates produce `ambiguous_match`; a second patch targeting an already-targeted record produces `duplicate_patch_target`. No fuzzy matching is allowed.
- URL normalization is conservative: lowercase host, remove default HTTP/HTTPS port, remove fragment and one trailing slash; retain path and query; do not infer equivalence between mirror hosts.
- The helper never appends. Its report always returns `appendCount: 0`.

### Separate legacy import contract

The existing saved-library import path (`mergeEntries_`, including its legacy `rezkaId || id` identity behavior and URL conflict checks) is a separate workflow and is not changed by the metadata-only `titleId` contract. Do not transfer the new matcher into legacy import or reinterpret existing `id` / `rezkaId` values.

### Field boundary

The dedicated allowlist includes title-page metadata only. It excludes `id`, `rezkaId`, `titleId`, `url`, `status`, `season`, `episode`, `totalEpisodes`, `dubbing`, `date`, notes, ratings/user fields, favorites, ordering and unknown fields. Missing, null, blank-string and empty-array values are omitted rather than interpreted as deletion.

The helper returns a copied entries array, per-patch match outcomes, changed/omitted fields and aggregate counters. Existing personal fields, progress, IDs, order and unknown fields are retained because only allowlisted keys are copied onto a shallow clone of a matched record.

### Current limitations and Level C gate

- This is not a production write path. No metadata patch has been applied to Google Drive.
- `previewMetadataHtmlEnrichment(html)` accepts one saved HTML capture and is not the approved Stage 5D transfer path.
- Level C requires a normalized allowlisted JSON batch endpoint, explicit schema/adapter validation, batch preview and the matching contract above. Raw HTML must not be sent through that transport.
- The helper does not create backups, acquire a lock, re-read the live library, check a library hash/version, write, or perform read-back verification. A separate explicitly approved commit operation is still required.
- Unit tests and the Apps Script runtime must be verified independently. A passing Node suite does not establish a deployed Web App or live Drive workflow.


## 2026-12-12 parser implementation update — franchise and translation metadata

The feature branch parser now has an implementation draft for these source-confirmed selectors:

- Available translations: #translators-list, items .b-translator__item; stable identity from data-translator_id; active state from the item's active class; Premium only from explicit .b-prem_translator; language only from an explicit image title or alt.
- Translation popularity: span.b-rgstats__help[title]; parse tooltip rows .b-rgstats__list_item, name .title, percentage .count. Store percentages and source order only; do not call them counts or quality scores.
- Franchise: explicit a.b-post__franchise_link_title and .b-post__partcontent_item; capture title, year, source order, current flag and approved HDRezka part URL when present.
- The franchise .td.rating field is intentionally never read because the inspected fixture identifies it as Kinopoisk. IMDb remains the only rating provider.

The parser draft uses balanced same-tag extraction helpers and includes synthetic contract coverage for these structures. This is not yet a claim of full template coverage: actual saved franchise/tooltip markup still needs a sanitized fixture-level regression test, and series/cartoon templates remain unverified. Missing or partial blocks must not be interpreted as empty/deleted lists by the metadata merge path.


## 17. Corrected evidence status — 2026-12-12

The actual saved Amzia King film page has seven translator controls, including source ID `238` (`Оригинал (+субтитры)`). Premium and active flags are based only on explicit classes; language is retained only where an image title/alt label exists.

The actual saved Doctor Stone TV4 page has six translator controls and five franchise parts. The current franchise row has no link; prior rows have links. Franchise year labels include a localized suffix such as `2025 год`; parsing may extract the four-digit year token. `.td.rating` remains excluded as Kinopoisk.

**Popularity is currently unverified in saved source HTML.** The Doctor Stone capture contains a `.b-rgstats__help` trigger/configuration but no tooltip title or list rows; Amzia has no popularity block. Do not populate `translationPopularity` from these captures. A parser test with a synthetic encoded tooltip is only a contract test, not evidence that the saved page provides those percentages. Keep the field absent until a real tooltip payload is available.


## Additional source fixture evidence (2026-12-12)

A sanitized real-page-derived fixture for «Избранный богами / Милостью богов [ТВ-1]» confirms three translator entries in source order (StudioBand 105, AniLibria 19, Оригинал (+субтитры) 238), StudioBand active, no Premium markers, and the explicit franchise URL shared with TV2. The page has season/episode navigation in its HTML, but the current rich-metadata parser does not yet expose these controls; do not treat their presence in the source page as parsed metadata. No popularity tooltip payload or franchise-parts list is present, so those fields remain omitted. See RICH_METADATA_FIXTURE_FINDINGS.md for evidence and scope.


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

This is catalogue/schedule metadata, not personal watch progress. The parser does not read or store `data-id`, `.watch-episode-action`, account watch-state, player URLs, or `data-cdn_url`. **Historical note:** the first parser draft represented a missing `.exists-episode` marker as `available: false`; that behavior was superseded by the tri-state correction documented below. Current behavior emits `available: true` only for an explicit marker and otherwise omits `available` (unknown). Raw date text is preserved rather than normalized because source cells vary between full dates and year-only values.

Evidence from saved pages:
- Horton: four schedule tables, containing 1 + 1 + 6 + 7 rows. The first two use year-prefixed position labels (2026 and 2025); the latter two contain season 2 and season 1 episodes. The schedule rows include available and not-yet-marked entries.
- Kis-Meow: one schedule table with 31 rows, season 1 episodes; source date text is year-only (2024).

Sanitized fixtures cover all four Horton table shapes and representative Kis-Meow rows. CI run #61 (`48933122618`) passed all four checks on parser/test commit `eddc4b12f8ec5d42e82e8de25d76fb286b798df8`. This is a parser contract test, not a claim that every row in the source pages is copied into the fixtures.


## Read-only rich metadata details UI (2026-12-12)

Google Edition `Index.html` now exposes a read-only **Details** action for each library row. The details modal renders source-owned metadata only when present: original title, kind, release date/year, country, genres, IMDb rating, duration, quality, age rating, release state, description, selected episode, season navigation, episode schedule, translators, franchise parts, and franchise link.

The details view is read-only. It does not call `saveEntries`, does not change the user's personal `status`, `season`, `episode`, `watchedAt`, notes, ratings, or selected dubbing, and does not infer personal watch progress from HDRezka catalogue availability. All displayed text is HTML-escaped; external links are passed through the existing HTTP(S)-only URL validator and use `rel="noopener"`.

The UI contract test checks the modal, row action, handler, and rendering paths for `seasonNavigation`, `selectedEpisode`, and `episodeSchedule`. CI run #63 (`48933292416`) passed all four checks on commit `e16ef37a670adf144fd5ef73a3da95cade618af9`. CI #62 also passed for the UI implementation commit `0ec95edabe3dd3b0624dd7aac012d12b2e740105`.


## 2026-12-12 — audited ownership of episode position vs. personal watch progress

### Source evidence from the read-only Vercel reference

The Vercel reference repository `BeautyNadolice/hdrezka-tracker`, Production commit `94b32abff2ee15c1e0efbe05bc58a3569e741043`, was inspected without changing it:

- `app/api/cron/hdrezka-sync/route.ts` parses `season` and `episode` from `.td.info` in the user's saved HDRezka library list. It parses `availableUpdate` from the `a.new-episode` link text.
- The same route derives the title-level `watched` boolean from `.watched-row` or `.view.watched`. This is a title-level flag; it is not an episode-by-episode watch history.
- `lib/library-integrity.ts` explicitly treats `season`, `episode`, `availableUpdate` and `date` as parser-owned fields refreshed from HDRezka. It does not treat them as personal episode progress.
- `app/page.tsx` displays `season` + `episode` + optional `totalEpisodes` in the library table. The code does not establish that these values mean the last episode personally watched.

### Google Edition source evidence

- `Index.html` `parseSavedHtml()` likewise extracts `season` and `episode` from the saved-list `.td.info` text and `availableUpdate` from the `a.new-episode` text. It no longer assigns an incoming personal `status` from that parser.
- `Code.gs` `SOURCE_FIELDS` includes `season`, `episode` and `totalEpisodes`; `USER_FIELDS` did not previously include a distinct episode-progress object. The source merge can therefore refresh the legacy season/episode values.
- The current Details UI previously labelled these imported fields `Мій прогрес`, which conflated HDRezka catalogue/list position with the user's own watch position. The UI now labels them `Дані зі списку HDRezka` for HDRezka records and renders a separate `Мій прогрес` section only from `userProgress`.
- The read-only inventory recorded in the handoff found 425 existing records, all with status `Смотрю`; the tracked `season`/`episode`/`totalEpisodes` fields were blank on the only record where present and absent on the other 424. There is no usable personal episode progress in those legacy fields to migrate.

### Canonical ownership contract going forward

| Field | Ownership | Meaning |
|---|---|---|
| `season` / `episode` | HDRezka source (legacy top-level fields) | Season and episode text parsed from the saved-library list; catalogue/list position, not personal watch progress. |
| `availableUpdate` | HDRezka source | The source's new-episode/update link text. |
| `seasonNavigation` | HDRezka source | Catalogue season/episode navigation structure. |
| `selectedEpisode` | HDRezka source | Episode selected on the captured title page; not proof it was watched. |
| `episodeSchedule` | HDRezka source | Source schedule/list of episode releases and availability. |
| `userProgress` | User | Explicit personal watch position, represented as `{ season: number, episode: number, updatedAt: ISO-8601 string }`. |
| `totalEpisodes` | Legacy top-level field (included in the source merge allowlist for compatibility; semantic origin not verified) | Preserve as-is. The current saved-list parser does not populate it; do not treat it as a verified available count or user progress until its origin is confirmed. |

Rules:

1. Only an explicit user action may create or advance `userProgress`. Source refresh, metadata enrichment, selected page episode, schedule rows and list position must never advance it.
2. `userProgress` is explicitly included in `USER_FIELDS`, excluded from `SOURCE_FIELDS` and excluded from `METADATA_ENRICHMENT_FIELDS`. Existing progress survives imports and metadata refresh even if an incoming source object contains a conflicting `userProgress` property.
3. Do not migrate legacy `season` / `episode` into `userProgress`; they are source-owned catalogue/list values and the current 425-record inventory has no meaningful progress values there.
4. Until a verified latest-available episode is available for a title, do not calculate remaining episodes or infer a new-episodes event from a guessed number. Keep the existing source update signal separate.
5. The current UI displays source list position and explicit `userProgress` in separate Details sections. Editing controls for `userProgress`, progress-health tracking, failure thresholds and remaining-episode calculation remain future work.
6. The current legacy `totalEpisodes` value is preserved but not treated as a verified source count or user progress.

Verification performed in the feature branch:

- Targeted V8 merge test: source `season` / `episode` update from 5 to 8 while existing `userProgress` remains at episode 3; existing personal status and note remain unchanged.
- Static contract checks: `userProgress` is present in `USER_FIELDS` and absent from both source-owned and metadata-enrichment allowlists.
- UI contract added: an HDRezka record labels the list position as `Дані зі списку HDRezka` and shows `userProgress` separately as `Мій прогрес`.
- No library migration, Drive write, Apps Script deployment or Vercel modification was performed.

## 2026-12-12 — explicit personal progress editing

The Google Edition editor now exposes a separate personal-progress pair:
- `f-user-season` and `f-user-episode` are positive-integer inputs for the user's watched position.
- Both values must be supplied together. A partial pair is rejected without saving; clearing both explicitly removes `userProgress`.
- Saving creates `userProgress: { season, episode, updatedAt }`, where `updatedAt` is an ISO timestamp generated by the browser at the time of the user's save.
- The library card prefers explicit `userProgress` when present. If it is absent, HDRezka records may still show their source list position with an `HDRezka:` prefix; manual records show their legacy position without implying a verified watch history.
- The editor labels the older top-level fields as source/catalogue data, not as the personal watch position.
- Backend `validateEntries_()` rejects malformed `userProgress` objects, non-positive/non-integer season or episode values, and missing/unparseable timestamps.
- New manual entries can be created with `userProgress`; existing entries can update or explicitly clear it. Ordinary source import/metadata enrichment cannot set or overwrite it.

This remains user-entered progress only. The Tracker does not yet infer progress from player state, title-level watched flags, selected page episodes or HDRezka list position. Remaining-episode calculations and progress-health warnings remain disabled until source availability semantics and thresholds are verified.

## 2026-12-12 — episode selector comparison and tri-state availability

### Source evidence and conservative interpretation
- `seasonNavigation` is parsed from `ul#simple-seasons-tabs li.b-simple_season__item` and the matching `ul#simple-episodes-list-N li.b-simple_episode__item` entries. These are the episodes actually exposed in the title page's season/episode selector. They are selector-listed episodes, not player state and not watch history.
- A selector season is eligible for a same-season remaining-count comparison only when its episode numbers are unique, positive integers, and form a complete contiguous sequence from 1 through N. Gaps, duplicates, malformed values or a missing season produce no estimate.
- The card may display `У списку HDRezka ще N серій` only when an explicit `userProgress` exists for that exact season and the complete selector list contains episodes beyond the user's episode. The count is calculated from selector entries, not `totalEpisodes`.
- The selector count does not advance `userProgress`, change personal status, or by itself set the system badge. It is labelled as a count in the HDRezka selector, not as proof that the player was watched.
- If an explicit schedule row is marked available beyond the selector's latest listed episode, the selector snapshot is inconsistent and the remaining count is omitted.

### Tri-state schedule availability
- `available: true` is emitted only when the source explicitly contains `.exists-episode` in the availability cell.
- If the cell is empty, contains a release countdown, or lacks the explicit marker, `available` is omitted (unknown/scheduled). It is not converted to `false`.
- Do not interpret absence of `.exists-episode` as confirmed unavailable. A future scheduled row and a missing/unknown value are different from a source-confirmed negative.
- No fixture currently establishes an explicit negative/unavailable marker. Until such a selector is captured and documented, the parser emits no `available: false` for schedule rows.

### Fixture cross-checks
- Horton: selector lists season 1 episodes 1–7 and season 2 episodes 1–6; schedule explicitly confirms season 1 episode 7 and season 2 episodes 5–6. Separate year-prefixed specials remain outside regular-season comparisons.
- Kis-Meow: selector lists season 1 episodes 1–31; schedule explicitly confirms episodes 30–31.
- Returner's Magic TV2: selector lists season 2 episodes 1–10; schedule confirms episode 10. Episodes 11 and 12 appear as future scheduled rows without `.exists-episode`; they remain unknown/scheduled, not `available:false`.

### Current UI behavior
- The compact library card keeps the user's personal progress as the primary progress line.
- When the same season has a complete contiguous selector list, a second line may show the number of selector-listed episodes after that progress.
- This estimate is omitted for cross-season comparisons, missing progress, incomplete selector sequences, or conflicting confirmed schedule evidence.
- The UI does not calculate from legacy `totalEpisodes`, and it does not display zero as a remaining-count message.
## 29. Episode selector is not availability evidence (2026-12-13)

- seasonNavigation represents episode-selector/navigation entries only: season number, episode number, selected state and optional quality label.
- Selector membership, selected state, a non-null data-cdn_quality, or data-cdn_url="null" must not be interpreted as proof of playback or availability.
- Do not populate available or playable on selector entries from their presence in the list.
- Explicit .exists-episode in a schedule/selected-episode availability cell is positive evidence for that exact row. If the marker is absent, availability is unknown; do not emit false.
- The card phrase “У списку HDRezka ще N серій” is a selector-list count only. It must not be reused as the system “Нові серії” signal.
- A future system update requires a complete and trustworthy availability observation, explicit season/episode identity, comparison against explicit userProgress, and the watched-title exception. Selector counts alone cannot trigger it.
- Current sanitized fixtures cover anime and cartoon selector structures, but do not prove universal template coverage or that every listed item is playable.
## 30. Standard series capture: selector and schedule are distinct (2026-12-13)

- A user-supplied saved page for ordinary live-action series “Бажа” (HDRezka ID 93144) contains 34 selector entries across S1/S2/S3 (12/12/10) and 34 schedule rows; every schedule row present in this capture has `.exists-episode`.
- All selector season/episode identities match an explicitly marked schedule row in this capture. This is supporting evidence for this page only, not a universal rule that selector membership means available.
- The active selector item is S1E1, while the schedule row carrying `current-episode` is S3E10. These are separate source markers and must not be conflated.
- The active S1E1 selector item has quality `480p` but CDN URL `null`; this still does not establish playback.
- The parser's legacy `selectedEpisode` object is populated from the schedule `current-episode` row, not from `.b-simple_episode__item.active`. Treat it as schedule-current metadata; do not describe it as the player's active/playing episode.
- Availability continues to come only from explicit `.exists-episode` on the exact schedule row. No marker means unknown.
- The capture-derived test verifies the ordinary-series template and mismatch, but does not prove universal template coverage or complete future schedule snapshots.

## 31. System update detection — conservative design contract (2026-12-13)

**Status: design only. No runtime system-update algorithm is implemented by this section.**

### Evidence accepted for episode comparison

- The only positive episode-availability evidence currently accepted is `available: true` on an exact `episodeSchedule` row (or the equivalent exact schedule-current row) derived from the explicit `.exists-episode` marker.
- The row must have unambiguous positive integer `seasonNumber` and `episodeNumber`. Year-prefixed rows without a verified season identity are not eligible for season/episode comparison.
- A missing `.exists-episode` marker means unknown. Do not emit `available: false`, and do not treat an unmarked future/date/countdown row as available or unavailable.
- `seasonNavigation`, selector length, highest selector number, selected selector item, `selectedEpisode`, `totalEpisodes`, quality labels and CDN attributes are not episode-availability evidence.
- Deduplicate schedule identities before comparison. Conflicting duplicate rows for the same season/episode make that identity ambiguous and ineligible until resolved.

### Comparison against explicit personal progress

- Derive progress-based system updates only when a valid, explicit `userProgress.season` and `userProgress.episode` exist. Never reconstruct personal progress from legacy `season`, `episode`, `totalEpisodes`, `selectedEpisode`, selector state or title-level watched flags.
- **Same-season continuation:** an exact row with `available === true`, the same season as `userProgress.season`, and an episode number greater than `userProgress.episode` is positive evidence of an available episode beyond the user's recorded progress.
- **Newer-season continuation:** an exact row with `available === true` and a season number greater than `userProgress.season` is a separate positive continuation signal. Do not require season numbers to be consecutive; do not infer a season from year-prefixed rows.
- Rows in an older season, or at/below the user's recorded episode in the same season, do not trigger a progress-based update.
- A positive exact row may raise an update even when the overall capture is partial: the observed episode is explicitly marked available. A partial capture must never be used to conclude that no updates exist or to clear a prior update.
- A complete, trustworthy observation with no qualifying available row may clear a derived progress-based update. Absence of rows, an unmarked row, a missing season, or an incomplete capture cannot establish “no new episodes”.
- No automatic advancement, correction or clearing of `userProgress` is allowed. The user's progress remains user-owned.

### Personal status exception and signal precedence

- A same-season episode beyond progress may produce the system signal for ordinary personal statuses.
- If personal status is `Просмотрено`, suppress the same-season progress-based signal. A verified available episode in a strictly newer season may still surface as a separate continuation signal, without changing `Просмотрено`.
- If there is no explicit `userProgress`, do not infer a progress-based update. Existing independent source signal `availableUpdate` and the legacy system-like value `status === "Новые серии"` remain backward-compatible signals; do not reinterpret them as personal progress.
- Keep the derived progress event, `availableUpdate`, and the legacy `Новые серии` value as distinct reasons. They may share the compact UI badge, but must not be merged into or written over the user's personal `status`.
- The current `hasSystemUpdate()` helper only recognizes `availableUpdate` and the legacy `Новые серии` value. It does not yet implement the progress comparison described here.

### Observation completeness and health

The current parser returns parsed metadata but does not prove that the captured document is a complete, current schedule snapshot. Before using absence as evidence, a future acquisition/validation layer must provide an explicit observation envelope, separate from personal fields. Proposed minimum fields:

- `checkedAt`: observation timestamp;
- `outcome`: `complete`, `partial` or `failed`;
- `captureMode`: browser-assisted or direct-fetch adapter identifier;
- `parserVersion`: parser version used;
- `scheduleTablesSeen` and `scheduleRowsParsed`: diagnostic counts;
- `reason`: bounded diagnostic code when the observation is partial or failed.

The adapter may label an observation `complete` only when the full page response/capture is known to have been obtained, all schedule tables in that response were traversed, every relevant row was either normalized to an unambiguous season/episode identity or explicitly classified as non-comparable, and no truncation, challenge page, login wall, parser error or structural anomaly was detected. Merely parsing one or more rows successfully is not proof of completeness. The current fixtures do not yet establish these completeness guarantees.

Health behavior proposed for implementation:
- Preserve the last successful observation and last known source data when a later attempt is partial or fails.
- A single partial/failed attempt does not create a persistent red warning.
- After **three consecutive attempted observations** that are partial or failed, show the secondary warning `Статус перегляду неясний`; retain the last known progress and update state rather than replacing them with empty values.
- A later complete successful observation resets the consecutive uncertainty count and clears the warning.
- Do not claim “no new episodes” while the latest observation is partial, failed or otherwise stale/invalid. The exact stale-age policy must be defined alongside the future check cadence, not guessed here.

### Required regression scenarios before implementation

1. Same season: user S2E8; explicit available S2E9 → update.
2. Same season: user S2E8; only explicit available S2E8 and earlier → no new progress event, if and only if observation is complete.
3. New season: user S2E12; explicit available S3E1 → newer-season continuation.
4. Non-consecutive season numbering: user S1E12; explicit available S3E1 → newer-season continuation; no assumption that S2 must be present in the capture.
5. Future row without `.exists-episode` → unknown, no update.
6. Year-prefixed row without an unambiguous season → not comparable.
7. Selector has more episodes but no explicit schedule marker → no update.
8. Duplicate/conflicting schedule identity → ambiguous, no update from that identity.
9. Partial capture with a positive exact available row beyond progress → positive update may be shown; partial capture with no such row → unknown, never “no updates”.
10. Personal status `Просмотрено`: same-season addition suppressed; newer-season continuation may be shown separately; personal status remains unchanged.
11. Missing/invalid `userProgress` → no progress-based inference.
12. Repeated partial/failed observations → warning only after three consecutive attempts; last known progress and source snapshot remain intact.

No parser, UI, merge, Drive, Apps Script or deployment behavior is changed by this design note. Implementation remains blocked on representative complete observations across ordinary series, anime and cartoons, plus a verified completeness signal from the acquisition layer.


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

## 35. Offline public-progress comparison helper (2026-12-13)

- Added pure `derivePublicProgressUpdate_(record, observation)` in `Code.gs`; it compares only explicit `userProgress` against exact schedule rows with `available:true` in a supplied normalized observation.
- It distinguishes same-season later episodes from strictly newer seasons, preserves the `Просмотрено` same-season exception, and treats missing progress, failed/partial no-hit observations and conflicting duplicate availability rows as unknown.
- This helper does not acquire pages, infer availability from selectors, mutate personal fields, update `availableUpdate`, persist observations or run from the UI. No caller is wired yet.
- CI #176 passed Fixture safety, Metadata parser and merge contracts, Merge contract and UI contract: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49062544449.
- Live acquisition remains blocked pending the policy/permission gate; this pure helper does not authorize collection or deployment.


## 36. Legacy continue-list import identity correction (2026-12-13)

- A live read-only Preview using extension 1.5.4 reported Google=425, incoming HDRezka=425, added=425, updated=0, unchanged=0, resulting total=850. No Sync action was taken and the Google library was not changed.
- The cause is the historical identity mismatch: the earlier exporter used the title-page URL slug as the record ID, while extension 1.5.4 correctly reads the row ID from the personal continue-list row. The same record can therefore have a different incoming `rezkaId` even though its canonical title URL is unchanged.
- `mergeEntries_` now builds a canonical-URL index for existing HDRezka records. It matches by exact `rezkaId` first and uses exact safely normalized canonical URL only when the incoming ID is not found.
- If the ID and URL point to different existing records, if a URL has multiple candidates, or if multiple incoming rows target the same existing record, the merge stops with an explicit error. It does not append a possible duplicate.
- On URL fallback, the existing local `id`, personal status, `userProgress`, notes, ratings, favorites and unknown fields are preserved. The incoming HDRezka `rezkaId` and source-owned fields can be updated. No fuzzy title matching is used.
- New regression cases cover legacy ID migration by URL, exact-ID priority, ambiguous URL, conflicting ID/URL identities, and duplicate incoming targets. The first CI run failed because the exact-ID test expected no changes even though the normalizer adds the default `kind` to a legacy row; the test expectation was corrected. A successful CI run for the corrected commit has not yet been observed.
- This is an isolated feature-branch code/test change only. It has not been deployed to Apps Script, and no Drive library, Sheets history, Vercel Production or live user data has been changed. Do not press Sync until the corrected backend is deployed through the separately approved process and a fresh Preview shows no mass additions.


## 37. Read-only import Preview field diagnostics (2026-12-13)

- The user ran Preview after deploying the URL-fallback merge correction: Google=425, incoming=425, added=0, updated=425, unchanged=0, result total=425, duplicate incoming=0. The Google library remained unchanged because Sync was not pressed.
- The counts confirm that no mass append is proposed, but they do not explain why each record is classified as updated. Do not treat all 425 updates as safe based only on aggregate counts.
- `mergeEntries_` now returns `changedFieldCounts` and up to 20 `sampleFieldChanges` entries. The counts compare only the `SOURCE_FIELDS` allowlist between the old and proposed records; personal fields such as `status`, `note`, `rating` and `userProgress` are deliberately excluded.
- Each sample includes title, incoming HDRezka ID, match method (`rezkaId` or `canonicalUrl`) and changed source-field names. No personal values are included in this diagnostic.
- `previewHtmlImport` returns these diagnostics as `changedFieldCounts` and `sampleFieldChanges`; this remains read-only. The commit path does not use these diagnostic values to decide what to write.
- Added a merge-contract regression case for legacy ID migration that expects only `rezkaId` to change while local ID and personal fields remain intact.
- This is still an isolated feature-branch change. It has not been deployed to Apps Script. The extension's existing Preview presentation may not display the new fields until its UI is updated to render them; the raw Preview response can be inspected read-only. Sync remains prohibited until the field-level diff is reviewed and any unexpected mass changes are explained.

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
