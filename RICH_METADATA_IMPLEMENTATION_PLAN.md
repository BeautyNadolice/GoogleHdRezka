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

Remaining fixture gaps: verify IMDb's exact source element, direct trailer URL extraction, and template differences for additional series/cartoon pages. Do not ship guessed selectors based only on screenshots or third-party parser libraries.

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

No production implementation is committed yet. Fixture evidence is now sufficient to begin an isolated parser prototype, but IMDb extraction, direct trailer URL extraction and additional page-template coverage remain open. The working branch is isolated from `main`; no Google Drive data, Apps Script deployment or Vercel production resource has been changed.
