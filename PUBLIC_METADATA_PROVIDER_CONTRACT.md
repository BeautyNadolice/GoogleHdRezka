# HDRezka Tracker — Public Metadata Provider Contract

Status: architecture/design only. No runtime code, personal data, Drive files, Apps Script deployment, or Vercel environment is changed by this document.

Updated: 2026-12-13
Target: Google Edition
Working branch: feature/rich-hdrezka-metadata-draft

## 1. Goal and separation

Public release information and the user's personal viewing data are independent domains.

- **Public Catalog** describes a title as shown to an ordinary, unauthenticated visitor: seasons, episode schedule, release dates, explicit availability markers, release state and ordinary title metadata.
- **Personal Library** describes the user's relationship with that title: personal status, personal season/episode progress, notes, ratings, favorites and viewing history.
- **Update Detector** is a read-only comparison of a public observation with explicit personal progress. It may produce a derived notification; it must never write personal progress or overwrite personal status.

The public provider must not need the user's HDRezka login, saved-library page, cookies, account identifiers, watch-action controls or player session. Public observations must not contain those values.

## 2. Target logical architecture

1. **Personal Library** retains stable local record identity and the user's fields.
2. **Public Metadata Provider** obtains an unauthenticated title-page observation using a permitted source adapter.
3. **Public Observation Store** retains the latest accepted public snapshot and observation diagnostics separately from personal fields.
4. **Update Detector** compares the latest usable public snapshot with explicit `userProgress`.
5. **UI read model** joins the personal record and public snapshot by exact HDRezka ID (preferred) or exact approved canonical URL (fallback only where the ID is absent).

The long-term target is a separate public-observation store, not a second copy of personal data. Existing source metadata already present in `library.json` remains backward-compatible during transition. Do not migrate, delete or rewrite existing fields as part of this design.

## 3. Provider interface

A provider returns one normalized observation per exact title identity. Suggested interface:

```javascript
{
  provider: "hdrezka-public-page",
  captureMode: "anonymous-http" | "user-initiated-browser",
  requestedUrl: "https://approved-host/...",
  canonicalUrl: "https://approved-host/...",
  rezkaId: "93144",
  checkedAt: "2026-12-13T00:00:00.000Z",
  outcome: "complete" | "partial" | "failed",
  parserVersion: "1",
  title: "Title",
  releaseState: null,
  seasons: [
    {
      seasonNumber: 1,
      episodes: [
        {
          episodeNumber: 1,
          releaseDate: null,
          availability: "available" | "unknown"
        }
      ]
    }
  ],
  diagnostics: {
    scheduleTablesSeen: 1,
    scheduleRowsParsed: 12,
    warnings: []
  }
}
```

This is a contract example, not a claim that every field is currently parsed or that a capture can already be classified complete. Unknown values are omitted or represented as unknown; never coerce absence to false, zero, an empty array, or a guessed date. A normalized production schema may use the existing `episodeSchedule` shape, but it must preserve the observation envelope and provenance.

## 4. Source adapter policy

### Adapter A — anonymous HTTP fetch

- May be evaluated only against public, unauthenticated pages and only where access is permitted by the relevant site's rules.
- Must use ordinary requests and respect server responses, rate limits and access controls.
- A protection page, CAPTCHA, login wall, HTTP error, redirect to an unapproved host or unexpected response is a failed/partial observation, not a reason to retry through another identity or disguise the request.
- No proxy rotation, CAPTCHA solving, cookie reuse, browser fingerprint spoofing, private API probing or anti-bot circumvention.

### Adapter B — user-initiated browser capture

- Candidate fallback when the user can already view a public page in an ordinary browser without signing in.
- Capture begins only after an explicit user action on the title page (for example, a deliberate extension command).
- Read only the visible public document structure needed for the title identity, season navigation and public schedule.
- Do not read cookies, local/session storage, account IDs, watch-state controls, player payloads, private API responses or authentication headers.
- Do not send the full raw HTML to Apps Script, Drive, GitHub or logs. Send only a bounded, normalized, allowlisted public observation.
- Do not run background page visits or silently crawl the user's saved library.
- This adapter is not enabled until the site's applicable terms/policies and technical behavior have been checked. User initiation does not itself override site restrictions.

