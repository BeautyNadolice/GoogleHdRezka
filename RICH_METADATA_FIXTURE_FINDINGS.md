# HDRezka Rich Metadata — Fixture Findings (2026-12-12)

Branch: `feature/rich-hdrezka-metadata-draft`

This note records observations from user-supplied saved HTML fixtures (two unreleased films, a Doctor Stone anime title page, and a film page used to inspect translator Premium markers). It is a fixture analysis only: no production library, Google Drive file, Apps Script deployment, or Vercel deployment was changed.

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
- `.td.rating` is present in the markup but is a Kinopoisk rating. It is explicitly ignored: do not extract, store, or display it. Tracker collects IMDb ratings only.
- Part URL: row `data-url` or nested title anchor `href`; current row may have no link.
- Example: «Дом у дороги 2» fixture links to franchise «Придорожная закусочная» and marks the current title as item 4 (2027); prior items include «Дом у дороги» (2024). Do not assume every franchise item has a URL.

## Doctor Stone franchise and popularity fixture (additional saved HTML)

The saved Doctor Stone TV4 page capture confirms the following source markup:

- Franchise URL: https://hdrezka-home.tv/franchises/1454-vse-chasti-anime-doktor-stoun/
- Franchise link selector: a.b-post__franchise_link_title
- Franchise rows: .b-post__partcontent_item; current item has .current.
- Per row: .td.num = source order, .td.title = title (current row may be plain text; prior rows may have a link), .td.year = year, .td.rating = rating.
- The franchise rating tooltip identifies the rating as Kinopoisk. This field is ignored entirely; the Tracker does not collect Kinopoisk. Only IMDb ratings may be collected from a verified IMDb-specific source field.
- The page shows five Doctor Stone parts: TV4 (2025), New World TV3 (2023), Ryusui (2022), TV2 (2021), TV1 (2019).

The same page exposes a translation popularity tooltip:

- Wrapper: span.b-rgstats__help[title]; tooltip HTML is encoded in the title attribute.
- List rows: .b-rgstats__list_item; translator name .title; percentage .count; bar width in .bar CSS width.
- Tooltip heading: «Популярность озвучек для данного аниме».
- Footer explains that popularity is formed from current HDRezka viewers' preferences for this anime.
- Captured percentages: AniLibria 50.91%, HDrezka Studio 25.42%, JAM 9.15%, Дубляж 5.59%, Оригинал (+субтитры) 5.57%, AniBaza 3.37%.
- These are percentages, not view counts. The fixture does not disclose a minimum-view threshold.
- Available translator buttons are separately listed in #translators-list; .b-translator__item.active marks the currently selected translation. The data-translator_id attribute provides the source translator ID.
- Premium remains a separate marker: .b-prem_translator on translator item (observed in the film fixture). Popularity must not be interpreted as objective quality or Premium availability.

## Cross-template IMDb confirmation: film fixture

The saved film page `Смотреть фильм Соперники Амзиа Кинга / Гнев улья` was searched directly and confirms the same IMDb-specific structure on a film page:

- `span.b-post__info_rates.imdb` contains the IMDb-only score in its nested `.bold` and vote count in its nested `i`.
- Captured film values: IMDb 6.5 with 10 347 votes.
- The adjacent `.kp` block is Kinopoisk and remains ignored.
- The IMDb link is an HDRezka `/help/<base64>/` redirect. Validate decoded destination host before retaining an IMDb URL/ID.
- This confirms the IMDb score/vote selectors on the inspected anime and film fixtures. It does not prove all HDRezka templates use them; keep missing IMDb as blank.

## Ratings policy (confirmed)

The user explicitly requires IMDb only. Kinopoisk must not be fetched, parsed into the data model, stored, or displayed anywhere in the Tracker. The observed `.td.rating` franchise value is Kinopoisk and is ignored. IMDb may be populated only from a verified IMDb-specific source field; if unavailable, leave it blank.

## Data-model implications

- Keep releaseState (source state) separate from the user's personal watch status.
- The two unreleased film fixtures explicitly show «Ожидаем фильм в хорошем качестве...» and have future release dates. This supports a source-side upcoming / awaiting-release state; do not infer it merely from a missing player.
- The user confirmed two separate personal statuses: «Не вышел» for a title whose premiere is still in the future, and «Ожидается хорошая озвучка» for an already released title while waiting for a preferred dub. These must never be conflated.
- On first import, suggest a personal status only in preview and apply it only after user confirmation. Metadata refresh must not silently change a pre-existing personal status.
- Keep releaseDate separate from releaseYear; the former is a full date where available.

