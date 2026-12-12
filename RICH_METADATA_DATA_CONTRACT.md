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