If neither adapter is permitted or reliably available, the provider remains manual/import-only. Do not bypass a block.

## 5. Identity and host validation

- Require an exact approved HDRezka canonical URL and a stable `rezkaId` when present.
- Verify that the canonical URL resolves to the same ID as the requested personal record.
- Use exact canonical URL as a fallback only when a stable ID is genuinely absent.
- No fuzzy title matching, guessed mirror equivalence, search-result identity substitution or cross-domain redirect acceptance.
- Maintain an explicit host allowlist. Do not accept arbitrary URLs from page markup or user-supplied records as fetch targets.
- A mismatch is `failed` and must not update the stored public snapshot.

## 6. Availability and release semantics

- A schedule row is positive evidence only when the exact row contains the already-verified explicit `.exists-episode` marker.
- Missing marker means `unknown`, not unavailable.
- Season/episode selector membership, selector length, highest selector number, selected selector item, `selectedEpisode`, `totalEpisodes`, quality labels and CDN attributes are not availability evidence.
- Keep scheduled/future dates distinct from available episodes.
- Normalize only unambiguous positive integer season and episode identities. Year-prefixed specials without a verified season remain non-comparable.
- Deduplicate exact season/episode identities. Conflicting duplicates make that identity ambiguous.
- A new season is established by an explicit available schedule row in a higher season, not by selector tab count alone.

## 7. Completeness and observation outcomes

### complete

May be assigned only when all of the following hold:
- The adapter knows it received/captured the full intended public document, not a challenge, login or truncated response.
- The canonical identity and expected page template are validated.
- Every schedule table/block in the captured document was traversed.
- Every relevant schedule row is normalized to an exact season/episode identity or explicitly classified as non-comparable.
- No truncation, unresolved loading placeholder, parser anomaly, conflicting identity or unhandled structure remains.
- The adapter has a defensible completeness signal for this capture mode.

A selector/schedule count match is supporting evidence, not by itself a completeness guarantee. Hidden rows already present in the DOM must be included. A page's local “show more” visibility control is not remote pagination if the rows are already present; do not assume either behavior without inspecting the captured page.

### partial

Some valid positive facts were captured, but the whole observation cannot safely support absence conclusions. A partial observation may add a positive exact available episode, but it may not clear a prior update or claim there are no new episodes.

### failed

No trustworthy observation was obtained (blocked, challenge, identity mismatch, network error, unsupported page, parser failure, etc.). Preserve the last successful snapshot unchanged.

Never replace a previous good snapshot with an empty/failed/partial result. Record diagnostics separately.

## 8. Update Detector contract

Input:
- latest accepted public observation;
- its outcome and freshness;
- exact personal record identity;
- explicit valid `userProgress`;
- personal status.

Rules:
- No explicit `userProgress` means no progress-based inference.
- Same season: an exact available row with episode number greater than the recorded personal episode is a positive update.
- Newer season: an exact available row in a strictly higher season is a separate continuation signal. Season numbers need not be consecutive.
- Older seasons and same-season episodes at/below progress do not trigger.
- For personal status `Просмотрено`, suppress same-season progress-based signals; a verified higher-season continuation may still be shown separately.
- A positive exact row may be shown from a partial observation. A partial or failed observation cannot establish “no updates” or clear an earlier signal.
- Only a fresh, complete, trustworthy observation with no qualifying available row may clear a derived progress-based signal.
- Existing `availableUpdate` and legacy `status === "Новые серии"` remain backward-compatible independent signals until a separately approved migration.
- Never alter `userProgress`, personal `status`, notes, ratings, favorites or history.

## 9. Freshness and scheduling

No check interval is fixed by this contract. First measure ordinary public-page response behavior, permitted request frequency and expected release cadence. Then choose a conservative per-title schedule with:
- per-host rate limiting and jitter;
- no overlapping checks for the same title;
- bounded retries only for transient network failures;
- no retry loop for access-denied/challenge/login responses;
- a maximum observation age after which the UI says “last checked …” or “status unknown”, not “no new episodes”.