## Validation limitations / next checks

- These fixtures confirm several film and anime-page selectors, but do not prove that every cartoon/series template uses identical markup.
- The direct trailer URL remains unverified. The .show-trailer action and data-id are not a direct YouTube URL.
- IMDb extraction is confirmed on the inspected Doctor Stone and film fixtures via `span.b-post__info_rates.imdb`; this does not prove every page template. Never map Kinopoisk or World Art values to IMDb.
- No minimum-view threshold was found in the captured popularity tooltip; do not invent one.
- Do not commit raw saved HTML fixtures into the repository: saved pages may contain account/session identifiers and other private page state. Keep them local to the audit.
- This document contains no cookies, session tokens, account identifiers, or raw page source.

## Confirmed Doctor Stone title-page metadata (re-opened saved fixture)

The original saved HTML file `Wklejony tekst(8).txt` was re-opened and inspected directly. It is a TV-series/anime title page (schema item type `Movie` in the captured markup), with these exact observations:

- IMDb rating container: `span.b-post__info_rates.imdb`.
- IMDb score: the nested `.bold` element inside that IMDb-only container (captured value: `8.1`).
- IMDb vote count: the nested `i` element in the same IMDb-only container (captured value: `47 734`). Treat this as a separate optional observation; do not parse the neighboring `.kp` or `.wa` rating containers.
- The IMDb link is an HDRezka `/help/<base64>/` redirect whose decoded destination identifies an IMDb title URL; this is useful evidence for a verified IMDb identity, but the parser should validate the decoded host as exactly `www.imdb.com` (or another explicitly approved IMDb host) before retaining an IMDb ID/URL. Do not follow arbitrary decoded destinations.
- Release date is in the `.b-post__info` row whose label is «Дата выхода»; this fixture displays 9 января 2025 года.
- Country is in the «Страна» row (Япония).
- Genres are the `span[itemprop="genre"]` values (Приключения, Фантастика, Боевики).
- Quality is the «В качестве» row (720p); age is the «Возраст» row (18+); duration is `[itemprop="duration"]` (24 мин.).
- The full synopsis is also present in `.b-post__description_text`; the schema `meta[itemprop="description"]` in this fixture is visibly truncated with an ellipsis. Therefore, for a full description, prefer non-empty visible `.b-post__description_text`; use schema description only as a fallback, and do not prefer a truncated Open Graph copy over a full description.
- Poster image: `.b-sidecover img[itemprop="image"]` is the displayed-size image; enclosing `.b-sidecover a[href]` points to the larger image. Keep the existing full-image preference.
- Trailer: `a.show-trailer[data-id]` is still only a UI trigger; this fixture does not establish a direct trailer URL.

### Parser safety notes from this fixture

- Parse the IMDb rating only within `.b-post__info_rates.imdb`; never select a generic `.bold` under the whole ratings row.
- The ratings row contains three providers (IMDb, Kinopoisk, World Art). The user-approved contract is IMDb only. Kinopoisk and World Art are out of scope and must be ignored, not mapped into a generic rating field.
- Info-table values must be associated with their row label; positional assumptions are unsafe.
- Keep the raw displayed release-date string when a deterministic date parser cannot normalize it.
- This fixture does not prove that the same selectors exist on every series/cartoon template; those templates still require separate captures.


## Sanitized repository fixtures — 2026-12-12

Two minimized selector-preserving HTML fragments were added under `tests/fixtures/`:

- `doctor-stone.html`: title/original title, canonical page URL, synopsis meta, poster link/image, IMDb-only rating and votes, labeled information rows, genre spans, duration, and trailer action.
- `amziah-king-film.html`: title/original title, poster link/image, IMDb-only rating and votes, and translator list with source IDs, active marker and Premium marker.

The fragments intentionally omit scripts, navigation, player payloads, account controls, cookies, session identifiers and unrelated page content. They are not byte-for-byte copies of the saved HTML. A safety test scans all HTML fixtures for session/account material and script tags. The test has been added but has not yet been executed in a local Node checkout.

Do not infer missing values from these fragments. In particular, the film's locally saved thumbnail path is retained only as the captured relative source path; it is not a stable public URL. Full page HTML remains outside the repository.


## First parser implementation — 2026-12-12

