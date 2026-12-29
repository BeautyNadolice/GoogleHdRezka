# HDRezka Tracker — handoff for next chat
Updated: 2026-12-12
Repository: BeautyNadolice/GoogleHdRezka
Working branch: feature/rich-hdrezka-metadata-draft
Google Edition version: 0.1.8-dev

## User request
Continue the HDRezka Tracker Google Edition rich-metadata work. The user asked that after this stage, prepare a handover to a new ChatGPT chat. The user prefers concise, direct progress in Russian/Polish and often says “dalej”.

## Boundaries — must preserve
- Work only on the feature branch above until separately approved.
- Do not merge to main, create/modify Google Apps Script deployments, write to Google Drive, alter library.json, or change Vercel Production.
- Keep existing Apps Script project and deployment identity. Never run setupGoogleEdition().
- Existing library has 425 records. Do not reimport or append.
- Preserve personal statuses, progress, notes, ratings, watched dates, favorites, selected dubbing, stable local IDs, order, and unknown fields.
- Never put raw saved HTML fixtures into GitHub: they contain session/account identifiers. Only sanitized fragments may be used.
- Never expose cookies, sync tokens, Script Properties or private IDs.
- IMDb only. Never fetch, parse, store, map, or display Kinopoisk.
- Do not infer missing data as empty/zero; omit unknown fields and empty arrays.
- Direct Apps Script UrlFetch previously hit Anubis/CAPTCHA. Do not implement cookie scraping or anti-bot bypass. Browser-assisted capture remains a possible compliant adapter.

## Current project facts
- Google Edition is the primary personal library: Apps Script + Drive + library.json + Index.html + Brave extension.
- Vercel Edition is separate reference and is not to be modified.
- Existing Apps Script web app URL is already documented in project memory; do not change it.
- Brave extension currently imports poster URLs from data-cover_url; poster work is considered done.
- Script Properties contain BRAVE_SYNC_TOKEN; never reveal it.
- Existing imported library count: 425 (Anime 229, Film 119, Series 49, Cartoon 28).
- Inventory showed all 425 records status “Смотрю”; season/episode/totalEpisodes were present once only as blank strings, absent for 424; no usable stored watch progress in those tracked fields.

## Current feature branch and latest commits
- 40927bac22eb42a8e65e07852e483183addf02ed — fix Node VM deepStrictEqual cross-context comparisons.
- 2e54a4b04f5d10d5cb1bda12aa841f125d98426b — parse verified description and releaseState.
- b0aae0079e034917de09178f81c896f7dc3e1118 — tests for description and releaseState.
- 9a5378fa1ac3b8ef0337b09135c9760bbb3f1dbd — initial translator/popularity/franchise draft.
- 77465227ef7b9d53a32631914c99fd93b2cc65f5 — synthetic tests exposed that translator parser still selected only LI items; CI failed.
- 0383c6c992b679443920cf177960b9f5f0410066 — fix: support DIV translator items, generic #translators-list, nested Premium marker and metadata relation extraction.

## CI verification
- Earlier runs #9, #10 and #11 succeeded.
- Run 48925499417 for commit 7746522 failed as expected: parser returned no translators because it only matched LI.
- Run 48925609660 for commit 0383c6c completed SUCCESS. All steps passed:
  - Fixture safety
  - Metadata parser and merge contracts
  - Merge contract
  - UI contract
This verifies the synthetic tests and existing contracts, not all live HDRezka page templates.

## Parser state
parseHdrezkaMetadataHtml_ in Code.gs now handles:
- Title/original title, canonical URL on allowlisted hosts, poster, IMDb score only.
- Release date/year, country, genres, quality, age, duration.
- Full schema description with Open Graph fallback.
- Explicit release state text.
- Translators draft: #translators-list (div or ul) / .b-translator__item; translator ID, visible name, explicit Premium marker (including nested marker), active flag, language from image title/alt.
- Popularity draft: span.b-rgstats__help[title], rows .b-rgstats__list_item, title/name and percentage; stores percentage and source rank only.
- Franchise draft: a.b-post__franchise_link_title and .b-post__partcontent_item; title, year, source order, current flag, approved part URL when present.
- It intentionally ignores franchise .td.rating (Kinopoisk).
- It does not derive record identity from title or page URL; expectedRezkaId may be passed from an already matched record.
- Regex parser is conservative, not a general HTML parser; no claim of universal page template coverage.
- It does not extract trailer URL; .show-trailer[data-id] is an action, not direct YouTube URL.
- IMDb selector verified on two fixture families only. Series/cartoon template coverage remains unverified.
- New franchise/translation tests are synthetic markup based on selectors observed in saved captures. They are not yet sanitized real-fragment regression tests.

## Immediate next tasks
1. Add sanitized real-fragment tests from Doctor Stone and Amzia King captures if those files can be retrieved. Never commit full raw HTML.
2. Review helper extraction for comments, self-closing tags, quoted > and malformed HTML; keep documented parser limitations.
3. Verify Premium marker placement and language labels against actual saved captures.
4. Verify popularity tooltip title parsing against actual saved capture and do not infer counts/thresholds.
5. Verify franchise block extraction against actual saved capture, including current row without anchor and prior row with anchor; ignore .td.rating.
6. Verify missing/partial lists never become empty arrays in metadata patches. The preview merge already treats empty arrays as unknown/no-op.
7. Expand parser coverage to series/cartoon templates only after obtaining representative sanitized fixtures.
8. Update contract/findings/implementation plan after each validated finding.
9. Do not connect this parser to live Drive writes or deploy it. A production metadata-only write path requires separate explicit authorization and its own preview/backup/lock/concurrency/read-back safeguards.

## Relevant docs
- RICH_METADATA_DATA_CONTRACT.md
- RICH_METADATA_FIXTURE_FINDINGS.md
- RICH_METADATA_IMPLEMENTATION_PLAN.md
- PROJECT_INSTRUCTION.md
- Tests: tests/metadata-enrichment.test.js
- CI: .github/workflows/metadata-parser-tests.yml