A later automation must have a user-visible pause/disable control and must not fetch every library title at high frequency. Prefer checking active/followed titles more often only if the user explicitly configures that behavior.

## 10. Storage and merge boundaries

- Public observations belong in a logically separate store keyed by exact source identity.
- Personal Library remains the authority for user-owned fields and local IDs.
- The UI joins the two domains at read time; derived update state is not written into personal status.
- During migration, existing source metadata in `library.json` remains untouched and readable. Do not bulk-move, delete or overwrite it without a separate approved migration plan, backup and read-back verification.
- Observation writes must use an allowlist and optimistic concurrency. Failed observations never erase the last good public snapshot.
- Never store raw page HTML, cookies, session identifiers, account-specific controls, player payloads or private response headers.

## 11. Diagnostics and health

Keep a bounded per-title observation history or counters:
- last attempted time and outcome;
- last successful complete observation time;
- capture mode and parser version;
- bounded diagnostic code;
- consecutive partial/failed count.

After three consecutive partial/failed attempts, the UI may show a secondary “Статус перевірки неясний” warning while retaining the last known public data. A later complete observation resets the counter. This warning is about data freshness, not the user's viewing progress.

## 12. Fixture and acceptance plan

Before enabling an adapter or detector:
1. Re-run sanitized fixtures for ordinary series (Bazha, Klinika), anime (Doctor Stone TV-4) and cartoon templates already documented in the repository.
2. Add a public, unauthenticated browser capture fixture for at least one currently airing title and one completed title, if permitted.
3. Test future scheduled rows without `.exists-episode`, hidden schedule rows, local reveal controls, duplicate rows, missing season identity and page truncation.
4. Test challenge/login/error pages as `failed`, never as empty complete schedules.
5. Test identity mismatch and unapproved host redirects.
6. Test same-season updates, newer-season updates, watched-title exception, no progress, partial observations and stale observations.
7. Assert all personal fields and unknown fields remain byte-for-byte unchanged through public observation refresh and read-model joining.
8. Keep tests read-only; do not touch the live 425-record library or production Apps Script deployment.

## 13. Implementation gates

This document does not authorize implementation, live fetching, extension permission changes, scheduled jobs, Drive writes, library migration, Apps Script deployment or production changes.

Proceed in this order:
1. Confirm the relevant site's current terms/policy for automated access and the exact public mirror/domain used.
2. Test whether a plain unauthenticated public page is accessible through a permitted adapter without bypassing a block.
3. Validate capture completeness and parser coverage with sanitized fixtures.
4. Implement provider and observation store on the feature branch only.
5. Add preview-only UI and tests.
6. Obtain explicit approval before any live personal-data write, Drive change, production deployment or scheduled automation.

## 14. Existing Brave → Google bridge is not a public-metadata receiver

A separate Library artifact named `BraveSync-Google-Apps-Script-v1.5.0.gs` was inspected on 2026-12-13. Its `doPost` handler authenticates a shared token and exposes:
- `ping`, which returns the Google Edition app version;
- `preview`, which passes `records` to the existing `previewHtmlImport()`;
- `sync`, which passes `records` to the existing `commitHtmlImport()`.

This bridge is a receiver for the existing saved-library HTML-import record format. In particular, its `sync` action invokes the library import commit path. It is **not** an observation API for public title-page metadata and must not be reused to submit schedule observations, episode availability, or metadata patches. Doing so would mix the public catalog with the personal library import workflow.

The current tracked Google Edition `Code.gs` on `feature/rich-hdrezka-metadata-draft` was re-fetched during this review (blob `5e594910e8a35cb9c061167c23c33817989255cc`):
- it contains `previewHtmlImport()` and `commitHtmlImport()`;
- it has no `doPost()` HTTP receiver;
- it contains no `UrlFetchApp` page-acquisition path.

Therefore the separate v1.5.0 bridge file is not integrated into the tracked feature-branch source. Its presence in Library does not prove that the Apps Script project has been updated or deployed with it.