A pure helper `parseHdrezkaMetadataHtml_(html, options)` has been added to the isolated feature branch. It uses conservative HTML-fragment matching compatible with Apps Script V8 and does not make network or Drive calls. It returns only fields supported by the sanitized fixtures: title, original title, approved canonical page URL, poster URL, IMDb score, labeled release date/year, country, genres, quality, age, duration and translator metadata.

The parser accepts an optional already-known `expectedRezkaId`; it does not guess record identity from a title. Canonical page URLs are accepted only on the inspected HDRezka domains. It deliberately omits IMDb vote count (no destination field is approved yet), Kinopoisk/World Art, direct trailer URL, synopsis (the current sanitized Doctor Stone fixture has no full visible description), franchise, popularity, and episode progress.

Fixture assertions were added, but no Node or GitHub Actions run has yet been observed. The parser is not connected to any sync/import/Drive write path and is not production-ready. Additional page templates and executable test results remain mandatory gates.


## 2026-12-12 parser implementation draft — relationships and translation signals

The isolated feature branch now includes parser code for the fixture-confirmed structures:

- Translator items from #translators-list .b-translator__item, with ID, name, explicit Premium marker, active marker and explicit language label.
- Popularity rows from the encoded span.b-rgstats__help[title] tooltip, with name, percentage and source rank.
- Franchise URL and ordered parts from a.b-post__franchise_link_title and .b-post__partcontent_item, including current flag and approved part URL where available.
- Franchise .td.rating is excluded completely; it is not IMDb.

A synthetic regression block was added to the parser test suite. It validates expected field mapping, including that franchise rating values are not copied. The test does not replace testing against the sanitized real Doctor Stone and film captures. Verify actual tag nesting, title attributes and Premium marker placement against those captures before enabling any production extraction.

Current branch commits:
- Parser implementation: 9a5378fa1ac3b8ef0337b09135c9760bbb3f1dbd
- Test coverage: 77465227ef7b9d53a32631914c99fd93b2cc65f5

CI history: the synthetic test commit 7746522 initially failed because the parser still selected only LI elements. The parser was corrected in commit 0383c6c992b679443920cf177960b9f5f0410066. GitHub Actions run 48925609660 for that fix completed SUCCESS, including fixture safety, parser/merge contracts, merge contract and UI contract. This is synthetic contract coverage only; actual sanitized saved-page regression is still required.


## Parser hardening follow-up — 2026-12-12

The next review found two implementation gaps and addressed them on the feature branch:

1. **Synopsis priority:** the parser previously preferred meta[itemprop="description"], although the saved Doctor Stone capture shows that value can be truncated while .b-post__description_text contains the full visible synopsis. The parser now prefers non-empty visible .b-post__description_text, then schema description, then Open Graph as a fallback.
2. **HTML fragment scanning:** the balanced-block helper previously used a simple tag regex. It now tokenizes tags while respecting quoted > characters, skips HTML comments (so fake closing tags inside comments do not terminate a block), and does not increase nesting depth for self-closing tags. This remains a conservative fragment scanner, not a standards-compliant HTML parser.

Regression checks added:
- A synthetic scanner edge fixture with a quoted > attribute, a comment containing a fake closing tag, and a self-closing element.
- Franchise current-row case without an anchor or data-url; parser must retain current/title/year/order fields and omit the part URL.
- Existing previous-row case retains its verified anchor URL.
- Existing .td.rating exclusion remains asserted.

Commits:
- 0712816658fa55d7285a27fc745a1c4be814929f — visible synopsis priority and first scanner implementation.
- 7159950f1d0684e6b5d62847d38530151b155789 — scanner edge and unlinked current franchise regression checks.
- daa967b0c92afdb616f8d1c5e8b8dc8b23b57611 — corrected scanner regex escaping discovered during source review.

**Validation status:** source and tests are committed to the isolated feature branch. A new GitHub Actions run for these commits has not yet been confirmed. Do not treat the latest changes as CI-verified until the workflow run is observed. No raw saved HTML, account/session material, cookies or tokens were added.


## Regression caught and corrected — 2026-12-12

The tokenizer refactor initially caused the parser to return only one translator from the six-item Amzia King UL. CI caught this immediately (`48926227708`, then repeated in `48926237177`). The issue was in the class-block collection path; the parser now retains all matching sibling LI controls from the HDRezka UL template, while still using the balanced scanner for other containers.