## Safety gates before production
- Preview-only matching: stable rezkaId first, exact canonical URL fallback only if ID absent; no fuzzy title match.
- No appends in metadata-only enrichment.
- Metadata allowlist only; exclude status/progress/dubbing/date semantics/order/identity/user fields/unknown keys.
- Missing/null/blank/empty arrays omitted, not deleted.
- Before any future write: user explicit approval, lock, fresh re-read, optimistic concurrency, backup, validated patch, write, read-back comparison and audit.
- Browser capture must not expose or transfer cookies/tokens into library/logs/GitHub.


## Follow-up progress after the initial handoff — 2026-12-12

The parser review continued on the same feature branch:
- Parser now prefers visible `.b-post__description_text` over potentially truncated schema/Open Graph synopsis copies.
- The balanced HTML fragment scanner now respects quoted `>` characters, skips HTML comments and ignores self-closing tags for nesting depth. It remains a limited fragment scanner, not a standards-compliant parser.
- Added regression assertions for quoted `>` attributes, fake closing tags inside comments, self-closing elements, and a current franchise row with no link. Previous franchise rows with verified anchors retain their URLs.

New commits:
- `0712816658fa55d7285a27fc745a1c4be814929f` — synopsis priority and scanner hardening draft.
- `7159950f1d0684e6b5d62847d38530151b155789` — scanner edge and unlinked current franchise tests.
- `daa967b0c92afdb616f8d1c5e8b8dc8b23b57611` — scanner regex correction.
- `a8883f267a0577af7798cbd16ec0e29b36d4e2df` — findings document update.

Important validation note: GitHub Actions success for the earlier parser state (run `48925609660`) remains valid only for that earlier commit. A CI run covering these latest changes has not yet been confirmed. Do not call this new work CI-passed until a run for the new commit is observed.

The repository fixtures still do not contain the full observed Doctor Stone popularity/franchise block as a sanitized real-fragment regression. Existing coverage for those selectors remains synthetic. The saved Project files could be searched, but raw-byte materialization was unavailable; do not claim the existing synthetic markup is a byte-extracted real fixture. Continue by obtaining or reconstructing a clearly labeled sanitized fragment, then run CI. No production Drive/Apps Script/Vercel operations were performed.


## Latest continuation update — 2026-12-12

A CI-detected translator regression was fixed. The quote-aware tokenizer refactor initially returned one of six translator LI controls; the fallback now collects every matching sibling LI in the HDRezka UL template. Do not remove this fallback without rerunning the six-item Amzia King assertion.

Verified CI:
- Run `48926424761` on `b2e88af` — SUCCESS, all four checks passed.
- Run `48926448930` on `5208096` — SUCCESS, all four checks passed.

Those runs verify the six-translator assertion, the parser's quoted `>`/comment/self-closing cases, synopsis priority and current franchise part without a URL. They do not validate every live HDRezka template.

After run 26, further code/test changes were made:
- `bed456b0ea0b9cfddd162da0d57d07052a3cdaec` — scanner skips raw script/style contents so tag-like strings cannot close outer blocks.
- `e0fc318f9b9be96225b048b72571e9be41572740` — regression test for fake `</main>` inside script content.
- `affa4ed9fb9bbb02cd266d6d928657b379d38670` — findings update.

**Latest code changes are not yet CI-confirmed.** The next action is to observe a workflow run for `e0fc318...` and fix any failures before claiming the branch is green. Keep all work on the feature branch. No main/Production/Drive/Apps Script deployment/Vercel Production changes.


## Reinspection update — real saved capture corrections (2026-12-12)

The Project file reader made it possible to inspect the saved HTML text and extract only sanitized metadata fragments in memory; no raw HTML or account/session fields were committed.

Corrections:
- Amzia King has **7** translators, not 6. The final item is `Оригинал (+субтитры)` ID `238`. The sanitized film fixture now matches the source's title-attribute-based item labels and language flags.
- Doctor Stone TV4 has 6 translators and 5 franchise parts. The current row is unlinked; prior rows have approved HDRezka URLs. Year labels include `год`; parser now extracts the numeric year.
- The saved Doctor Stone page only has the popularity-help trigger/config (`data-attrs`); no title tooltip, no list rows and no percentages exist in the capture. The previously noted percentages are unverified and must not be populated from this evidence. Synthetic popularity test is not a real-source regression fixture.

Added `tests/fixtures/doctor-stone-relations.html` as a minimized/reconstructed sanitized fragment based on source-extracted values and observed structure, not a byte-for-byte copy. No session/account material, scripts, player payloads or `.td.rating` values were included.

CI run `48926832497` for commit `e79ccb2` — SUCCESS; all four steps passed. The parser still has no live Drive write or deployment path. Continue only on the feature branch.


## Branch isolation check

GitHub compare `main...feature/rich-hdrezka-metadata-draft` reports the feature branch as diverged: 115 commits ahead and 1 commit behind `main`. No merge, rebase or cherry-pick was performed. Keep the work isolated and do not merge to `main` without separate user approval. The latest parser/test code state was CI-verified in run `48926832497` (`e79ccb2`); later commits only updated project documentation/handoff and are outside the workflow's code/test path filters.


## Remaining template coverage gap

A Project-file search did not surface representative saved HDRezka series or cartoon title-page HTML captures. Parser coverage for those templates remains unverified. Next step: obtain one representative saved series page and one cartoon page, sanitize only relevant blocks, and add fixture-based tests before changing selectors or claiming support. Do not bypass Anubis/CAPTCHA or use cookie scraping.


## Follow-up completed — By the Grace of the Gods TV1 (2026-12-12)

A second user ZIP included the main HTML page for «Избранный богами / Милостью богов [ТВ-1]». The page was inspected locally; only a minimized sanitized fragment was committed as tests/fixtures/by-the-grace-of-the-gods-tv1-relations.html. No raw HTML, scripts, player data, cookies, account/session values or unrelated resources were committed.

Verified source facts:
- Three translator controls in order: StudioBand (ID 105, active), AniLibria (19), Оригинал (+субтитры) (238).
- None has a Premium marker; parser should report premium=false.
- Franchise link is https://hdrezka-home.tv/franchises/2815-vse-chasti-anime-izbrannyy-bogami/ and matches the TV2 saved page.
- Popularity trigger has no tooltip payload; translationPopularity remains omitted.
- TV1 page has season 1 / 12 episode controls in the HTML, with episode 12 selected, but parseHdrezkaMetadataHtml_ does NOT currently extract season/episode navigation. Do not claim this parser support.
- TV1 title page has no franchise-parts list; franchiseParts remains omitted. The linked franchise page has not been captured.