A Library ZIP named `HDRezka-Tracker-Sync-v1.5.1-Direct-Google-Posters.zip` is present, but its raw archive bytes were not available for inspection in this review. Its filename is not sufficient evidence of its manifest permissions, exact payload, endpoint, or runtime behavior. Do not infer that it supports public title-page capture from the name alone.

**Required separation for future work:**
1. Keep the v1.5.0 bridge and its `previewHtmlImport/commitHtmlImport` actions limited to the existing personal-library import contract.
2. If a browser-assisted public metadata adapter is permitted and later approved, give it a distinct, narrowly scoped observation-preview receiver and schema. It must accept only normalized public title-page fields and schedule rows; it must reject cookies, session/account fields, player payloads and arbitrary raw HTML.
3. Public observation commits, if ever approved, must target the separate public-observation store—not `library.json` and not `commitHtmlImport()`.
4. Keep preview, user approval, storage writes and Apps Script deployment as separate gates.

This section records a source review only. No extension ZIP was modified or installed; no Apps Script source, Script Properties, Drive data, library records or deployment was changed.

## 15. Public policy check — automation permission remains unverified

A public web review on 2026-12-13 found an HDrezka-branded rules page at `rezka.moi/rules/` (also surfaced on `rezka.fi/rules/`). The published text says that bots, downloaders, parsers and scraping are prohibited, and also restricts third-party apps/clients/services in the described account contexts. The rules page says it may be changed without notice.

**Scope limitation:** these rules pages are not hosted on `hdrezka-home.tv`. This review did not establish that the operator of `hdrezka-home.tv` is the same legal entity, that the rules are incorporated by reference, or that those terms govern anonymous access to public title pages on that mirror. Do not silently transfer the terms from one domain/operator to another as a legal conclusion.

However, no affirmative permission for automated collection from `hdrezka-home.tv` was found either. A third-party site report describes an Anubis proof-of-work gate on that host; that is evidence of an access-control mechanism, not permission to bypass it.

**Engineering decision for now:**
1. Do not build scheduled crawling, automated polling, request replay, anti-bot workarounds, or a browser extension that programmatically harvests title-page DOM until the applicable operator terms/permission are clarified.
2. Do not treat “anonymous/public page” or “user clicks the extension button” as automatic permission for scraping.
3. Continue only with offline parser work on user-supplied saved public-page fixtures, sanitizing them before tests and never committing raw account/session material.
4. Keep the provider interface and observation semantics as a design contract; do not activate a live acquisition adapter.
5. Revisit acquisition only with clear permission or a source explicitly offering an API/feed for this use.

This is a conservative engineering gate, not a legal determination about the mirror. Sources reviewed: `https://rezka.moi/rules/`, `https://rezka.fi/rules/`, and a third-party technical report on `hdrezka-home.tv` describing its Anubis gate.

## 16. Pure progress comparison helper implemented (offline only)

- Added `derivePublicProgressUpdate_(record, observation)` in `Code.gs` as a pure function. It accepts a normalized observation object and explicit `userProgress`; it performs no network access, scheduling, persistence or record mutation.
- It recognizes exact positive available rows for same-season episodes beyond progress and for any strictly newer season. Same-season signals are suppressed for personal status `Просмотрено`; newer-season continuation remains separate.
- Missing explicit progress, failed observations, partial observations without a positive row, and conflicting duplicate availability rows remain `unknown`; a complete observation with no qualifying positive row can return `none`.
- Regression coverage was added for positive same-season/new-season rows, gaps between season numbers, unknown selector-like rows, partial/failed outcomes, missing progress, watched-title handling and duplicate conflicts.
- The helper is not called by the UI, has no acquisition source, and does not change `availableUpdate`, personal status, progress, Drive, Sheets or the library. It is an offline-tested comparison primitive only.
- CI run #176 passed all four checks: Fixture safety, Metadata parser and merge contracts, Merge contract, UI contract. Run: https://github.com/BeautyNadolice/GoogleHdRezka/actions/runs/49062544449.

This implementation does not lift the policy gate in section 15 and does not authorize live collection or deployment.
