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
| `imdbRating` | string or number | IMDb rating only; do not substitute Kinopoisk |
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

If the source exposes a separate ranking widget, `translationPopularity` may contain:

- `translatorId`;
- `name`;
- `rank`;
- `count`;
- `threshold`;
- `sourceLabel`.

Store only the values actually present in captured HTML or a verified source response. Do not manufacture a ranking from the order of translator buttons.

## Franchise part object

A `franchiseParts` item may contain:

- `title`: linked title;
- `year`: year displayed on franchise page;
- `imdbRating`: rating displayed on franchise page, if present;
- `url`: linked title URL;
- `sourceOrder`: position in the franchise list;
- `current`: whether HDRezka marks this part as current/selected.

Keep the franchise source order. The selected/current item is a visual state, not a replacement for the user's watch status.

## Release state and expected titles

For an unreleased title, preserve:
- source release-state wording in `releaseState`;
- expected date in `releaseDate`;
- trailer URL in `trailerUrl`, if present;
- synopsis, poster and other available page facts.

The application may map a verified unreleased state to the personal library status `Ожидается` only through an explicit import preview and user confirmation. Do not silently change a pre-existing personal status during metadata refresh.

## Merge and persistence safeguards

- Add these source-owned keys to `SOURCE_FIELDS` (already done on the working branch).
- Preserve `status`, notes, ratings, watched dates, last-viewed dates, favorites, personal progress and every unknown property.
- Do not emit a metadata key when the parser cannot determine it. In particular, do not emit an empty array as a placeholder: the current merge path treats an empty array as a non-empty value and could replace previously captured data.
- Any future write to the main library must use preview, backup, optimistic concurrency, lock, write and read-back verification.
- Tests must run against saved HTML fixtures and isolated test data, never the production Drive library.

## Still awaiting source evidence

The actual saved HTML examples are required before finalizing selectors and parser behavior for:
- unreleased title state, expected date and trailer-only page;
- IMDb and other title facts;
- translator Premium marker and active translator;
- anime translation popularity ranking and its threshold;
- franchise list, order, year, rating and current-item marker.