Feature-branch commits from this follow-up:
- 58256418dfbeb7129e914c3bd4290eeeaaf9d661 — add sanitized TV1 fixture.
- 208bd944dc9643fba46433d4ec4e925a686e06a2 — add parser assertions for translators, active/Premium flags, franchise URL and omitted unknown fields.
- 695bd74dba435352227eacf3db09fd68de795879 — update fixture findings.
- 5cc442029c2addeb869348cac6115d89c1a4271e — update implementation plan.
- 59112343e2415c0cb41cdc2a7adff3c9bfad7492 — update data contract.

CI for this follow-up must be checked before declaring it green. The TV1 fixture is reconstructed/minimized from source observations, not a byte-for-byte HTML extract. The project still lacks a representative cartoon page and a captured franchise landing page. Series template coverage is improved by TV1/TV2 and Wistoria examples, but not universal.

Next: verify CI for the latest branch head; if green, update this handoff with the run ID and current branch head. Then obtain a representative cartoon page and, optionally, the linked By the Grace of the Gods franchise page. Do not expand season/episode parsing without a separately scoped implementation and regression tests. All production/Drive/Apps Script deployment/Vercel boundaries above remain unchanged.


## Verification after TV1 fixture — CI green (2026-12-12)

GitHub Actions run #38 (`48928479175`) for test commit `208bd944dc9643fba46433d4ec4e925a686e06a2` completed SUCCESS. All four checks passed: Fixture safety, Metadata parser and merge contracts, Merge contract, UI contract. Run #37 (`48928469867`) for the fixture-only commit also completed SUCCESS. The docs-only commits after the test commit do not alter parser/test code.

Latest branch head at handoff update: `2480242711aa1afce35bd7af87e3706b309f0cb3`. Compare against main: diverged, 124 commits ahead and 1 behind. No merge, rebase or cherry-pick was performed. No Drive/library.json, Apps Script deployment, Script Properties or Vercel Production operation was performed.

Current validated fixture families: Doctor Stone TV4 (anime relations), Amzia King (film translators), By the Grace of the Gods TV1 (series translators/franchise URL), plus the earlier general title-page fixtures. A representative cartoon page and franchise landing-page capture are still missing. Do not infer universal support from these examples.


## Archive inventory check — cartoon fixture still unavailable (2026-12-12)

Rechecked the currently attached conversation archives. The main HTML archive is the By the Grace of the Gods TV1 page; the companion `_files.zip` contains downloaded page resources and an embedded `saved_resource.html`, plus resources for the Wistoria page, but it does not contain a standalone cartoon title-page HTML. No cartoon title-page fixture can be responsibly reconstructed from library export records or resource files alone.

The personal library export contains suitable candidate cartoon titles/URLs, including «Кис Мяу» (`https://hdrezka-home.tv/cartoons/comedy/82111-kis-myau-2024.html`) and «Хортон» (`https://hdrezka-home.tv/cartoons/adventures/82657-horton-2025.html`). These URLs identify candidates only; they are not saved-page evidence. To proceed, obtain a normal browser-saved full HTML page for one cartoon title and its companion `_files` directory/ZIP if available. Do not fetch it by bypassing Anubis/CAPTCHA, and do not infer selectors from the library export.


## Latest continuation — Horton cartoon fixture (2026-12-12)

The user uploaded a ZIP containing a browser-saved «Хортон» cartoon page and a second «Кис-Мяу» page. The archive was inspected locally; no raw saved HTML or unrelated extension files were committed.

Added on `feature/rich-hdrezka-metadata-draft`:
- `tests/fixtures/horton-cartoon.html` — sanitized/minimized reconstructed fragment from the Horton page; no session/account fields, scripts, player payloads or unrelated page resources.
- `tests/metadata-enrichment.test.js` — assertions for title, original title, IMDb score, release year, country, genres, quality, age label, duration and franchise URL; confirms translator/popularity/franchise-parts/season/episode/totalEpisodes/Kinopoisk fields are not emitted.
- Commits:
  - `bf79266e042ab41d036696ae8f5cde7583e22125` — add sanitized Horton cartoon fixture.
  - `dcf9b68ad6ab14839e399369584d7c7e7f1b5e79` — add Horton parser assertions.

Verified Horton source facts:
- Title «Хортон», original title `Dr. Seuss's Horton!`, IMDb 6.6, release year 2025, country США/Ирландия, 8 genres, 720p, age label `0+` with family-viewing text, duration 21 мин.
- Explicit franchise URL: `https://hdrezka-home.tv/franchises/4249-vse-chasti-multfilma-horton/`.
- No translator list or popularity payload; these remain omitted.
- Two seasons and selected-season episode controls are visible in source HTML, but current parser does not extract season/episode navigation or watch progress.
- No franchise-parts table is present; `franchiseParts` remains omitted.
- «Кис-Мяу» page is also in the ZIP and was inspected at high level, but not yet made into a fixture.

CI status for commit `dcf9b68ad6ab14839e399369584d7c7e7f1b5e79`: no workflow run was returned by the GitHub workflow-run lookup at the time of this handoff. Do not claim this new fixture/test commit passed CI until a run for this commit or a later code/test commit is observed. Workflow path filters include `tests/**`, and the branch workflow listens for pushes to `feature/rich-hdrezka-metadata-draft`.

Branch isolation check after the two fixture/test commits: compare against `main` reports diverged, 128 commits ahead and 1 behind. Do not merge/rebase/cherry-pick. No Drive/library.json, Apps Script deployment/Script Properties or Vercel Production operation was performed.

Next:
1. Check for the GitHub Actions run on `dcf9b68...`; inspect all four checks and fix any test failure.
2. If green, update this handoff with the run ID and current branch head.
3. Decide whether to add the second cartoon («Кис-Мяу») as another sanitized fixture; do not broaden template claims based on one page.
4. Keep season/episode progress parsing separate and unimplemented until a dedicated source/contract review is approved.


### CI follow-up for Horton fixture

