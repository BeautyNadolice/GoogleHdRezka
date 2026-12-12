# HDRezka Rich Metadata — Fixture Findings (2026-12-12)

Branch: `feature/rich-hdrezka-metadata-draft`

This note records observations from the two user-supplied saved HTML fixtures. It is a fixture analysis only: no production library, Google Drive file, Apps Script deployment, or Vercel deployment was changed.

## Fixtures

1. `Фильм Как приручить дракона 2 (2027) скоро онлайн - анонсы и трейлеры на HDrezka.me.html`
   - Source page URL: `https://hdrezka-home.tv/films/fantasy/94688-kak-priruchit-drakona-2-2027.html`
   - HDRezka post ID: `94688`
   - Title: Как приручить дракона 2
   - Original title: How to Train Your Dragon 2
   - Release date displayed: 10 June 2027
   - Page synopsis is present in `meta[itemprop="description"]` and Open Graph description.
   - Page shows the release-waiting status text: «Ожидаем фильм в хорошем качестве...».
   - A `.show-trailer` link is present, with `data-id="94688"`.
   - Franchise link and parts block are present (see below).

2. `Фильм Дом у дороги 2 (2027) скоро онлайн - анонсы и трейлеры на HDrezka.me.html`
   - Source page URL: `https://hdrezka-home.tv/films/action/94523-dom-u-dorogi-2-2027.html`
   - HDRezka post ID: `94523`
   - Title: Дом у дороги 2
   - Original title: Road House 2
   - Release date displayed: 31 March 2027
   - Country shown: Великобритания, США
   - Genres shown: Боевики, Зарубежные
   - Director shown: Илья Найшуллер
   - Synopsis is present in `meta[itemprop="description"]` and Open Graph description.
   - Page shows the release-waiting status text: «Ожидаем фильм в хорошем качестве...».
   - A `.show-trailer` link is present, with `data-id="94523"`.
   - Franchise link and parts block are present (see below).

## Confirmed extraction selectors / rules

- Page title: `.b-post__title h1[itemprop="name"]`
- Original title: `.b-post__origtitle[itemprop="alternativeHeadline"]`
- Main synopsis: `.b-post[itemtype] meta[itemprop="description"]` (also available in `meta[property="og:description"]`; prefer the full schema description where present, not the truncated Open Graph copy).
- Poster: `.b-sidecover img[itemprop="image"]`; prefer the enclosing anchor's `href` as the full-size image when present.
- Info table: `.b-post__info`; its rows are label/value pairs. Do not hard-code one global order for all labels.
- Genres: `span[itemprop="genre"]` within the info table.
- Release date: the «Дата выхода» row in `.b-post__info`; parse the day/month text plus linked year. Preserve the raw display value if normalization fails.
- Release waiting state: visible text inside `.b-post__status_wrapper .b-post__go_status`. The two fixtures both contain «Ожидаем фильм в хорошем качестве...».
- Trailer affordance: `a.show-trailer[data-id]`. This is a page action, not itself a direct YouTube URL. The saved page contains a local iframe capture file; direct trailer URL extraction remains unverified and must not be fabricated.
- Canonical page URL: `meta[property="og:url"]` or `meta[itemprop="url"]`; verify host and normalize only known-safe absolute URLs.

## Franchise block also present on both unreleased fixtures

- Franchise page link: `a.b-post__franchise_link_title`
- Parts list: `.b-post__partcontent_item`
- Current item: item with `.current`
- Order: `.td.num`
- Title: `.td.title` (may be plain text for current item; other items may contain an anchor)
- Year: `.td.year`
- Rating: `.td.rating` (the rating label/tooltip in these franchise rows is Kinopoisk, not IMDb; do not map it to `imdbRating`)
- Part URL: row `data-url` or nested title anchor `href`; current row may have no link.
- Example: «Дом у дороги 2» fixture links to franchise «Придорожная закусочная» and marks the current title as item 4 (2027); prior items include «Дом у дороги» (2024). Do not assume every franchise item has a URL.

## Data-model implications

- Keep `releaseState` (source state) separate from the user's personal watch status.
- The explicit waiting text in both fixtures supports a source state such as `upcoming` / `awaiting_quality`; do not infer it merely from a missing player.
- On first import of a confirmed upcoming title, the UI may offer to set the user's personal status to «Ожидается», but only after explicit user confirmation.
- Keep `releaseDate` separate from `releaseYear`; the former is a full date where available.
- Keep `trailerUrl` unset unless a real direct URL can be extracted from a verified page/player source. The `.show-trailer` action and `data-id` are not a trailer URL.
- Franchise ratings observed in this block must not be confused with IMDb ratings.

## Validation limitations / next checks

- These are two film fixtures from the same site template, not proof that every anime/cartoon/series page uses identical markup.
- The full synopsis, trailer target URL, and all metadata row variations should be tested against additional saved fixtures before implementing a production parser.
- Do not commit raw saved HTML fixtures into the repository: saved pages may contain account/session identifiers and other private page state. Keep them local to the audit.
- This document contains no cookies, session tokens, account identifiers, or raw page source.