A subsequent CI run (`48926424761`, commit `b2e88af`) passed all four workflow checks: fixture safety, metadata parser/merge contracts, merge contract and UI contract. The next refactor (`5208096`, run `48926448930`) also passed all four checks. This includes the six-translator fixture assertion, the quoted-`>`/comment/self-closing scanner tests, and current franchise part without URL.

Additional hardening after run 26: class checks and meta extraction now use the quote-aware tokenizer; script/style raw-text blocks are skipped by the scanner so tag-like strings inside scripts cannot prematurely close an outer fragment. A regression test was added for a fake `</main>` string inside a script. CI for this final raw-text change has not yet been confirmed.


## Reinspection of saved HTML — corrected source evidence (2026-12-12)

The original Project HTML files were read through the Project file-text reader and reduced to allowlisted fragments in memory. Raw page source was not copied into GitHub; hidden account/session values, scripts, comments, player payloads and unrelated page content were excluded.

### Amzia King film — corrected translator inventory

The saved page contains **seven** translator controls, not six. The seventh item is `Оригинал (+субтитры)` with source translator ID `238`. Exact source IDs in order: `111`, `355`, `376`, `673`, `565`, `628`, `238`. Premium is explicit on `111`, `355`, `376`, `673`, and `238`; `565` is active; language labels are present for `376` and `628`. The source uses title attributes for several translator names, with little or no visible text in the item body. `tests/fixtures/amziah-king-film.html` was updated to reflect that markup shape.

The saved Amzia page has no popularity list and no franchise block.

### Doctor Stone TV4 — sanitized relations fixture

Added `tests/fixtures/doctor-stone-relations.html`, a minimized/reconstructed fragment using source-extracted values and observed tag/class structure (not a byte-for-byte copy). It contains six translator controls in order: `111`, `56`, `19`, `115`, `608`, `238`; AniLibria (`19`) is active. The franchise URL is `https://hdrezka-home.tv/franchises/1454-vse-chasti-anime-doktor-stoun/`.

The franchise has five rows in source order: current part 5 (2025), then parts 4 (2023), 3 (2022), 2 (2021), and 1 (2019). The current row has no anchor or `data-url`; previous rows have approved HDRezka URLs. Year labels include the suffix `год`, so the parser now extracts a four-digit year from the displayed label instead of requiring the whole label to be numeric. Franchise `.td.rating` is omitted from the sanitized fixture and remains strictly ignored by the parser.

### Popularity — corrected evidence

The saved Doctor Stone capture contains `span.b-rgstats__help` with tooltip configuration in `data-attrs`, but it has no `title` attribute, no `.b-rgstats__list_item` elements, no tooltip heading and no percentage values. A second identical saved copy has the same structure. The Amzia page has no popularity payload either. Therefore the previously recorded percentage values (including 50.91%) are **not verified by the currently available saved HTML captures** and must not be used as evidence or written into metadata. Keep `translationPopularity` omitted unless a future capture actually includes the tooltip payload. The parser's encoded-title support remains synthetic-only coverage.

### CI

Run `48926832497` for commit `e79ccb2` completed SUCCESS. All four checks passed: fixture safety, metadata parser/merge contracts, merge contract and UI contract. This run validates the updated seven-item Amzia fixture, the reconstructed Doctor Stone translator/franchise fragment and localized franchise-year parsing. It does not validate popularity extraction from a real capture, because no real tooltip payload is available.


## Additional real-page-derived series fixture — By the Grace of the Gods TV1 (2026-12-12)

A second user-supplied ZIP contained the main saved HTML for «Избранный богами / Милостью богов [ТВ-1]». The original page was inspected locally and only a minimized allowlisted fragment was added as tests/fixtures/by-the-grace-of-the-gods-tv1-relations.html. No raw page, scripts, player data, cookies, account/session values or unrelated resources were committed.

Verified from the saved page:
- Translator controls are three sibling li.b-translator__item elements inside ul.b-translators__list#translators-list.
- Exact source order and IDs: StudioBand (105), AniLibria (19), Оригинал (+субтитры) (238).
- StudioBand (105) is the active selection.
- None of these three items carries the .b-prem_translator marker; parser output therefore records premium: false for each.
- Franchise link: https://hdrezka-home.tv/franchises/2815-vse-chasti-anime-izbrannyy-bogami/.
- The saved title page contains a popularity-help trigger with tooltip configuration only; it has no title payload and no .b-rgstats__list_item rows. Popularity remains omitted.
- The title page includes season/episode navigation markup (Season 1 and 12 episodes, with episode 12 selected), but parseHdrezkaMetadataHtml_ currently does not extract that navigation. This fixture intentionally tests only the current parser contract (translators and franchise URL); do not claim season/episode parser support based on the page DOM.
- The title page contains the franchise link but no franchise-parts list. franchiseParts is correctly omitted; the linked franchise page itself has not been captured.