- Run #40 `48931775710` on `dcf9b68...` failed at the Horton country assertion only. Fixture safety passed; the parser returned the source-preserving text `США , Ирландия`, while the test expected `США, Ирландия`.
- Test corrected to assert the parser's actual source-preserving output in commit `970039a6420d2a1ca1a53a016ca3b03947e9981d`. No parser code was changed.
- Run #41 `48931842931` for `970039a...` was observed in progress. At the last check, checkout had passed and Node setup was still running; final result remains pending.


### Horton cartoon CI resolved — run #42 SUCCESS

GitHub Actions run #42 (`48931895711`) for code commit `66846a03bba73402b632aff4ce8b48d95e0ca406` completed SUCCESS. All four checks passed:
- Fixture safety
- Metadata parser and merge contracts
- Merge contract
- UI contract

The only code adjustment for this cartoon template was to let duration extraction fall back to `td[itemprop="duration"]` after the existing `time[itemprop="duration"]` selector. The Horton test now passes for the source-observed `21 мин.` value. No season/episode progress parsing was added.

Branch comparison measured after parser/test work and before the final handoff-only refresh: `main...feature/rich-hdrezka-metadata-draft` was diverged, 138 commits ahead / 1 behind. No merge/rebase/cherry-pick. The latest parser/test code commit remains `66846a03bba73402b632aff4ce8b48d95e0ca406`; subsequent changes in this section are documentation-only. Keep all existing production boundaries unchanged.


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


## Details UI follow-up — unknown episode availability (2026-12-12)

A review found that the episode schedule renderer displayed “Не позначено” whenever `ep.available` was falsy. That incorrectly treated a missing/unknown value as an explicit negative catalogue marker. The renderer now shows the availability line only when `ep.available` is a boolean, matching the selected-episode rendering rule. A separate UI contract assertion guards this behavior.

Commits:
- `b54cfe2d9be55e5cf1b77e4c7478ce5865e628f7` — omit unknown episode availability in Details.
- `468e5772c167be07ccd2eaa33d8c210c7e479d6a` — assert the omission contract.

The latest UI files were re-read from the feature branch after these commits. No workflow run was returned for the latest test commit at handoff update time, so CI must be checked before declaring this follow-up verified. No production/Drive/Apps Script/Vercel operations were performed.


## Architecture decision and audit continuation — 2026-12-12

The user explicitly confirmed: **Google Edition is the primary/canonical site; Vercel is a read-only reference version.** All feature implementation targets Google Edition `Index.html` and `Code.gs`, backed by the existing Google Drive `library.json`. Do not modify Vercel source, data or Production deployment.

Active boundaries remain strict:
- Work only on `feature/rich-hdrezka-metadata-draft`; do not merge/rebase/cherry-pick into `main` without approval.
- Do not update the live Apps Script deployment, write to Drive, import/restore the library, or run `setupGoogleEdition()`.
- Preserve the existing 425 records and every user-owned/unknown field.

Audit reconciliation from current source:
- A read-only Details modal and fixture-backed tests already exist; earlier handoff wording saying Details was absent is superseded.
- Library output is still a single table, not the approved two-column desktop / one-column mobile card grid.
- The editor still displays the Source/site field; hide it from the UI but preserve legacy `sourceSite` values.
- The two distinct personal statuses `Не вышел` and `Ожидается хорошая озвучка` are not yet implemented in the editor/status model.
- Details is partial relative to the approved layout and interactions.
- System events/snapshots/acknowledgement remain design contracts, not completed runtime behavior.
- Metadata-only enrichment preview is in-memory; no dedicated Drive commit operation exists. Do not reuse `commitHtmlImport` for it.

Next step: complete exact field/editor/rendering contract audit, then implement the responsive card UI on the feature branch with updated tests. Keep all work small and testable; no production action.


## Responsive card UI milestone — 2026-12-12

The first isolated Google Edition UI implementation slice is committed on the active feature branch: the old full-width table was replaced by semantic library cards, two columns on wide screens and one column at widths up to 850px/mobile. Poster/title opens Details; edit and manual-delete controls remain separate. Existing filters, sorting, order and displayed legacy fields remain wired to the same data. No backend, library, Drive, live Apps Script or Vercel resource was changed.

CI workflow #75 / run `48934725175` passed on commit `00ae276830cc45a0c5851832b15b19de5d575e71`; all four jobs passed (fixture safety, metadata parser/merge, merge contract, UI contract). Documentation-only follow-up commits updated project instructions, plan and handoff; they do not alter the tested code.

Next: complete Details layout and interaction gaps, then define and test the personal/system status model before adding status UI. Actual HtmlService visual verification remains pending and must not use Production without separate approval.

## Continuation update — 2026-12-12 evening

### Personal status vs. HDRezka system update
The feature branch now separates the stored personal status from source update signals:
- availableUpdate remains source-owned and is populated from the saved HDRezka continue-list link text.
- hasSystemUpdate(record) returns true for a non-empty availableUpdate or the legacy stored value status === Новые серии.
- The sidebar filter is labelled Оновлення HDRezka; legacy Новые серии remains discoverable but is disabled in the personal-status editor.
- Legacy Новые серии is excluded from personal-status statistics and is not rendered as a personal-status pill.
- On a card with an update, the concise system badge Нові серії occupies the personal-status badge position. The personal status remains stored unchanged and reappears when the system update is absent.
- HTML import no longer emits a status property. New imported records get the existing backend default На потом; existing personal status and notes are preserved by mergeEntries_.
- No migration was run on the 425 existing records.

### Latest branch changes
Latest known feature-branch commit at this handoff: 420efff2457a8b4e9f27a0c5b1b5c7ae269f90e3.
Relevant commits in this continuation:
- 478d0733339cb7f16102380d347ef8aa2ee52504 — separate system update signal from personal status in UI.
- 72d30f3017f08aee5e62cd44e9f493f57a95848 — UI regression assertions.
- 89dbf81f862cdcb30e83bce698e3b83a9bc14b26 — code comment clarifying ownership.
- 0ea253dc9c31d1c4a32a3910bbae7aaae106f084 — system filter heading.
- 279467bf3952559505ff507976efcd290d7a0e7a — merge contract for status preservation and separate update field.
- ca16bac28509b48781a4c664547bbf9925023195 — system badge replaces personal-status badge visually.
- 420efff2457a8b4e9f27a0c5b1b5c7ae269f90e3 — regression test for badge replacement.

