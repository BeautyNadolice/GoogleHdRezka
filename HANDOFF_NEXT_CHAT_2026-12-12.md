# HDRezka Tracker — handoff for next chat
Updated: 2026-12-12
Repository: BeautyNadolice/GoogleHdRezka
Working branch: feature/rich-hdrezka-metadata-draft
Google Edition version: 0.1.8-dev

## User request
Continue the HDRezka Tracker Google Edition rich-metadata work. When this stage is complete, prepare a handover to a new ChatGPT chat. The user prefers concise, direct progress in Russian/Polish and often says “dalej”.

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

## Current feature branch
Latest relevant commits:
- 40927bac22eb42a8e65e07852e483183addf02ed — fix Node VM deepStrictEqual cross-context comparisons.
- 2e54a4b04f5d10d5cb1bda12aa841f125d98426b — parse verified description and releaseState.
- b0aae0079e034917de09178f81c896f7dc3e1118 — tests for description and releaseState.
- 9a5378fa1ac3b8ef0337b09135c9760bbb3f1dbd — draft parser for translators, popularity and franchise.
- 77465227ef7b9d53a32631914c99fd93b2cc65f5 — synthetic tests for translators, popularity and franchise.
Earlier successful CI run #9, #10, #11. New runs for parser/test commits were queued at handoff time; must inspect Actions before claiming success.

## Parser state
parseHdrezkaMetadataHtml_ in Code.gs now handles:
- Title/original title, canonical URL on allowlisted hosts, poster, IMDb score only.
- Release date/year, country, genres, quality, age, duration.
- Full schema description with Open Graph fallback.
- Explicit release state text.
- Translators draft: #translators-list / .b-translator__item; translator ID, visible name, explicit Premium marker, active flag, language from image title/alt.
- Popularity draft: span.b-rgstats__help[title], rows .b-rgstats__list_item, title/name, count percentage; stores percentage and source rank only.
- Franchise draft: a.b-post__franchise_link_title and .b-post__partcontent_item; title, year, source order, current flag, approved part URL when present.
- It intentionally ignores franchise .td.rating (Kinopoisk).
- It does not derive record identity from title or page URL; expectedRezkaId may be passed from an already matched record.
- Regex parser is conservative, not a general HTML parser; no claim of universal page template coverage.
- It does not extract trailer URL; .show-trailer[data-id] is an action, not direct YouTube URL.
- IMDb selector verified on two fixture families only. Series/cartoon template coverage remains unverified.

## Immediate next tasks
1. Inspect latest GitHub Actions runs for commits 9a5378f and 7746522. Read job logs if failed. Do not claim tests pass until conclusion=success.
2. Review Code.gs parser code for any logic defects:
   - translator container #translators-list may be a div; parser now has generic id helper.
   - .b-translator__item may be div; explicit Premium marker can be nested.
   - popularity tooltip title contains encoded HTML; parse percent from .count, never counts.
   - franchise row current class and data-url need test; current row may have no anchor.
   - check helper extraction behavior with nested same-tag elements.
3. Add sanitized real-fragment tests from Doctor Stone and Amzia King captures if accessible. Do not commit full HTML.
4. Update contract/findings/implementation plan after validated results.
5. Prepare a final handoff note for the next chat and tell user which file/commit to use.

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