The same franchise URL is present on the saved TV2 page «Избранный богами». This confirms a cross-season franchise relation, not the contents or ordering of the franchise page.

Regression assertions added for translator IDs/order/names, active state, absence of Premium, franchise URL, and omission of popularity/franchise parts/Kinopoisk. This is a sanitized reconstructed fragment, not a byte-for-byte original HTML extract.


## 22. Cartoon template validation — Horton (2026-12-12)

A user-supplied ZIP contained a full browser-saved «Хортон» title page. The archive was inspected locally. Only a minimized, reconstructed sanitized fragment was added as `tests/fixtures/horton-cartoon.html`; the original HTML, companion assets, scripts, player payloads, actor identifiers, account/session values and unrelated extension files were not committed.

Verified from the saved page:
- Title: «Хортон»; original title: `Dr. Seuss's Horton!`.
- IMDb rating: 6.6.
- Release date: 6 October 2025; parsed year: 2025.
- Country: США, Ирландия.
- Genres: Приключения, Комедии, Фэнтези, Мюзиклы, Семейные, Детские, Мультсериалы, Зарубежные.
- Quality: 720p; age label: `0+` with the visible family-viewing text; duration: 21 мин.
- Full visible synopsis is present.
- Explicit franchise link: `https://hdrezka-home.tv/franchises/4249-vse-chasti-multfilma-horton/`.

Template limits observed:
- The saved title page has no `.b-translators__list` / `#translators-list` block; translator options and popularity are therefore unknown/omitted, not empty.
- The page visibly contains two season controls and episode controls for the selected season, but `parseHdrezkaMetadataHtml_` does not extract season/episode navigation or watch progress. Tests assert those fields are not emitted.
- The page has a franchise link but no franchise-parts table; `franchiseParts` remains omitted.
- The parser test covers shared title-page fields and the franchise URL only. It does not claim support for all cartoon templates.

A second «Кис-Мяу» title-page HTML was also present in the ZIP and was inspected at a high level. It confirms another cartoon page with a season/episode navigation layout, but it has not been added as a fixture; no parser claims are based on it.


### Duration selector correction from Horton page

The Horton source uses `td[itemprop="duration"]`, while earlier fixtures used `time[itemprop="duration"]`. `parseHdrezkaMetadataHtml_` now checks both forms (the existing `time` selector remains first). The Horton regression assertion expects the observed value `21 мин.`. This selector extension is isolated to duration extraction; no season/episode progress parsing was added. CI run #42 (`48931895711`) for parser commit `66846a03...` completed SUCCESS; Fixture safety, Metadata parser and merge contracts, Merge contract and UI contract all passed.


## 2026-12-12 — episode selector vs scheduled rows (additional evidence)

- Horton fixture: season navigation exposes S1 1–7 and S2 1–6. Schedule markers explicitly confirm S1E7 and S2E6/S2E5. Year-prefixed 2025/2026 entries are separate schedule items, not regular-season episodes.
- Kis-Meow fixture: season navigation exposes S1 1–31; schedule explicitly confirms S1E31 and S1E30.
- Returner's Magic TV2: season navigation exposes S2 1–10. Schedule row S2E10 has `.exists-episode`; S2E11 and S2E12 have release dates but no `.exists-episode` marker. They are future/unmarked rows, not explicit negative availability.
- Therefore the parser now emits `available:true` only for `.exists-episode`; missing markers are unknown and `available` is omitted. No explicit negative marker is evidenced by these fixtures.
- The card's same-season remaining count is based on a complete contiguous episode selector list and is labelled as episodes in the HDRezka selector. It does not claim playback/watch state or rely on `totalEpisodes`.
## Episode selector availability boundary — cross-template review (2026-12-13)

Reviewed sanitized saved-page fixtures and current parser output for Horton, Kis-Meow and A Returner's Magic Should Be Special TV2.