### Verification actually performed
- Targeted V8 execution against current Code.gs: existing Просмотрено status and note remain unchanged when incoming source update says Новая серия; availableUpdate is stored separately.
- Targeted V8 execution against current Code.gs: new imported record receives На потом, with availableUpdate retained separately.
- Frontend inline JavaScript, UI test file and merge test file syntax compilation: PASS.
- Card rendering contract: system badge replaces rather than accompanies personal status: PASS.
- HTML scanner edge checks: quoted >, comments, self-closing tags, entity decoding and script raw-text handling: PASS.
- Seven sanitized repository fixtures parsed successfully: Doctor Stone anime, Amziah King film, Doctor Stone relations, Grace of the Gods series relations, Horton cartoon, Kis-Meow cartoon and Returner's Magic TV2. Verified output included IMDb-only ratings, translator lists, franchise parts, season navigation, selected episode and episode schedule where present.
- GitHub Actions run #134 succeeded on 478d073, before the later UI/merge regression test commits. No Actions run was returned for latest commit 420efff; do not claim the full current test suite or CI passed.

### Next steps
1. Run the complete repository Node test suite / GitHub Actions on latest branch head. The GitHub connector in the previous session did not expose a workflow-dispatch action; do not treat source compilation as a substitute for CI.
2. Review the system progress contract in RICH_METADATA_DATA_CONTRACT.md: keep last known user progress separate from source's latest available episode. Do not infer or overwrite progress when source data is missing.
3. Before implementing progress comparisons, confirm exact field semantics from sanitized representative fixtures and the existing Vercel reference. Do not migrate current season / episode fields without evidence.
4. Keep all production boundaries above: no Drive/library.json writes, no Apps Script deployment changes, no setup function, no Vercel Production changes.

## Continuation update — episode position vs. personal watch progress

### Verified field semantics
- Read-only Vercel reference: `BeautyNadolice/hdrezka-tracker`, Production commit `94b32abff2ee15c1e0efbe05bc58a3569e741043`, deployment `dpl_FLmnQTnn4nnZHduZnCJ2Hj9M83KK` (READY). No Vercel files, settings or deployments were changed.
- Vercel `app/api/cron/hdrezka-sync/route.ts` extracts `season` and `episode` from saved-list `.td.info`; `availableUpdate` comes from `a.new-episode` text. `watched` is only a title-level `.watched-row` / `.view.watched` marker, not per-episode watch history.
- Vercel `lib/library-integrity.ts` explicitly refreshes `season`, `episode`, `availableUpdate` and `date` as parser-owned source fields.
- Google `Index.html` `parseSavedHtml()` uses the same saved-list fields. Google `Code.gs` likewise has `season` / `episode` / `totalEpisodes` in `SOURCE_FIELDS`.
- The old Google Details label `Мій прогрес` was therefore misleading for imported HDRezka values. It now labels them `Дані зі списку HDRezka`; a separate `Мій прогрес` section reads only from `userProgress`.

### Branch changes
- `Code.gs`: added `userProgress` to `USER_FIELDS`, explicitly preserving it against source refresh. It remains absent from `SOURCE_FIELDS` and `METADATA_ENRICHMENT_FIELDS`.
- `tests/merge-contract.test.js`: verifies HDRezka episode position can refresh (e.g. episode 5 → 8) while `userProgress` stays at episode 3, and personal status/note remain unchanged.
- `Index.html`: renders source list position and explicit personal progress separately; retains raw source labels without appending duplicate season/episode suffixes.
- `tests/ui-contract.test.js`: asserts the source position label, separate personal progress section, and no duplicate episode suffix.
- `RICH_METADATA_DATA_CONTRACT.md`, `RICH_METADATA_IMPLEMENTATION_PLAN.md`, `tests/TEST_PLAN.md` updated with source evidence and the next implementation gates.
- No migration of the existing 425 records. Read-only inventory found all 425 with status `Смотрю`; legacy season/episode/totalEpisodes were blank on the only record where present and absent on the other 424. No usable personal episode progress was found in those fields.

### CI verification
- CI #141: SUCCESS on `636d5059e53ef12fe3cd6e6e3eac091dd508ce71`.
- CI #142: SUCCESS on `cab98ef31e763e674e721f07c9cc655a942a69ba`.
- CI #143: SUCCESS on `7d48e4f3b28004b698a3f2b7997d427474432fbe`.
- CI #144: SUCCESS on `b2985b0c03d4245307582447b63a2609b65b1be1`.
- CI #145: SUCCESS on `69144ee34cf680763d0376bcdc07e49d85860f5d`.
- CI #146: SUCCESS on `2ae419f0bac67680062737ba180bba672d73d842`; all four steps passed: fixture safety, metadata parser/merge contracts, merge contract and UI contract.
- Latest verified workflow: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49030819780

### Next implementation tasks
1. Add explicit editor controls and validation for `userProgress` (positive integer season and episode); save it only via user edits.
2. Determine a verified source for the latest available episode per season. Do not equate `selectedEpisode` with the latest episode; it is only the selected player row.
3. Keep `totalEpisodes` as legacy/uncategorized until its origin and meaning are verified.
4. Calculate remaining episodes only when the user's position and a complete source episode count are comparable within a verified season.
5. Settle progress-observation health and its repeated-failure threshold before adding uncertainty warnings.
6. Keep `availableUpdate` independent; source refresh must never advance `userProgress` or overwrite personal status.

### Boundaries unchanged
- Work only on `feature/rich-hdrezka-metadata-draft`; no main merge/rebase/cherry-pick.
- No Drive/library.json writes, imports/restores, Apps Script deployment changes, `setupGoogleEdition()`, or Vercel modifications.
- Preserve all existing 425 records and every unknown/personal field.

### Final source snapshot at handoff
- `Code.gs` blob: `0760707c401019fe1268072d94de5572ab0c16a1`.
- `Index.html` blob: `0376cb51b03d5daee62470dc235026ea3dfcda3c`.
- `tests/merge-contract.test.js` blob: `0977031d54affc8ebfa932b6e7ea42b539093ff2`.
- `tests/ui-contract.test.js` blob: `4ca286ffea62703e1d10bafd651904524ac3374f`.
- `RICH_METADATA_DATA_CONTRACT.md` blob: `4f1ab620cf48d7749fb5b40abf328ad053846747`.
- `RICH_METADATA_IMPLEMENTATION_PLAN.md` blob: `92258a87970c6aaa14c3a8fd783d224b5a223fa2`.
- `tests/TEST_PLAN.md` blob: `fa8da59e43a6a627bc94d5280cfc9161e3e0e60e`.
- Backend/frontend JavaScript and both updated test files passed syntax compilation in the final read-back check. Targeted in-memory merge assertions also passed.
- A final docs-only clarification records that `totalEpisodes` is in the legacy source merge allowlist but its semantic origin remains unverified; do not use it as a remaining-episode count without further evidence.

## Continuation update — personal progress editor implemented

### User-facing behavior
- The edit/add modal now has a separate `Мій прогрес` pair: numeric season and watched episode.
- The old top-level season/episode/total fields are labelled as source/catalogue data, not personal watch progress.
- Both personal values must be entered together and must be positive integers. A partial pair is rejected without saving.
- Clearing both inputs explicitly removes `userProgress`.
- Saving writes `{ season, episode, updatedAt }`; `updatedAt` is an ISO timestamp.
- Cards prefer explicit personal progress when present. Without it, HDRezka records show the source list position with an `HDRezka:` prefix.
- New manual records can be created with personal progress; editing existing records can update or clear it.
- Removed `sourceSite` control is no longer accessed by the modal open handler or save handler; legacy `sourceSite` values and unknown fields remain preserved.

### Backend safeguards
- `USER_FIELDS` contains `userProgress`; `SOURCE_FIELDS` and `METADATA_ENRICHMENT_FIELDS` do not.
- `validateEntries_()` rejects malformed userProgress shapes, non-positive/non-integer season or episode, and missing/unparseable timestamps.
- Source merge may refresh the catalogue position but preserves the user's `userProgress`, personal status and notes.
- No auto-progress from selected HDRezka episode, title-level watched flag, source list position or release schedule.

### Latest CI
- CI #153, #154, #155 and #156: SUCCESS.
- CI #157: intermediate test-label assertion failed (`Вручну` vs actual `Вручную`); corrected in the test.
- CI #159: SUCCESS after correction; all four steps passed (fixture safety, metadata parser/merge contracts, merge contract, UI contract).
- Latest verified workflow: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49031301044

### Current source blob SHAs
- `Code.gs`: `9bc27653f8302814e0498e5bc07e4426e8d41cc4`.
- `Index.html`: `9de6134666986a27cd1358b05925a69c6f138d45`.
- `tests/merge-contract.test.js`: `616f22f388f622a03b4943f1f01741ebe9385b70`.
- `tests/ui-contract.test.js`: `be92efe7852e423eacac49bd4dfc799103122efe`.
- `RICH_METADATA_DATA_CONTRACT.md`: `e9ad041acb415589ba668c4b658f7009beecfd65`.
- `RICH_METADATA_IMPLEMENTATION_PLAN.md`: `4a1a80bc39f204e44bf507bf9c3d2c3cf9c949be`.
- `tests/TEST_PLAN.md`: updated after CI #159; latest commit before this handoff append is `2a53f762345318e191e8498e3da8a68725b2205a`.

### Still not implemented
- Source adapter that reliably determines the latest available episode per season.
- Verified meaning of `totalEpisodes` and safe remaining-episode calculation.
- Progress-observation health, consecutive failure threshold and uncertainty warning.
- Any automatic progress advancement. `userProgress` remains explicit user input only.

Production boundaries unchanged: no Drive/library.json write, import/restore, Apps Script deployment, setupGoogleEdition(), or Vercel modification.

## Continuation update — same-season selector count and tri-state availability

### Findings and implementation
- Current branch HEAD before this update was `2df13340ca6e90c543d32299b46cb1bfe192cae9` (confirmed identical to `feature/rich-hdrezka-metadata-draft`).
- `seasonNavigation` exposes episode selector entries. Fixture parser output: Horton S1 1–7 and S2 1–6; Kis-Meow S1 1–31; Returner's Magic S2 1–10.
- Returner's Magic schedule lists S2E11 and S2E12 with future release dates and no `.exists-episode`, while S2E10 is explicitly marked. This is why a missing marker must not be converted into `available:false`.
- `Code.gs`: selected/schedule availability now emits only `available:true` for explicit `.exists-episode`; absent markers remain unknown.
- `Index.html`: cards can show `У списку HDRezka ще N серій` only for explicit personal progress and a complete contiguous episode selector in the same season. No use of `totalEpisodes`, selected player episode or future schedule rows. This is a selector count, not watch state or a status badge.
- The helper suppresses output for invalid/gapped/duplicate sequences, season mismatch, and a schedule-confirmed available episode beyond the selector maximum.

### CI
- CI #162: SUCCESS for parser tri-state tests.
- CI #163: SUCCESS for parser, merge and UI contracts on the card implementation commit.
- CI #164: SUCCESS; all four steps passed, including the selector-summary UI regression. Run: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49033240946

### Still open
- Confirm whether the episode selector has identical semantics across all HDRezka templates and mirrors; current evidence covers series/anime and cartoons in sanitized page-derived fixtures.
- Confirm an explicit negative availability marker if the source has one; none is currently evidenced.
- Do not auto-advance userProgress, infer watched state from the selected episode, or use legacy `totalEpisodes`.
- No Drive writes, library migration, Apps Script deployment, setupGoogleEdition(), or Vercel modifications.