Observed:
- The parser extracts .b-simple_episode__item into seasonNavigation as season/episode numbers, selected state and optional data-cdn_quality.
- Selector entries are navigation/catalogue entries. Many inactive entries have data-cdn_quality="null" and data-cdn_url="null"; selected entries may have a quality such as 480p while data-cdn_url is still null.
- In Returner's Magic TV2, S2E11 and S2E12 appear in the schedule as future-dated rows without .exists-episode, while the selector ends at S2E10.
- In Horton and Kis-Meow, only specific schedule rows carry .exists-episode; that marker is separate from selector membership.

Conclusion:
- Selector membership, active selection and non-null quality do not establish that an episode is playable or available.
- seasonNavigation must not acquire available or playable merely from selector markup.
- The UI wording “У списку HDRezka ще N серій” is intentionally literal: it reports listed selector entries, not verified new/available/unwatched episodes.
- System “Нові серії” derivation must not use selector count alone. It requires an explicitly verified availability observation, unambiguous season/episode identity and comparison with explicit userProgress.
- A schedule row with .exists-episode is positive availability evidence for that row only. Missing marker remains unknown, not false. These fixtures do not establish a complete source snapshot for every season/template.

Regression protection added in tests/metadata-enrichment.test.js on commit ac0e76c8e5c6026345fb17884e633cc28f4b0193: Horton, Kis-Meow and Returner's Magic selector entries are asserted not to emit available or playable. GitHub Actions run #167 is pending at the time of this note; do not mark the test commit green until its result is observed.
## Standard live-action series capture — Bazha (2026-12-13)

A user-supplied browser-saved HTML capture for the ordinary series page `https://hdrezka-home.tv/series/comedy/93144-bazha-2022.html` was inspected. The title is “Бажа” (HDRezka ID 93144). The account-specific watch-action controls and IDs were not used.

Observed directly in the saved page:
- Season selector tabs: S1, S2, S3.
- Episode selector membership: S1 has 12 entries, S2 has 12, S3 has 10 (34 total).
- Schedule tables: 34 episode rows in total; every one of those rows has an explicit `.exists-episode` marker.
- Schedule current row is S3E10.
- The active season/episode selector state is S1E1, not S3E10. The active selector item has `data-cdn_quality="480p"` while its `data-cdn_url="null"`; the other selector entries also have null CDN quality/URL.
- Selector and schedule identities match for all 34 entries in this capture, and all matching schedule rows have explicit positive availability markers.

Interpretation:
- This ordinary series page uses the same broad selector/schedule structure as the inspected anime/cartoon captures.
- Selector active state is not the same signal as the schedule `current-episode` row. Do not describe the schedule row as the selected player episode, and do not infer playback from either marker.
- The 34 selector entries are catalogue navigation. In this one capture each entry has matching positive schedule evidence, but that does not make selector membership a general availability rule.
- Explicit `.exists-episode` remains the positive availability evidence for each exact schedule row. Missing marker remains unknown, never false.
- The capture is internally consistent for the rows present; it does not prove that the page is a complete future schedule or that all HDRezka templates behave identically.

Regression coverage was added to `tests/metadata-enrichment.test.js` as a capture-derived standard-series contract: three seasons (12/12/10), 34 marked schedule rows, no selector `available`/`playable` fields, and the S1E1 selector vs S3E10 schedule-current mismatch. The test synthesizes only the relevant sanitized markup; raw page content and account-specific controls are not committed.
Verification update: selector assertions for Horton/Kis-Meow/Returner's Magic passed in CI #167. The standard-series capture-derived regression was first added in commit `da768e375652a739b7945d0c4a556c7493665964`; CI #169 exposed a test-fixture omission (the parser reads `og:url`/`itemprop=url`, not a bare canonical link). The test markup was corrected in commit `232cfa294260e01ab3c78de93e69a7039d744751`; CI #170 then passed all four steps. No parser runtime failure was indicated by #169; the failing assertion was the test's missing URL metadata.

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

## 35. Offline detector logic regression coverage (2026-12-13)

- Added unit tests for the pure `derivePublicProgressUpdate_` comparison helper using normalized observation rows; no live page requests or personal library data are used.
- Tests cover same-season positive availability, higher-season continuation, non-consecutive season numbers, unknown availability, older/already-reached episodes, partial and failed observations, absent progress, `Просмотрено` behavior and duplicate conflicts.
- CI run #176 passed all four checks (Fixture safety, Metadata parser and merge contracts, Merge contract, UI contract): https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49062544449.
- This validates comparison logic only; it does not validate any acquisition adapter, capture completeness or permission to collect public pages.