### Final read-back snapshot — 2026-12-12
- Feature branch HEAD confirmed by compare: `82937f7781337af6ab682b0f4b8445c702ab5de9` (identical to `feature/rich-hdrezka-metadata-draft`).
- `Code.gs`: `03b8e406d887ce31205b990ba16d1149459f39d4`.
- `Index.html`: `e554d2842666e141ffe868b95667315a0cdf456a`.
- `tests/metadata-enrichment.test.js`: `1f6d9f18e124000a6a9000e88c13a75f4b92b7df`.
- `tests/merge-contract.test.js`: `616f22f388f622a03b4943f1f01741ebe9385b70`.
- `tests/ui-contract.test.js`: `2072f65543aede5bef5748bd05aefc75f8827593`.
- `RICH_METADATA_DATA_CONTRACT.md`: `4a0a8199562529d6684a49e62dcd96fc58623aaf`.
- `RICH_METADATA_IMPLEMENTATION_PLAN.md`: `4891de682bff0a6d4d1fe1ebebc8aa0a0f2ed1ec`.
- `RICH_METADATA_FIXTURE_FINDINGS.md`: `a525648cf233fc857718dc25168976bb06f63a40`.
- `tests/TEST_PLAN.md`: `8a202877b8579b40b315f0e1dc755915a4af1235`.
- JavaScript syntax compilation passed for backend, inline frontend and parser/merge/UI test files. Parser read-back confirmed four unmarked schedule rows (Horton year-prefixed rows and Returner's S2E11/E12) omit `available`; explicit `.exists-episode` rows retain `available:true`.
- CI #164 passed all four checks on the UI implementation and selector-count regression commit. Subsequent commits were documentation-only.
- No Drive/library write, migration, Apps Script deployment, setupGoogleEdition(), or Vercel modification.
## Latest continuation — selector availability boundary (2026-12-13)

Branch: feature/rich-hdrezka-metadata-draft.

The current branch HEAD before this docs-only follow-up was ac0e76c8e5c6026345fb17884e633cc28f4b0193 (test commit). The branch was re-read before changes; no main/Vercel/Drive/Apps Script deployment actions occurred.

### Cross-template finding
- Horton and Kis-Meow cartoon fixtures plus Returner's Magic TV2 anime fixture show that .b-simple_episode__item represents selector/navigation entries, not reliable proof of playback/availability.
- Many selector items have data-cdn_quality="null" and data-cdn_url="null"; even selected entries can show a quality label while CDN URL remains null.
- Separate schedule rows use .exists-episode for explicit positive availability. Returner's Magic S2E11/E12 are future-dated and unmarked; they remain unknown, not false.
- Therefore selector counts are only displayable as “У списку HDRezka ще N серій”. They must not trigger system “Нові серії”.
- No new availability derivation has been implemented. To derive system updates safely, next inspect complete saved-list and schedule/player observations across representative series/anime/cartoon templates; define complete-snapshot and observation-health rules, and separately handle new-season transitions.

### Regression test
Commit ac0e76c8e5c6026345fb17884e633cc28f4b0193 adds assertions that Horton, Kis-Meow and Returner's Magic selector entries do not emit available or playable. GitHub Actions run #167 (49047652436) was observed in progress; check its final conclusion before calling the commit verified.

### Boundaries remain unchanged
No merge/rebase/cherry-pick, no Drive/library.json write, no Apps Script deployment or setupGoogleEdition(), no import/restore, no Vercel Production changes. Preserve all 425 records and all user-owned/unknown fields.
## Latest continuation — ordinary series capture (2026-12-13)

User supplied a ZIP containing a browser-saved HTML page for “Бажа”, ordinary live-action series, HDRezka ID 93144: `https://hdrezka-home.tv/series/comedy/93144-bazha-2022.html`.

Observed source evidence:
- Selector tabs S1/S2/S3 with 12/12/10 episode entries (34 total).
- Schedule has 34 episode rows in the saved page; all 34 carry explicit `.exists-episode` markers.
- Every selector season/episode identity matches an explicitly marked schedule row in this capture.
- Active selector state is S1E1; schedule `current-episode` row is S3E10. Thus active selector and schedule-current are separate signals.
- Active S1E1 selector item has quality 480p but CDN URL null; it does not prove playback.
- Account-specific watch-action controls/IDs were not used.

Code/test changes:
- Code.gs comment corrected: the `current-episode` schedule row is a source schedule marker and can differ from active selector; it is not evidence of personal watch progress or player playback.
- `tests/metadata-enrichment.test.js` now has capture-derived ordinary-series markup regression coverage: three seasons, 34 positive schedule rows, no `available`/`playable` on selector entries, and the S1E1 vs S3E10 mismatch.
- Test commit: `da768e375652a739b7945d0c4a556c7493665964`; Code.gs comment commit: `0fbcdd2672329379acb352367846c9a053de3605`.
- CI run for these commits was not yet visible when this handoff note was written. Verify before calling them green.

Interpretation remains conservative: this is one ordinary-series template capture. The selector count does not itself become availability; explicit `.exists-episode` on each schedule row is the positive signal. The page is internally consistent for the 34 rows present, but does not prove a complete future schedule or universal template behavior. No system update derivation has been implemented.
### CI verification correction
- CI #168 passed all four steps for the Code.gs comment clarification (`0fbcdd2672329379acb352367846c9a053de3605`).
- Initial capture-derived test commit `da768e375652a739b7945d0c4a556c7493665964` failed in CI #169 because the synthetic markup used a bare canonical link; the parser contract reads `og:url` or `itemprop=url` metadata. This was a test-fixture omission, not a parser runtime failure.
- Corrected test commit `232cfa294260e01ab3c78de93e69a7039d744751` supplies the source-style `og:url`; CI #170 passed all four steps: Fixture safety, Metadata parser and merge contracts, Merge contract, UI contract.
- CI #170: `https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49048756738`.
- The latest branch HEAD before this handoff documentation update was `db33e662386e51450274a55b59ba7d3df3309eec`.

## Operational update levels — 2026-12-17 (persistent project decision)

This staged roadmap is a durable project rule. Keep it in handoffs and progress updates so later chats do not restart the architecture discussion or confuse extension releases with project stages.

### Architecture baseline (do not reinterpret)
- Google Edition is the canonical application: the existing single Apps Script project, existing Web App deployment identity/URL, existing Google Drive `library.json`, and existing Google Sheets operation logs.
- Vercel is read-only visual/behavioral reference only. Do not treat it as the active metadata backend and do not modify its source, data, settings, or Production deployment.
- The existing production Drive library is the source of truth. Never replace it with a scratch queue, test dataset, or newly created parallel library.
- Brave Stage 5D is a temporary acquisition/test mechanism. Its queue and captured metadata stay in `chrome.storage.local`; no Google Drive access is used during collection.
- Do not create a second Apps Script project, deployment, Drive library, or parallel Google environment.
- Extension version numbers (for example 1.6.4) are not the same as Google Edition source version (0.1.8-dev) or roadmap stage numbers.

### Ordered update levels / delivery gates

1. **Level A — Local acquisition (current Stage 5D / Brave extension).**
   - Collect only public, allowlisted title metadata from the user's normal browser session.
   - Keep queue, progress, errors, timing and HTML diagnostic report local.
   - Never read/export cookies, Secret, session tokens, personal viewing status/progress, notes, ratings, or personal list row identifiers.
   - Do not write to Google Drive during this level.

2. **Level B — Full queue validation (current 426-record audit).**
   - Finish the current 426-item queue and retain the generated HTML report.
   - Reconcile attempted, successfully captured, pending, duplicate, skipped and failed counts against actual saved records; a displayed “N/N” is not proof unless N new results are confirmed persisted.
   - Check titleId/canonical URL identity, metadata completeness, schedule extraction, per-item timing and errors.
   - Preserve the queue and reports until the audit is reviewed. Do not clear or rebuild the queue merely to fix a counter.

3. **Level C — Google-side preview/transfer design.**
   - Reuse the existing Google Edition `Code.gs` / `Index.html` and existing Apps Script deployment identity.
   - Transfer only normalized allowlisted metadata plus stable title identity and canonical URL; never send raw account-bearing HTML or browser credentials.
   - Preview matching by stable HDRezka titleId first; exact canonical URL only as the documented fallback when ID is absent. No fuzzy title matching, no appends, and no user-field changes.
   - Keep this read-only until the user explicitly approves a separate write stage.

4. **Level D — Controlled metadata commit to the existing Drive library.**
   - Only after preview review and explicit user approval.
   - Require metadata field allowlist, omission of unknown/blank fields (including empty arrays), backup, ScriptLock, optimistic concurrency/fresh re-read, idempotency, write, full read-back comparison and audit log.
   - Preserve personal statuses, progress, notes, ratings, favorites, selected dubbing, order, stable local IDs, unknown fields and all existing records.
   - Never run `setupGoogleEdition()` or create replacement resources.

5. **Level E — Google-hosted scheduled acquisition (future target; not implemented/verified).**
   - Goal: scheduled work without the user's PC or Brave being open, using only existing/free Google services where technically and policy-compliant.
   - First prove a permitted server-side acquisition route. The documented direct Apps Script `UrlFetchApp` attempt encountered Anubis/CAPTCHA; do not bypass anti-bot controls, scrape cookies, or pretend Apps Script can render an authenticated browser page.
   - If public metadata cannot be fetched reliably from Apps Script, keep browser-assisted acquisition as the compliant source and design a safe transfer; do not promise PC-off automation until a real Google-hosted path is tested.
   - Respect Apps Script quotas/runtime limits; use resumable batches, checkpoints, logs and reports.

6. **Level F — Ongoing scheduled maintenance (future, after Level E).**
   - Only after a Google-hosted collector is proven: scheduled incremental checks, change detection, retries, audit reports and safe metadata-only updates.
   - Keep the existing Google Edition and canonical Drive library; no Vercel dependency and no parallel data store.

### Current position and next action
- Current active position: **Level A completed for the current run only when its report confirms persisted results; Level B in progress for the 426-item audit.**
- The user reported a live run reaching 221/426 with 205 pending and 0 errors; do not treat that as final completion. Wait for the final HTML report and reconcile it.
- After Level B is audited, proceed to Level C design. Do not jump directly to scheduled cloud acquisition or production writes.
- Carry these levels forward verbatim or update their status in every future handoff. Never silently reorder, skip, or redefine the gates.


## Current handoff update — 2026-12-17 13:15 CET

The earlier 221/426 status above is historical and is superseded by the final Stage 5D reports:
- Main report: 421 records.
- Initial test report: 5 records.
- Combined queue: 426 records; Level A collection is complete for this run.

Level B is still in progress. Main-report field coverage: titleId 421/421, URL 421/421, poster 421/421 (one generic placeholder), episodeSchedule 421/421 (146 empty arrays), description 420/421, genres 420/421, IMDb rating 419/421, duration 417/421, translators 391/421. All five test records contain translators and duration.

Critical blocked record: row 265 / titleId 47809, expected title “Ракшаса: Улица демонов [ТВ-2]”; JSON contains generic SEO title and generic share.jpg poster, with no description, genres, IMDb rating, duration or translators. Do not import it before recapture.

Missing-translator titleIds (30): 27200, 1824, 85158, 18043, 72752, 80673, 82298, 25833, 80575, 82111, 82657, 82802, 51401, 2413, 80811, 65772, 13740, 80354, 80361, 47809, 16954, 77054, 76329, 38653, 75010, 36844, 80312, 43642, 39290, 12235.

Missing-duration titleIds (4): 1824, 54260, 78048, 47809. The first three require source verification. titleId 82111 (Кис Мяу) also lacks IMDb rating. The reports contain normalized JSON only, so absent source data cannot yet be distinguished from parser omissions. There are 32 unique source pages to recheck (30 translator omissions plus duration-only 54260 and 78048); include 82111 in the same pass.

Four successful slow rows: 133 (30.38 s), 376 (30.87 s), 391 (30.91 s), 393 (30.76 s). 146 empty episodeSchedule arrays need content-type-aware interpretation, not blanket failure classification.

Level C baseline inspected, not implemented: current Code.gs SHA c130bf8a0b99c4aa8fdc01fd73b48bd449ebb4de; Index.html SHA 161ec1140ef07ea668469b940ca572213ed57453. Existing preview accepts one raw HTML page and matches via legacy rezkaId / exact URL; it is not suitable for the 426 JSON queue. The next design must accept normalized JSON only, match titleId first and exact URL only as fallback, never fuzzy-match or append, and remain read-only. Transform Stage 5D episodeSchedule fields into the Google Edition contract. The older `rezkaId`-first wording in `RICH_METADATA_DATA_CONTRACT.md` has been reconciled in commit `f72835255651511831294d74edbc34f6b0055648`: Stage 5D metadata preview uses transient `titleId` first, leaves legacy `rezkaId` and local `id` unchanged, and does not alter the legacy saved-library import path.

No code, deployment, Production, Vercel, Drive library or library.json was changed. Do not run setupGoogleEdition(). Next: obtain sanitized source HTML or a targeted Brave recheck report for affected IDs, complete Level B, then proceed to Level C.
