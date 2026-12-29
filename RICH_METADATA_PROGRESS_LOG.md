# HDRezka Tracker — Google Edition / Rich Metadata Handoff

Last updated: 2026-12-17
Active branch: `feature/rich-hdrezka-metadata-draft`
Current code HEAD after Stage 1: `5a8770ef95fc4e1b216057c3c5605601dccbba9d`

## Safety boundary
- Work only in the feature branch until the complete staged implementation and user review are finished.
- Do not modify `main`, deploy Apps Script, write to the user's Drive library, or update the Brave extension without a separate explicit go-ahead.
- The production library currently contains 425 records. Its existing list import is a separate workflow and must remain unchanged.
- Do not change legacy `rezkaId`; it identifies the personal-list row, not necessarily the actual HDRezka title page.
- IMDb only. Never collect Kinopoisk or World Art. Never collect cookies, credentials, or account/session data.

## Stage checklist
- [x] Stage 1 — add a separate read-only metadata preview path and UI for one saved title-page HTML file.
- [ ] Stage 2 — implement browser-assisted page acquisition through Brave and safe allowlisted payload delivery.
- [x] Stage 3A — prepare and verify an isolated local test copy of Brave 1.5.7; keep original ZIP immutable.
- [ ] Stage 3B — implement and test the explicit identity model (`entryId`, `titleId`, canonical `url`) without changing legacy `rezkaId`.
- [ ] Stage 4 — implement preview for batches and resumable outcomes across the existing library.
- [ ] Stage 5 — implement a dedicated metadata-only commit with backup, lock, concurrency check, field allowlist, read-back verification and idempotency.
- [ ] Stage 6 — test in an isolated Apps Script/Brave environment with user participation, then prepare a reviewed transfer to the original project.

## Stage 1 implementation
- `Code.gs`: `previewMetadataHtmlEnrichment(html)` parses one saved title-page HTML (max 1.5 MB), validates canonical HDRezka URL, removes `id` and `rezkaId` from the patch, reads the current library and calls `previewMetadataEnrichment_()`. It returns only a compact preview. It does not write or return a replacement library array.
- `Index.html`: separate “Метадані · перевірка” toolbar action and modal; accepts one saved HTML page and displays match result and changed fields. No commit button.
- `tests/metadata-preview-entrypoint.test.js`: exact-URL match, unmatched manual record, no identity overwrite, no append, missing canonical URL and oversized HTML cases.
- Workflow includes the new test.
- Existing `/continue/` list import (`previewHtmlImport` / `commitHtmlImport`) remains separate.

## Verification
- GitHub Actions run #194, commit `5a8770ef95fc4e1b216057c3c5605601dccbba9d`: SUCCESS.
- Passed: fixture safety; metadata parser and merge contracts; read-only metadata HTML preview endpoint; merge contract; UI contract.
- This validates source and isolated Node tests only. It does not prove a deployed Apps Script or Brave extension integration.

## Next action
Begin Stage 2: design and implement browser-assisted acquisition in the extension branch/source. Inspect current extension version 1.5.7 files before editing. Preserve current `/continue/` list-sync behavior. Add a separate capture action/queue for title pages; send only normalized allowlisted metadata and stable page URL/titleId, never cookies or raw full-page HTML to Google. Add tests before any manual installation.

## Key project documents
- `RICH_METADATA_IMPLEMENTATION_PLAN.md`
- `RICH_METADATA_DATA_CONTRACT.md`
- `RICH_METADATA_FIXTURE_FINDINGS.md`
- `RICH_METADATA_PROGRESS_LOG.md` (this handoff)

## Stage 2 — Brave capture audit (2026-12-17)

**Status: audit completed; implementation BLOCKED. No extension files or production systems were changed.**

- Re-opened and inspected the exact user-provided Brave extension ZIP v1.5.7. Confirmed Manifest V3, popup-only injection, no background worker/content script, `/continue/`-only scan, existing list-only payload, and no title-page metadata queue/capture.
- Confirmed the legacy `rezkaId` is the personal-list row ID and must not be repurposed as the title-page ID.
- Identified that the current manifest does not declare separate title-page host access beyond `hdrezka-home.tv`; actual mirror/domain behavior must be confirmed before changing permissions.
- Identified an API contract mismatch to resolve: Stage 1's saved-HTML preview accepts raw HTML for local parser validation, whereas the intended Brave transport must send only normalized allowlisted metadata patches. A separate metadata-preview API action is required.
- Searched the linked GitHub workspace. Available repositories are `GoogleHdRezka`, `hdrezka-tracker` (Vercel), and `Uslugikosmetyczni`; no dedicated extension source repository was found. To preserve project separation, extension files were not copied into either Google Edition or Vercel repository.
- Created `BRAVE_METADATA_CAPTURE_SPEC.md` with the verified architecture, safe acquisition workflow, API changes, narrow permissions, acceptance criteria and blockers.

**What is needed to continue Stage 2 implementation:** identify the GitHub repository that owns the Brave extension source, or explicitly authorize creating a separate extension repository from the v1.5.7 ZIP. Until then, no extension code or permissions should be changed.


## Stage 3A — isolated Brave test copy (2026-12-17)

**Status: PASS.** The user chose not to create a separate GitHub repository. The original ZIP 1.5.7 remains the immutable baseline; all future extension edits must be made only in the separate local test-copy folder.

- Baseline ZIP SHA-256: `fd0dc50e35da26c2bb1927fc03f6cfbc31006ee8e4a173b1deca93645deb8891`.
- Baseline extracted folder: `/mnt/data/hdrezka-audit/ext157/HDRezka-Tracker-Sync-v1.5.7-Preview-Order-Fix/`.
- Test-copy folder: `/mnt/data/hdrezka-audit/ext157/HDRezka-Tracker-Sync-v1.5.7-TEST-COPY/`.
- Runtime re-check: both folders exist; test copy contains 8 files. Earlier byte-for-byte comparison passed for all 8 files.
- No extension source, manifest permission, installed extension, Apps Script deployment, or Drive library was changed.

## Domain observation supplied by user (2026-12-17)

The user opened a title page in Brave and supplied the address-bar URL after load:
`https://hdrezka-home.tv/films/comedy/93576-chelovek-s-meshkom-2026.html`

Confirmed for this observed page:
- scheme: HTTPS
- hostname: `hdrezka-home.tv`
- category path: `/films/comedy/`
- title-page numeric ID: `93576`

This hostname is already covered by the extension's existing `https://hdrezka-home.tv/*` host permission. No additional host permission is justified by this sample. This does not prove that all title URLs/mirrors use the same host. The address-bar URL is user-supplied evidence, not an independent redirect-chain trace.

**Next safe check:** inspect the saved HTML fixture for canonical URL and stable title-page markers, then compare with one more ordinary user-visible title-page navigation. Do not fetch through Apps Script or broaden permissions at this point.


## Two-domain requirement clarified by user (2026-12-17)

The user clarified that the HDRezka workflow uses two domains: `hdrezka-home.tv` and `rezka.ag`. Both must remain in scope for the Brave capture design. The supplied address-bar example confirms `hdrezka-home.tv` only; the exact `rezka.ag` title-page URL and redirect behavior still need a user-provided address-bar example. Do not remove support for either domain, assume they are interchangeable, or broaden permissions until both navigation paths are verified.


## Stage 3B — identity and domain compatibility audit (2026-12-17)

**Status: PARTIAL PASS.** Identity semantics are verified for the saved film fixture; two-domain implementation remains blocked on a concrete rezka.ag URL/sample.

### Verified locally
- Re-opened `/mnt/data/hdrezka-audit/tuner.html`.
- Its `og:url` is `https://hdrezka-home.tv/films/drama/90587-nastroyschik-2025-latest.html`; title-page ID is `90587`.
- Existing extension source separately reads the personal-list row ID from `videosave-...` / `data-id` and the title URL from the title link. It stores the row ID as legacy `rezkaId`. This confirms that `rezkaId` must not be used as `titleId`.
- In the test copy's manifest, `hdrezka-home.tv` and its subdomains are allowed, but `popup.js` active-tab validation accepts only `hdrezka-home.tv` and `www.hdrezka-home.tv` and requires the `/continue` path.
- Therefore v1.5.7 does not currently support scanning `rezka.ag` through this popup validation, even though the user says both domains are in use. No code change was made.

### Gate / what is needed
Provide the exact address-bar URL for a title page on `rezka.ag`. If `/continue/` is also used on that domain, provide that URL too. This is necessary to validate the actual host, path, canonical URL, and page structure before adding the second domain to the test-copy allowlist. Keep baseline ZIP and installed extension untouched.


## Offline metadata selector smoke test (2026-12-17)

**Status: PASS for one saved `hdrezka-home.tv` film fixture only.** Re-opened `tuner.html` locally and checked the expected metadata selectors without printing or exporting account-specific values.

- Canonical `og:url` resolves to the same title page; numeric titleId is `90587`.
- `og:title` and `og:image` are present.
- `og:description` is present but truncated; the visible `.b-post__description_text` contains the longer synopsis and should be preferred.
- IMDb-specific `span.b-post__info_rates.imdb` is present; the sample value is IMDb 7.2. Adjacent Kinopoisk/World Art rows must remain excluded.
- Six `span[itemprop="genre"]` values are present.
- `[itemprop="duration"]` yields 108 minutes.
- Seven `#translators-list .b-translator__item` entries are present.

**Sensitive-data finding:** the saved HTML contains account-specific member ID/token fields and other account state. The raw fixture must not be committed to GitHub or sent to Apps Script. Keep it local; use sanitized fixtures and redacted derived assertions for tests. No values were copied into the documentation or logs.

This was a selector smoke test, not a full parser regression suite, not a second-domain test, and not a production integration test. The `rezka.ag` domain remains unverified until the user can provide an address-bar example and, if needed, a sanitized saved page. No extension code or permissions changed.


## Stage 3D — sanitized fixture and domain-policy tests (2026-12-17)

**Status: PASS for isolated test artifacts; extension integration remains pending.**

- Created a minimal sanitized fixture from `tuner.html` containing only allowlisted metadata selectors and visible text. The original account-bearing HTML was not copied into the test folder or GitHub.
- Added `tests/test_sanitized_fixture.py` to the isolated Brave test copy. PASS: canonical URL/title, IMDb marker, six genres, duration, synopsis, seven translator entries, one active translator, and no known account-state markers.
- Added `tests/test_domain_policy.py`. PASS: proposed exact HTTPS host policy accepts `hdrezka-home.tv` and `rezka.ag`; rejects HTTP, unverified subdomains, lookalike domains and unsafe schemes.
- These are fixture/policy tests only. They do not execute or change `popup.js`, do not prove `rezka.ag` page compatibility, and do not implement dual-domain support.
- Original ZIP and installed extension remain untouched. No Apps Script or Drive write/deployment.


## Stage 3E — popup domain-gate regression characterization (2026-12-17)

**Status: PASS — current limitation accurately characterized; no feature implementation yet.**

- Corrected `tests/test_domain_policy.py` to allow the legacy `www.hdrezka-home.tv` host as well as exact `hdrezka-home.tv` and `rezka.ag`; arbitrary subdomains, HTTP, lookalikes and unsafe schemes are rejected.
- Added `tests/test_popup_domain_gate.py`, which inspects the actual test-copy `popup.js` and asserts that v1.5.7 is limited to the two legacy `hdrezka-home.tv` hostnames and `/continue`, with no `rezka.ag` handling.
- All three local tests pass: sanitized fixture, proposed host policy, current popup-gate characterization.
- The popup-gate test deliberately confirms a known limitation; it does not mean dual-domain functionality exists. No runtime extension code, manifest permission, baseline ZIP, installed extension, Apps Script deployment or Drive data was changed.


## Stage 4A — isolated metadata extractor prototype (2026-12-17)

**Status: PASS — 4/4 local tests passed; prototype remains separate from popup.**

- Added `metadata-parser.js` only to the local Brave test copy.
- It accepts a page `Document`, validates exact HTTPS title hosts (`hdrezka-home.tv`, `www.hdrezka-home.tv`, `rezka.ag`), validates canonical URL, derives `titleId` from the canonical URL, and extracts only verified fields: title, poster, IMDb-only rating, visible full description, genres, duration, translator names and active marker.
- Poster URLs use separate HTTPS-only validation because the observed poster host is `static.hdrezka.ac`; title-page hostname restrictions are not incorrectly applied to poster assets.
- Unverified selectors for original title, country, quality, age rating and release date were deliberately not guessed or implemented.
- Added `tests/test_metadata_parser.js` with a controlled Document stub. It verifies normalized output, IMDb-only rating, stable titleId, safe URL handling, translator selection, and omission of legacy `id`, `rezkaId`, personal status and note.
- Ran all four local tests directly: `test_metadata_parser.js`, `test_sanitized_fixture.py`, `test_domain_policy.py`, `test_popup_domain_gate.py` — all PASS.
- This is not integrated into `popup.js`; no manifest permissions, navigation, raw HTML transport, Apps Script API, Drive write, or production deployment changed. `rezka.ag` selector compatibility remains unverified.


## Stage 4B — separate manual metadata capture action (2026-12-17)

**Status: PASS for source-level implementation and direct regression tests; browser runtime remains pending.**

- Added a distinct “get metadata from currently open title page” action in the isolated local test copy's popup.
- It validates HTTPS + exact hdrezka-home.tv / www.hdrezka-home.tv hostname + expected title-page path. It deliberately refuses rezka.ag until a real page template is inspected.
- It injects only metadata-parser.js, parses the active tab's Document, and displays a compact local preview. No metadata is sent to Google; no metadataPreview, preview, or sync endpoint is called from this action.
- Regression check confirms the original scan handler is byte-for-byte identical to its pre-Stage-4B version. Existing list Scan → Preview → Sync behavior is therefore unchanged at source level.
- Added tests/test_popup_capture_wiring.py; updated tests/test_popup_domain_gate.py to distinguish the unchanged /continue/ gate from the new independent title capture gate.
- Direct checks: node --check popup.js; node tests/test_metadata_parser.js; Python scripts test_popup_capture_wiring.py, test_sanitized_fixture.py, test_domain_policy.py, test_popup_domain_gate.py — all PASS (5/5 test scripts plus JS syntax check).
- Original ZIP SHA-256 remains fd0dc50e35da26c2bb1927fc03f6cfbc31006ee8e4a173b1deca93645deb8891; original extracted baseline manifest.json was not edited. No manifest permission, installed extension, Apps Script deployment, Google Drive library, or GitHub extension source was changed.

**Next:** user can test the separate capture button in Brave using the local test-copy folder on an already-open hdrezka-home.tv title page. After browser-runtime confirmation, proceed to metadata batch/queue design and the separate metadataPreview API action. rezka.ag requires a user-provided exact URL and sanitized sample before enabling capture there.


## Stage 4B correction — category subpath support (2026-12-17)

The first user-run Brave test was BLOCKED before DOM parsing. Diagnosis: the capture button's URL gate expected `/films/<numeric-id>-...html`, but the user's real page is `/films/comedy/93576-chelovek-s-meshkom-2026.html` (a category segment exists between the content type and numeric titleId). The page itself was valid; the gate was too strict.

Corrected only the separate capture URL gate to accept either direct or one-category-segment title paths for `/animation`, `/cartoon(s)`, `/series`, and `/films`. The legacy `/continue/` scan handler was not changed. Added regression assertions for the exact user-supplied URL and representative direct/category paths.

Verification after correction: `node --check popup.js`; `node tests/test_metadata_parser.js`; and four Python test scripts (`test_popup_capture_wiring.py`, `test_sanitized_fixture.py`, `test_domain_policy.py`, `test_popup_domain_gate.py`) all PASS. The exact observed path now passes the gate test. This is still not a browser-runtime PASS: user must reload the unpacked test extension and retry the capture button. No network/API call or Google write was made.


## Stage 4B — user-run Brave browser verification (2026-12-17)

**Status: PASS on one real `hdrezka-home.tv` title page after FIX1.** The user reloaded the corrected unpacked test copy and reported a successful local metadata preview for `https://hdrezka-home.tv/films/comedy/93576-chelovek-s-meshkom-2026.html`.

Reported output: titleId 93576; title “Человек с мешком (2026)”; HTTPS poster found; IMDb 5.6; four displayed genres (Комедии, Боевики, Семейные, Зарубежные); duration 114 minutes; 10 voiceover/dubbing entries; description found. The capture remained local preview-only. The UI explicitly reported that nothing was sent to Google and that the personal list, legacy rezkaId, user status, progress, notes and user rating were not read or modified; cookies were not read.

This confirms the corrected category-path gate and parser work together in Brave for this single `hdrezka-home.tv` film page. It does not prove `rezka.ag` compatibility, batch/queue behavior, Apps Script transport, or any write path. No Google/Drive write or production deployment occurred.


## Stage 4C — local manual metadata queue MVP (2026-12-17)

**Status: PASS for isolated source implementation and direct tests; real Brave queue runtime test pending.**

Added a local queue builder to the Brave test copy. After the existing `/continue/` scan, the user explicitly creates a metadata queue. Queue entries contain only the source title label and HTTPS canonical title URL; they do not copy the personal-list row ID, legacy `rezkaId`, status, progress, notes, or user ratings. The queue opens only one next title page when the user clicks “Open next”; it does not automatically crawl, navigate in the background, or collect pages without user action. On a successful local capture, the normalized allowlisted patch is held in popup memory and the queue count advances.

Queue and captured patches are volatile popup memory only: closing/reloading the popup loses them. There is no storage persistence, Apps Script request, Google write, batch API, or automatic retry yet. Rebuilding the queue is explicit. A fingerprint prevents using a queue built from an older scanned list. The legacy `/continue/` scan handler remains byte-for-byte identical.

Added `tests/test_metadata_queue.py`. Verification: `node --check popup.js` plus five direct test scripts (`test_metadata_parser.js`, `test_popup_capture_wiring.py`, `test_sanitized_fixture.py`, `test_domain_policy.py`, `test_popup_domain_gate.py`, `test_metadata_queue.py`) — 6 checks total, all PASS (one JS syntax check and six test scripts; 7 checks total). Original ZIP SHA-256 remains unchanged: `fd0dc50e35da26c2bb1927fc03f6cfbc31006ee8e4a173b1deca93645deb8891`.

**Next user test:** load the new Stage4C ZIP as a separate unpacked extension, scan `/continue/`, explicitly build the queue, open the next title, and capture it. Confirm the queue counter advances and the next item can be opened. Test only; do not press Preview/Sync. `rezka.ag` remains unsupported pending a real sample.


## Stage 4C — local metadata queue creation verified by user (2026-12-17)

**Status: PARTIAL PASS. Queue creation is verified; next-item navigation and per-item completion remain pending.**

The user ran the Stage 4C test copy in Brave and reported a local queue containing 426 works: collected 0, remaining 426. Queue entries contain only title and HTTPS URL. The user-facing result confirms that personal-list row ID, legacy rezkaId, statuses, progress, notes and ratings were not copied; pages are not opened automatically and nothing is sent to Google. Cookies are not read and no JSON files are created.

This confirms the list-to-queue transformation and its data-minimization boundary for the reported run. It does not yet verify opening the next queue item, capturing metadata from that item, incrementing the collected counter, deduplication, or persistence after popup close. Keep Stage 4C open until the user completes one item end-to-end.


## Stage 4C — queue persistence fix (FIX2, 2026-12-17)

**Status: PASS for local source tests; user browser retest pending.**

The user reported that the queue disappeared after opening the next title because the popup closed and queue state existed only in popup memory. Corrected the isolated test copy to persist the queue in `chrome.storage.local` under a dedicated key. Stored data is limited to queue item title, HTTPS URL, captured flag, and allowlisted metadata patches; no personal-list row ID, legacy rezkaId, status, progress, notes, or user rating is stored. The queue is restored when the popup is reopened, and a successfully captured queue item is marked and saved. The next-item action no longer depends on the transient scanned-list fingerprint.

Added `tests/test_queue_persistence.py`. Verification: `node --check popup.js` plus six direct local test scripts (metadata parser, queue persistence, capture wiring, sanitized fixture, domain policy, popup domain gate) all PASS. The original ZIP, installed extension, Apps Script, Google library and deployed service remain untouched. This uses Brave's local extension storage; it does not create JSON files or send data to Google.

**User retest required:** install the FIX2 test copy, scan `/continue/`, build the queue, open the next title, close/reopen the popup, and confirm the same queue and counters are restored. Then capture metadata and confirm the collected counter increments and remains after another popup reopen. Stage 4C remains incomplete until this real-browser persistence test passes.


## Stage 4C — workflow correction after user test (2026-12-17)

**Status: BLOCKED — current manual next-item loop is not accepted as the intended final workflow.** The user correctly challenged why 426 works are being processed one at a time. Manual single-item capture was introduced only as a diagnostic step to validate selectors and isolate page parsing before any batch automation; it is not the intended end-user workflow. The target is a controlled batch runner that processes the metadata queue sequentially with bounded pacing, visible/user-controlled browser navigation, per-item success/failure states, retry/resume, and a final batch preview. The user should not have to click “next” and “capture” 426 times.

Code inspection of the supplied FIX2 archive found a concrete queue navigation defect: `openNext` always selects the first queue entry with `captured === false` and does not mark/reserve it as opened before creating the tab. Therefore repeated clicks before a successful matching capture can reopen the same first item. Capture marks an item only when the parsed canonical URL exactly equals a queue URL. If they differ, the item remains pending and the same URL is selected again. The persistence test checks storage API wiring and payload shape, but does not test sequential advancement, duplicate opening, URL canonicalization, or real navigation. Therefore the prior “queue persistence” claim must not be interpreted as proof that the next-item workflow works end-to-end.

Required redesign before another user test:
- Store queue state with explicit statuses (`pending`, `opening`, `captured`, `failed`) and current item index/URL.
- Advance/reserve the queue item before opening a tab; prevent duplicate opens while it is in `opening` state.
- Normalize and compare canonical URLs consistently; report a mismatch rather than silently leaving the item pending.
- Add a controlled batch runner that navigates and captures one title at a time automatically, waits for page readiness, applies conservative pacing, records per-item outcomes, and resumes after popup/browser interruption. It must remain user-visible and stop on login/CAPTCHA/Anubis/unknown markup.
- Keep all captured patches local until a separate batch preview and explicit approval. No Apps Script transport or Google write in this stage.
- Test ordering with at least three distinct fixture URLs, same-item repeat prevention, capture advancement, failed-item retry, persistence/restore, and old `/continue/` regression.

No new user action is requested until the corrected batch runner is ready. Keep original ZIP and installed extension untouched.


## Stage 4C — first automatic batch-runner prototype (BATCH1, 2026-12-17)

**Status: PASS for source-level prototype and local contract tests; browser batch runtime not yet verified.**

Implemented in a new local test-copy archive based on FIX2:
- Replaced the manual “open next” workflow with Start batch, Stop, and Retry failed actions.
- Added a Manifest V3 service worker (`background.js`) and the narrow `alarms` permission. The runner reuses one visible browser tab and processes pending items sequentially after each page completes.
- Queue items now have explicit states: `pending`, `opening`, `captured`, `failed`; attempt count and per-item error are retained. The item is marked `opening` and persisted before navigation, preventing repeated selection of the same first pending item.
- On page completion, the worker validates the exact HTTPS host and expected title path, injects only `metadata-parser.js`, requires canonical URL equality with the queued URL, stores the allowlisted patch locally, marks the item captured, then schedules the next item. On parser/navigation/URL failure it marks the item failed and stops rather than silently advancing.
- Stop and retry-failed controls are provided. No Apps Script request or Google write is part of the background runner. Queue and patches remain in `chrome.storage.local`.
- The original `/continue/` scan handler and ordinary Preview/Sync handlers were not intentionally changed. The capture action remains available as a manual diagnostic.

Verification: `node --check popup.js`, `node --check background.js`, and six direct test scripts passed: metadata parser, popup capture wiring, sanitized fixture, domain policy, popup domain gate, and new `test_batch_runner.py`. The batch-runner test checks explicit states, ordered pending selection, one-tab reuse, alarms/tab events, strict host checks, canonical URL matching, controls, and absence of network/API calls in the worker.

**Important limitations:** this is not yet a real Brave batch-runtime PASS. The runner has not processed multiple real pages in the user's browser; service-worker lifecycle, page readiness, queue restoration during interruption, and handling of challenge pages still need browser verification. It processes one visible tab sequentially, not parallel tabs. `rezka.ag` is still excluded pending a verified page fixture. The original ZIP and installed extension remain untouched. No Google/Drive write or deployment occurred.


## Schedule fixture evidence and split-session acquisition plan (2026-12-17)

A prior user-provided Library HTML fixture was located: `Смотреть аниме Доктор Стоун_ Научное будущее [ТВ-4] онлайн бесплатно в хорошем качестве.html`, saved from the title URL `https://hdrezka-home.tv/animation/adventures/76759-doktor-stoun-nauchnoe-buduschee-tv-4-2025.html`. The fixture contains a populated public-looking schedule block with selectors `.b-post__schedule`, `.b-post__schedule_block`, `.b-post__schedule_table`, episode rows, date cells `.td-4`, and availability marker `.exists-episode`; episode rows also expose `data-id`. The fixture's schedule note explicitly says listed dates are TV broadcast dates in GMT and that foreign releases may appear on the site later due to translation/voiceover processing. Therefore schedule date is an expected broadcast date, not proof of on-site availability.

The fixture also contains authenticated account markup in its header (member/session-related fields). Do not publish, log, commit, or transmit the raw fixture or any such values. Use only a sanitized schedule fragment for parser tests.

Architecture decision proposed for validation:
- Authenticated lane: read `/continue/` only for personal-list membership and user viewing progress/episode state.
- Public metadata lane: retrieve title-page metadata and episode schedule without relying on account state. First test ordinary unauthenticated access to the exact title URL. If direct background requests are denied by CORS/host permissions/challenge, use a user-visible normal page/DOM read without extracting or transmitting credentials. Never forward cookies/session tokens to Apps Script and never bypass CAPTCHA/Anubis.
- Metadata fields and `episodeSchedule` must be sourced from the title page's public catalogue area; personal watched state remains exclusively from authenticated `/continue/`.

The previous saved fixture proves the schedule markup exists on at least this one title page; it does not yet prove that the same schedule block exists on every film/series/anime template or that unauthenticated background requests are accepted. Next verification should use a sanitized schedule fragment and a single non-authenticated request/page test, then test one more title type before batch implementation.


## Stage 4B — public-page / unauthenticated access feasibility (2026-12-17)

Result: BLOCKED pending a clean unauthenticated browser capture. The archived Doctor Stone title-page HTML is a saved page from the user's authenticated browser session: its header includes account-specific markup (`member_user_id`, `member_user_token`, `/continue/` counter/profile controls). Those values are sensitive and are not to be extracted, copied, logged, committed, or sent anywhere. The schedule region itself is catalog content, but this authenticated capture cannot prove that the same response is available without login.

A public URL open attempt from the research environment did not return page content. This is not proof that the site blocks normal unauthenticated browser navigation. Historical project feasibility notes report that server-side `UrlFetchApp` encountered Anubis/CAPTCHA on authenticated retrieval. Do not retry by spoofing headers, importing browser cookies, or bypassing challenges.

Required next test: user saves the same public title page from a clean private/incognito browser session where they are not logged in, then supplies the HTML file. Before parsing, sanitize any accidental account/session values locally. Compare only public metadata and `.b-post__schedule` fragments against the authenticated fixture. Test one anime and one film/series page before declaring template coverage.

Architecture remains: authenticated `/continue/` lane is the sole source of personal progress; public title-page lane is the source for catalogue metadata and expected episode schedule. Do not implement batch requests or schedule polling until the clean public capture proves unauthenticated access and the schedule semantics are validated.


## Stage 4B — logged-out browser capture verified (2026-12-17)

Result: PASS for a normal logged-out browser page capture; this is not a pass for server-side/background fetching or every title template. The user supplied a screenshot showing the page header with “Вход” and “Регистрация”, then uploaded a ZIP containing the actual saved HTML (368,502 bytes) and its companion resources. The HTML has the Doctor Stone title page and the expected metadata blocks. The hidden member user ID is 0, consistent with the logged-out UI. The markup also contains a non-empty opaque member_user_token field even while logged out; treat it as sensitive/opaque and never extract its value, log it, commit it, or transmit it. Do not infer that this field is an authenticated session token; its purpose is not established.

Verified in the uploaded HTML:
- .b-post__schedule: 1 block; .b-post__schedule_table: 38 rows total, including 37 episode rows.
- Episode rows contain .td-1 season/episode, .td-2 localized and original episode title, .td-4 date, and .td-5 .exists-episode availability marker (present on all 37 episode rows in this capture).
- .td-3 .watch-episode-action is an interactive personal watch-state control. Do not scrape its action text/state or treat it as public schedule data; personal watch progress belongs to the authenticated /continue/ lane.
- Episode rows also carry data-id; its semantics are not yet approved for export. Do not map it to titleId, entryId, or user progress.
- Translator list: 6 entries. IMDb score, description, canonical URL and OpenGraph title are present.

Interpretation: this proves the title page can be saved from a browser showing the logged-out UI and that the schedule markup is present in that capture. It does not prove direct fetch/background/Apps Script access, nor general coverage across films/series/anime. .td-4 is the expected broadcast date (GMT per the page note); .exists-episode is a separate site-availability marker. Keep these as distinct fields, e.g. expectedBroadcastDate and isAvailableOnSite; never infer one from the other.

Security handling: the uploaded raw HTML includes an opaque member token field even though the user is logged out. The original ZIP/HTML must remain local and must not be committed or sent to Apps Script. Only a sanitized schedule fragment/fixture may be used for tests, excluding header/member fields and all .td-3 watch-action controls. No production code, installed extension, Google Drive library, or deployment was changed.

Next validation: build a sanitized fixture and schedule parser tests from the public schedule cells only; then verify a second title type (film/series) and determine browser-only DOM capture versus direct request behavior. rezka.ag remains unverified.


## Stage 4C — sanitized episode-schedule fixture and parser (2026-12-17)

Result: PASS for a local isolated parser prototype and sanitized-fixture contract tests; not integrated into popup/background or Apps Script.

Correction to Stage 4B file size: the HTML entry extracted from the uploaded ZIP is exactly 408,387 bytes (not 368,502). The raw HTML and companion-resource ZIP remain local only.

Created in the separate local TEST-COPY:
- `tests/fixtures/doctorstone-schedule-sanitized.json`: 37 schedule records derived from the logged-out capture. It contains only season, episode, episode title, expected broadcast date text, and boolean site-availability marker. It excludes all page header/account fields, member/token values, row `data-id`, `.td-3`, and watch-action controls.
- `metadata-parser.js`: added `parseHdrezkaEpisodeScheduleDocument(doc)`. It reads only `.td-1`, `.td-2`, `.td-4`, and the existence marker inside `.td-5`; returns `season`, `episode`, `title`, `expectedBroadcastDate`, `isAvailableOnSite`. It does not read `.td-3`, `data-id`, or personal watch controls.
- `tests/test_episode_schedule_parser.js`: verifies 37 records, representative first/last rows, required fields, boolean availability, and absence of row IDs/watch-control data in output.

Verification passed: `node --check metadata-parser.js`; `node tests/test_metadata_parser.js`; `node tests/test_episode_schedule_parser.js`; `python tests/test_sanitized_fixture.py`; `python tests/test_domain_policy.py`; `python tests/test_popup_domain_gate.py`; `python tests/test_metadata_queue.py`; `python tests/test_popup_capture_wiring.py`. An attempted call to `tests/test_batch_runner.py` could not run because that file is not present in the current test-copy; do not count it as a pass. No browser batch runtime test was performed.

Limits: one logged-out anime title fixture only. This does not prove all anime/series/film templates, direct/background fetch capability, or `rezka.ag`. Parser remains isolated and not wired into production or the installed extension. No Apps Script/Google Drive writes, deployment, or production changes.

Next: verify a second page type (film or series) from a logged-out browser capture, then compare selectors and schedule semantics before considering integration.


## Stage 4D — second logged-out title template: cartoon/feature film (2026-12-17)

Result: PASS for metadata-selector compatibility on a second title type; schedule absence is expected for this feature-film page. No extension integration or runtime fetching was performed.

User supplied ZIP `Смотреть мультфильм Зверополис 2 онлайн в хорошем качестве 720p.zip`. The archive contains the saved title HTML (369,582 bytes). The page text includes the logged-out navigation labels “Вход” and “Регистрация”. As before, raw page files may contain opaque member/token fields; the archive and HTML remain local and are not committed or transmitted.

Verified on this page:
- canonical URL: `https://hdrezka-home.tv/cartoons/comedy/82486-zveropolis-2-2025-latest.html`; numeric `titleId` = `82486`.
- `og:title`: `Зверополис 2 (2025)`.
- IMDb selector `span.b-post__info_rates.imdb span.bold`: `7.3`.
- `.b-post__description_text`: full description present.
- `span[itemprop="genre"]`: 8 entries.
- `[itemprop="duration"]`: `108 мин.`.
- `#translators-list .b-translator__item`: 12 entries.
- `.b-post__schedule` / `.b-post__schedule_table`: absent, consistent with a feature-film page rather than an episodic title.

Direct local selector assertions passed against the archived HTML. The existing metadata parser already uses these same selectors, so this is evidence that its current allowlisted metadata selectors fit both the Doctor Stone anime page and this cartoon/feature-film page. This is not a full end-to-end parser test on the second document, and does not prove series templates, all page variants, direct/background fetch, or `rezka.ag` compatibility.

Architecture note: episode schedule is optional by title type. An absent schedule on a film is not an error and should normalize to an empty schedule; do not fabricate episode records. Public title metadata remains separate from `/continue/` personal watch state. No production code, installed extension, Google Drive library, Apps Script deployment, or original ZIP was changed.

Next: test a live-action episodic series page to confirm schedule markup/metadata across a third title type, then consider an end-to-end DOM parser test with a sanitized second-page fixture. Keep batch runner and Google sync separate until browser capture/runtime and preview-only integration are validated.


## Stage 4E — third title type: episodic live-action series (2026-12-17)

Result: PASS for logged-out page/template inspection and sanitized schedule extraction; BLOCKED for end-to-end parser test in the existing protected test-copy directory (filesystem permission denied). No extension integration or runtime fetching was performed.

User supplied ZIP `Смотреть сериал Бедолага онлайн бесплатно в хорошем качестве.zip`; the HTML entry is 240,188 bytes. The saved page displays logged-out UI labels “Вход” and “Регистрация”. The raw archive/HTML remains local. It contains an opaque member token field; do not extract, log, commit, or transmit its value.

Verified:
- canonical URL `https://hdrezka-home.tv/series/comedy/94454-bedolaga-2020.html`; numeric titleId `94454`.
- OpenGraph title `Бедолага (2020)`.
- IMDb rating `6.3`; duration `23 мин.`; 2 genres; full description present.
- Translator selector `#translators-list .b-translator__item` returns zero entries on this page. Treat translators as optional; zero is not a parse error.
- One `.b-post__schedule` block; 15 table rows total, 14 episode records parsed.
- Records span season 2 and season 1; each parsed row has season/episode, title, expected broadcast date, and a separate `.exists-episode` availability marker. The displayed table is reverse chronological (newest first), so preserve source order unless a separate sorting requirement is agreed.
- Example first row: season 2 episode 8, `Spag Bol`, date `16 мая 2023`, available marker present. Last row: season 1 episode 1, `Playing with Fire`, date `29 февраля 2020`, available marker present.

A sanitized JSON schedule fixture with 14 records was successfully written outside the protected test-copy folder at `/mnt/data/hdrezka-audit/bedolaga-stage4e/tests/fixtures/bedolaga-schedule-sanitized.json`. Attempting to write into the existing TEST-COPY tests directory failed with filesystem PermissionError; therefore no parser unit test was run against this second page and no claim of such a test is made. The existing generic parser selectors appear structurally compatible with this page, but the end-to-end parser test remains pending.

Coverage now includes one anime, one cartoon/feature film, and one live-action series page from logged-out browser saves. This is three examples, not proof of all HDRezka templates. `rezka.ag`, direct/background fetch, and real multi-page browser runtime remain unverified. No production code, installed extension, Google Drive library, Apps Script deployment, or original ZIP was changed.

Next: resolve test-copy write permissions or create a writable clone, run the schedule parser against a sanitized Document stub for this series fixture, then inspect one or more missing/edge cases (empty translators, optional schedule on films, multi-season order). Only after these tests should the isolated parser be considered for local-preview integration.


## Stage 4F — writable test clone and cross-template schedule parser tests (2026-12-17)

Result: PASS for isolated local parser contract tests across the anime and live-action series fixtures, plus the no-schedule case. This is not a real browser DOM end-to-end test and does not integrate the parser into the extension.

The original TEST-COPY directory was owned by root and not writable by the current user, which caused the earlier Stage 4E fixture write failure. Created a separate writable clone at `/mnt/data/hdrezka-audit/stage4f-writable/HDRezka-Tracker-Sync-v1.5.7-TEST-COPY/`; original ZIP, baseline extraction, and previous test copy remain unchanged. Copied only the sanitized Bedolaga JSON fixture into the writable clone.

Added `tests/test_bedolaga_schedule_parser.js`. It supplies a controlled Document stub from the 14-record sanitized fixture and verifies: all 14 records parse; first and last rows match expected season/episode/title/date; source order is preserved (reverse chronological as supplied); availability is boolean and independent of date; empty schedule returns an empty array; output contains no row IDs or personal watch-action fields. Existing Doctor Stone schedule test verifies 37 records. Existing metadata parser, fixture, domain policy, popup domain gate, metadata queue, and popup capture wiring tests also pass.

Executed successfully in the writable clone:
- `node --check metadata-parser.js`
- `node --check popup.js`
- `node tests/test_metadata_parser.js`
- `node tests/test_episode_schedule_parser.js`
- `node tests/test_bedolaga_schedule_parser.js`
- `python tests/test_sanitized_fixture.py`
- `python tests/test_domain_policy.py`
- `python tests/test_popup_domain_gate.py`
- `python tests/test_metadata_queue.py`
- `python tests/test_popup_capture_wiring.py`

All 10 commands passed. The cartoon/feature-film page was manually checked for schedule absence; parser behavior for no schedule is also covered by the new series test's empty-document assertion. The second page's full metadata parser is not yet exercised end-to-end through a real DOM implementation.

Scope remains isolated: parser is not wired into popup or background runner; no manifest permissions, Google endpoint, Apps Script, Drive library, or installed extension changed. The user's BATCH1 result (426/426, 0 errors, 0 remaining, Google unused) is recorded as user-reported output, not independently reproduced in this environment. `rezka.ag`, direct/background fetch, and real multi-page browser runtime remain unverified.

Next stage: integrate the parser behind a separate manual local-preview action in the test clone only, with strict allowlist and exact URL checks; no sync/write button. Before implementation, inspect the existing popup capture flow and preserve the original `/continue/` scan/preview/sync behavior unchanged.


## Stage 5A — local metadata preview integration (2026-12-17)

Result: PASS for isolated test-copy code integration and static/contract tests; real Brave browser UI verification remains pending.

In the writable local test clone only (`/mnt/data/hdrezka-audit/stage4f-writable/HDRezka-Tracker-Sync-v1.5.7-TEST-COPY/`), the existing manual “get metadata” action now also calls `parseHdrezkaEpisodeScheduleDocument(document)` and includes the normalized episode schedule in the local in-memory queue patch when the current title URL matches a queued URL. Preview displays schedule row count and count of rows marked available. The capture requires exact canonical URL equality with the opened tab URL (fragment removed), and still only accepts HTTPS `hdrezka-home.tv` / `www.hdrezka-home.tv` title paths. No `rezka.ag` support was added.

The capture remains read-only: it does not call `callEndpoint`, `fetch`, Google Apps Script, or sync; it does not access cookies/storage/session credentials; it does not read `.td-3` personal watch-action state; and it does not copy legacy `rezkaId`, user status/progress, notes, or ratings. The legacy `/continue/` scan handler was checked byte-for-byte against the saved pre-change handler and remains unchanged. Queue remains popup-memory only; metadata patches are not persisted across popup closure.

All 8 test scripts passed in the writable clone: three Node parser tests (metadata, Doctor Stone schedule, Bedolaga schedule) and five Python contract tests (sanitized fixture, domain policy, metadata queue, popup capture wiring, popup domain gate). `node --check popup.js` and `node --check metadata-parser.js` passed. The queue contract test was updated to assert schedule patch retention. This does not constitute a real browser run or a real extension reload test.

No manifest permissions, installed extension, original ZIP, baseline extraction, Google Edition Apps Script, Drive library, or deployment changed. No raw HTML or account/token values were committed. The source change exists only in the writable local test clone; GitHub docs record the stage, but extension source itself was not uploaded to GitHub.

Next: load this test clone as an unpacked extension in Brave (without replacing the installed extension), open one logged-out title page and one `/continue/` page, verify local preview, queue matching, and unchanged legacy scan; confirm no Google requests occur. Stop immediately on any challenge page; do not bypass it.


## Stage 5B — real Brave runtime test 1: logged-out Bedolaga title page (2026-12-17)

Result: PASS, based on user-reported live Brave popup output. The Stage 5A test extension successfully captured a logged-out title page and displayed local preview for `https://hdrezka-home.tv/series/comedy/94454-bedolaga-2020.html`.

Reported output: title `Бедолага (2020)`, titleId 94454, HTTPS poster found, IMDb 6.3, genres Комедии / Зарубежные (2), duration 23 min, translators 0, description found, schedule 14, available episodes 14. These values match the previously inspected saved HTML fixture. User reports: nothing sent to Google; personal list, legacy `rezkaId`, user status/progress/notes/rating not read or changed; schedule retained only in popup memory when title is in queue; dates and availability separate; no JSON files; cookies not read.

This confirms the real Brave runtime for one logged-out series page and local preview only. It does not yet verify the old `/continue/` scan path in the loaded test extension, queue persistence after popup close, or any Google sync. Next test: open the user's `/continue/` page and run only the existing Scan/Preview flow; do not press Sync. Confirm list count and that the legacy behavior remains unchanged. This test is still on the isolated unpacked test copy; installed production extension and Google library remain untouched.


## Stage 5B — real Brave runtime test 2: legacy /continue/ scan (2026-12-17)

Result: PASS for legacy scan/collection and preview-only behavior, based on user-reported live Brave output. The user clarified that `Озвучки: 0` on the Bedolaga title page is correct because that series has no selectable voiceover options; zero translators is a valid empty optional field, not a parser error.

Reported `/continue/` output: 427 personal-list rows; 426 valid records; posters 426/426; 1 structural row without ID. IDs are read from personal-list rows, not derived from title-page URLs. User status/progress are not sent; data remains in popup memory; no Google request/write; no JSON files; cookies not read; Secret remains local in Brave.

This confirms the old list scan and metadata preview can both be exercised in the unpacked test copy without invoking Google sync. The single structural row without ID is not yet classified; preserve it as a diagnostic count and do not invent an ID or silently map it. No sync was run. Next: inspect the single ID-less row safely from a redacted diagnostic (row tag/class and non-sensitive structural attributes only; no text containing account data, tokens, cookies, or personal viewing details). Then test popup close/reopen behavior to confirm the documented in-memory queue lifecycle. Only after these are understood should any sync or persistent queue change be considered.


## Chat handoff — Stage 5D persistent local queue decision (2026-12-17)

### User decision
The user agrees to proceed with a persistent local working queue using Brave `chrome.storage.local` (called “Archilipaut” in the user's message, interpreted in context as the local storage approach). Do not add Google Drive access for the queue at this stage. The canonical Google Drive library file that the website reads remains in its existing folder and remains the authoritative production library; do not overwrite, relocate, or modify it during metadata collection. Google Drive may be considered later for backup/export only if a concrete need appears. No public sharing of the library file is required.

### Current tested state
- Stage 5A local metadata preview integrated in the separate writable test clone only.
- Stage 5B real Brave test: logged-out Bedolaga page parsed successfully (titleId 94454, IMDb 6.3, duration 23 min, 14 schedule records, 14 available). User confirmed 0 translators is correct for this title.
- Stage 5B legacy `/continue/` scan: user-reported 427 rows, 426 valid records, 426/426 posters, 1 structural row without ID. IDs originate from personal-list row, not title URL. Personal statuses/progress are not transmitted.
- Queue creation: 426 records locally, fields limited to title and HTTPS URL; no entry ID, `rezkaId`, personal status/progress/notes/ratings. User-reported BATCH1 earlier: 426/426 captured, 0 errors, 0 remaining, Google unused.
- User then opened a queued film page (`Человек с мешком`, titleId 93576); local preview succeeded: IMDb 5.6, 5 genres, 114 min, 10 translators, description found, no episode schedule (normal for film).
- Critical finding: queue and progress are currently popup-memory only. Closing popup / opening a new tab / returning to the original tab loses queue and requires rereading `/continue/` and recreating the queue. This is the issue Stage 5D must solve.
- No Google sync has been performed. No production library or Apps Script deployment changed. Installed production extension and original ZIP remain untouched.

### Agreed Stage 5D scope
Implement persistent queue in `chrome.storage.local` in a new separate test copy only:
1. Persist queue entries, state, cursor/next item, attempts/errors, and allowlisted metadata patch after each successful capture.
2. Restore queue and UI state after popup close/reopen and Brave restart.
3. Ensure navigation to a new title tab does not reset queue; use a background/service-worker coordinator or another robust architecture consistent with Manifest V3. Avoid relying on popup lifetime.
4. Provide resume, retry failed, and explicit reset with confirmation.
5. Keep all queue state local; no Apps Script or Google Drive writes in Stage 5D.
6. Preserve current `/continue/` Scan/Preview/Sync handlers and data contract. Sync remains a separate explicit operation and is not part of this stage.
7. Store only public catalogue data: title, HTTPS URL, titleId, metadata, episode schedule, capture state/error. Never store or read cookies, session tokens, personal viewing status/progress, notes, ratings, or legacy `rezkaId` in the metadata queue.
8. Persist atomically / defensively; handle duplicate queue creation, interrupted navigation, duplicate capture, and queue version/schema migration. Do not silently drop completed records.
9. Measure storage usage on the 426-item dataset before deciding whether Drive backup is needed.

### Existing canonical Google library
The website's correct Google Drive library file remains the production source of truth in its current folder. It is not a scratch queue. Keep it untouched while building and testing Stage 5D. If a later workflow needs a staging file in Drive, first define a separate file and explicit promotion/merge procedure; never let the extension freely overwrite the canonical library.

### Outstanding diagnostic reminder
At the end of Stage 5C/next suitable diagnostic phase, inspect the one structural `/continue/` row without an ID (427 rows / 426 valid records). User asked that this reminder not be lost. Do not invent an ID or treat it as a title record. Diagnose only redacted structural information (tag/class and safe non-sensitive attributes); do not collect personal text, watch progress, cookies, or tokens.

### Next chat: immediate actions
1. Read this section and `RICH_METADATA_PROGRESS_LOG.md` before asking the user anything; do not repeat already completed tests or ask them to resend existing HTML.
2. Inspect the current Stage 5A test-copy files and manifest/background/popup code. Confirm the exact code currently present before editing; previous claims about local paths must be verified in the active runtime.
3. Create a fresh writable Stage 5D test copy; leave original ZIP, baseline, previous test copy, installed extension, Google library and `main` untouched.
4. Implement and unit-test persistent queue; then provide a ZIP and test with a small queue (3–5 items), popup close/reopen, new-tab navigation, browser restart, retry failure and duplicate queue creation.
5. Do not proceed to full 426-item run or Google Sync until the small-queue lifecycle tests pass.

### Current branch/doc references
Branch: `feature/rich-hdrezka-metadata-draft`.
Latest docs before this handoff append: `BRAVE_METADATA_CAPTURE_SPEC.md` commit `b6883acfcfbfa17a0fc06fd6203370ce0da057d7`; `RICH_METADATA_PROGRESS_LOG.md` commit `409fdb1e6065b831051a38809112e87590ff2e30`.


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


## 2026-12-17 — Stage 5D report audit / Level B quality status (13:15 CET)

### Source and report identity
- Repository: `BeautyNadolice/GoogleHdRezka`; branch: `feature/rich-hdrezka-metadata-draft`.
- Branch HEAD before this documentation update: `5864e541d025e2ae4f4da881cf71b8d6cf2d44d5`.
- The last two commits before this update changed only `HANDOFF_NEXT_CHAT_2026-12-12.md` and `RICH_METADATA_PROGRESS_LOG.md`; no source-code changes were made by those commits.
- Main report reviewed: `HDRezka-Stage5D-report-2026-12-17T12-03-11-300Z(1).html` (421 records).
- Test report reviewed: `HDRezka-Stage5D-report-2026-12-17T11-50-04-898Z.html` (5 records).
- Combined scope: 426 records. Previously completed count/uniqueness/URL/JSON structural checks were not repeated as new work.

### Main-report field coverage (421 records)
- `titleId`: 421/421.
- `url`: 421/421.
- `poster`: 421/421, but one is the generic `/i/share.jpg` placeholder.
- `episodeSchedule`: 421/421; 146 arrays are empty and require content-type-aware interpretation.
- `description`: 420/421.
- `genres`: 420/421.
- `imdbRating`: 419/421.
- `duration`: 417/421.
- `translators`: 391/421.
- The 5-record test report contains `translators` and `duration` in all 5 records.

### Critical invalid record
- Report row 265, source `titleId=47809`, expected title `Ракшаса: Улица демонов [ТВ-2]`.
- JSON title is the generic SEO page title `Смотреть фильмы и сериалы онлайн в хорошем качестве 720p hd и без регистрации`.
- Poster is `https://hdrezka-home.tv/i/share.jpg`.
- `description`, `genres`, `imdbRating`, `duration`, and `translators` are absent; `episodeSchedule` is empty.
- The numeric ID in the canonical URL matches 47809, so identity is correct but metadata capture is not.
- Disposition: BLOCK from any future metadata preview/import until recaptured and validated.

### Missing translators — 30 titleIds
`27200, 1824, 85158, 18043, 72752, 80673, 82298, 25833, 80575, 82111, 82657, 82802, 51401, 2413, 80811, 65772, 13740, 80354, 80361, 47809, 16954, 77054, 76329, 38653, 75010, 36844, 80312, 43642, 39290, 12235`.

The absence of the property does not prove that the source page has no translation options. Keep these records as SOURCE_RECHECK_REQUIRED until their source pages are checked. Do not convert an omitted field into an empty array.

### Missing duration — 4 titleIds
- `1824` — До смерти красива.
- `54260` — Неспешная жизнь уволенного тёмного солдата.
- `78048` — Жизнь на кону.
- `47809` — Ракшаса: Улица демонов [ТВ-2] (already blocked as invalid).

The first three require source-page verification; the report alone cannot distinguish absent source data from parser omission.

### Other quality findings
- `titleId=82111` (Кис Мяу) also has no `imdbRating`; verify whether IMDb is genuinely absent. Never substitute Kinopoisk or World Art.
- The only missing description and genres are on the invalid `47809` record.
- 146 empty `episodeSchedule` arrays are not automatically errors; films and other non-episodic titles may legitimately have no schedule.
- Four slow successful rows: report rows 133 (30.38 s), 376 (30.87 s), 391 (30.91 s), 393 (30.76 s). No retry is warranted solely because a successful capture was slow.

### Level B disposition
Report-level structure and field coverage have been audited. Source-level root-cause classification is still OPEN because the reports contain normalized JSON, not the original title-page HTML. There are 32 unique IDs requiring targeted source verification: the 30 missing-translator IDs plus the two additional duration-only IDs 54260 and 78048. Include 82111 in the same verification because its IMDb rating is absent. Once source evidence is available, classify each omitted field as SOURCE_ABSENT or PARSER_MISS. Do not call Level B fully complete before this distinction is made.

### Level C source baseline — inspection only, no code changes
- Current `Code.gs` blob SHA: `c130bf8a0b99c4aa8fdc01fd73b48bd449ebb4de`.
- Current `Index.html` blob SHA: `161ec1140ef07ea668469b940ca572213ed57453`.
- `previewMetadataHtmlEnrichment` is a single saved-HTML, read-only preview. The UI sends the raw HTML file to Apps Script; this is not the approved Stage 5D transfer path.
- `previewMetadataEnrichment_` has a narrow metadata allowlist, skips null/blank/empty arrays, does not append, and preserves non-allowlisted user/unknown fields. Its current matcher uses legacy `rezkaId` then exact canonical URL; it has no Stage 5D `titleId` matcher.
- The current preview must not be reused for the 426-item queue. Level C requires normalized JSON only (never raw HTML), batch preview, `titleId`-first matching, exact canonical URL only as fallback when titleId is absent, no fuzzy matching, no appends, and no writes.
- Stage 5D schedule objects use `season`, `episode`, `expectedBroadcastDate`, `isAvailableOnSite`; the Google UI expects `seasonNumber`, `episodeNumber`, `releaseDate`, `available`. A deliberate adapter is required. Stage 5D duration is numeric while the Google metadata contract currently defines duration as a string; normalize deliberately.
- The older 2026-12-12 `rezkaId`-first wording in `RICH_METADATA_DATA_CONTRACT.md` was reconciled in commit `f72835255651511831294d74edbc34f6b0055648`: Stage 5D metadata preview uses transient `titleId` first; legacy `rezkaId` and local `id` remain untouched; the legacy saved-library import path is unchanged.

### Safety boundary
No source code, Apps Script project, deployment, Vercel environment, Drive library, or `library.json` was changed. No `setupGoogleEdition()`, merge, rebase, cherry-pick, or main-branch operation was performed.

### Next action
Obtain sanitized original HTML captures or a targeted Brave recheck report for the affected IDs. Finish Level B classification, then proceed to Level C design on this branch only.

## Stage 5D — source audit of supplied Brave v1.6.4 REPORT FIX (2026-12-17)

**Status: source audit PASS; quality defects confirmed; no extension code changed.** Detailed findings are recorded in STAGE5D_SOURCE_AUDIT_2026-12-17.md.

- Artifact: HDRezka-Tracker-v1.6.4-REPORT-FIX(1).zip; SHA-256 c6d0546632ad51a19a84208befb9e243fcf7c08ab1433780613fb20e3042b5a5.
- Syntax checks: 5/5 JavaScript files passed.
- JavaScript assertion scripts: 4/4 passed.
- Python assertion scripts: 6/7 passed. The sole failure is stale tests/test_auto_mode.py, which expects manifest 1.6.3 and the old captured+5 expression; the supplied artifact is 1.6.4 and uses successfulThisRun / runTargetCount. This test must be updated before claiming a clean suite.
- Confirmed: schedule availability is set to false whenever .exists-episode is absent; this is marker absence, not confirmed unavailability.
- Confirmed: empty and missing translator selectors both omit translators; the current parser cannot distinguish valid zero translators from selector failure.
- Confirmed: generic og:title is accepted without title-quality validation; arbitrary HTTPS poster hosts are accepted by safeHttpsAsset(), including generic placeholders such as share.jpg.
- Confirmed: queue capture is marked successful on URL match even when metadata is partial or invalid. Auto Mode counts matched stored patches, not quality-validated captures. Therefore 426/426 is not a quality pass.
- Confirmed: parser, queue, background worker, popup and manifest have inconsistent domain policies. Actual popup/worker/queue capture remains limited to hdrezka-home.tv (plus www in some layers); rezka.ag is not implemented end-to-end.
- Identity separation is correct: title-page titleId is distinct from legacy rezkaId and local id.
- The old /continue/ scan and Preview/Sync path remain separate; no queue-to-Google transport exists in this Stage 5D artifact.
- Level B remains open. ID 47809 is invalid_capture; false schedule availability and omitted translators must not be interpreted as source facts.
- Next: finish source rechecks for the affected records, then define capture-quality outcomes before Level C batch Preview. No automatic import or Google write.

No extension installation, browser runtime test, Apps Script, Google Drive, production library, Vercel, or main change was performed.

## Correction — exact affected-record count from report (2) (2026-12-17)

A fresh programmatic parse of the currently supplied main report file ending in (2).html confirms the exact missing-duration IDs are **10410, 54260, 78048, 47809**. An earlier progress-log section listed 1824 instead of 10410; that earlier list is stale for report (2) and must not be used for this run.

- Missing translators: 30 IDs (the already documented list; includes 1824, 82111 and 47809).
- Missing duration: 4 IDs (10410, 54260, 78048, 47809).
- Unique union: **33 records**, because 10410, 54260 and 78048 are the three duration-only IDs not already in the missing-translators set.
- Missing IMDb: 82111 and 47809; both are already included in the 30 missing-translator IDs.

Therefore the correct Level B source-recheck scope is **33 unique title records**, not 32 or 34. The canonical URLs and field-by-field checklist are now in STAGE5D_SOURCE_RECHECK_33.md. This correction is based on the exact supplied report (2), not on the older report (1) summary. Preserve the earlier list in the historical section as a historical record, but use this corrected scope for current work.

## Stage 5D — Diagnostic 33 isolated test copy prepared (2026-12-17)

**Status: READY FOR USER BROWSER TEST; not yet run against live pages.**

- Built HDRezka-Tracker-v1.6.4-DIAGNOSTIC-33.zip from the supplied v1.6.4 REPORT FIX archive.
- Output SHA-256: 4fd1907cd113fdf27bc56fecf2cb31403129b7bc21dd68c989c8471a33f4573e.
- Unique extension identity/name and orange/purple magnifier icon with cyan diagnostic dot; popup visibly says DIAGNOSTIC 33.
- Separate chrome.storage.local keys isolate its queue and Auto Mode state from the existing extension.
- The diagnostic popup has no /continue/ scan, Google Preview/Sync, Apps Script settings, options page, bridge file, Google host permissions, or fetch path.
- Exactly 33 public title URLs are preloaded with titleId and per-record fields to check.
- DOM inspection now records translator container state, duration/IMDb selector evidence, generic SEO title, poster placeholder, titleId consistency and other relevant metadata markers.
- Missing .exists-episode is represented as unknown/null in this copy, not false.
- JS syntax checks: 5/5; JS tests: 6/6; Python tests: 8/8; ZIP integrity passed.
- No browser runtime test yet. The user must load this as a separate unpacked extension, verify the distinctive name/icon, then run the 33-page diagnostic.
- Original ZIP and installed extension remain untouched. No Google/Drive/Apps Script/Vercel/main changes.

Detailed instructions and test results: STAGE5D_DIAGNOSTIC_33_BUILD.md.


## Level C identity contract regression review — 2026-12-18

- Re-inspected the current feature-branch implementation. `previewMetadataEnrichment_` already uses transient `titleId` derived from the incoming approved canonical URL, indexes existing HDRezka records by the numeric ID in their approved canonical URLs, rejects supplied ID/URL mismatch with `titleId_url_mismatch`, and permits exact canonical URL fallback only when `titleId` is absent. Legacy `rezkaId` is not used by this metadata matcher.
- Added regression coverage for an existing record whose legacy `rezkaId` differs from the title-page ID; the test asserts that matching succeeds and both local `id` and legacy `rezkaId` remain unchanged.
- Added explicit assertions for numeric `titleId`/URL mismatch and non-numeric `titleId`; both must be unmatched and must not fall back to URL.
- Extended the URL fallback fixture to include a query string and fragment, while retaining the exact canonical URL fallback requirement.
- Updated section 20 of `RICH_METADATA_DATA_CONTRACT.md` to replace the stale 2026-12-12 `rezkaId`-first prototype wording with the current `titleId`-first contract, and explicitly separated the unchanged legacy `mergeEntries_` saved-library import identity behavior (`rezkaId || id`).
- CI run #204 (run ID `50282806011`) was queued for test commit `057b2f7b73592a227b6f4b1e9ae6984808b4eeda` at the time of this entry; it must not be reported as passed until completion is confirmed. The contract documentation update followed in commit `022fca2807ea32edd5b65307998d78eef7ce1ef5`, so final verification must target the latest branch head as well.
- Architecture gate remains OPEN: `previewMetadataHtmlEnrichment(html)` is a single raw-HTML capture preview, not the approved normalized-allowlisted-JSON batch transfer endpoint for Stage 5D. No Level C completion claim is made.
- No changes were made to `Code.gs`, the legacy import workflow, `main`, Apps Script deployment, Google Drive, Google Sheets, or the live library.

- Follow-up CI run #204 (50282806011) exposed a test-fixture mistake, not a matcher defect: the URL-only fallback fixture had been changed to include `?preview=1`, while the documented conservative URL normalization intentionally retains query strings. The fallback correctly did not match the stored URL without that query. The fixture was restored to a fragment-only URL; query-string handling remains covered separately by the titleId/canonical-URL test.
- The corrected regression test was committed as `381d860156907c04de25f017d407635a140c6457`. Its CI run must be checked before claiming the regression suite is green.


## CI confirmation and Level C schema review — 2026-12-18

- GitHub Actions run #205 (`50282902554`) completed with conclusion `success` for regression-test commit `381d860156907c04de25f017d407635a140c6457`. The run executed the `node-contracts` job; the earlier run #204 failure was the query-sensitive URL fallback fixture issue documented above.
- Removed the obsolete `rezkaId`-first JSDoc immediately preceding `extractHdrezkaTitleIdFromUrl_` in `Code.gs`. The executable matcher itself was not changed.
- Added an implementation-plan clarification: the original generic "stable HDRezka ID" wording is superseded for metadata-only enrichment by the 2026-12-17 transient `titleId`-first contract; the separate legacy `mergeEntries_` import behavior remains unchanged.
- Inspected the actual Stage 5D HTML report evidence. The captured records include transient `titleId`, canonical `url`, and source metadata such as `title`, `poster`, `genres`, `imdbRating`, `translators`, and `episodeSchedule`. Stage 5D schedule rows use `season`, `episode`, `expectedBroadcastDate`, and `isAvailableOnSite`; Google Edition's metadata contract uses `seasonNumber`, `episodeNumber`, `releaseDate`, and `available`. These schedule fields require a deliberate adapter, not a blind object copy.
- The report file is an HTML presentation containing embedded/escaped JSON, not yet proof of a stable standalone JSON batch export contract. The exact top-level export envelope, schema/version semantics, failure/partial-capture representation, and all nested field types must be verified against the Stage 5D exporter before implementing the Google batch endpoint. Do not invent these details from a report snippet.
- Level C remains OPEN. No normalized JSON batch endpoint, no Drive/Sheets writes, no deployment, and no 426-item import were performed.



## Repository consolidation — 2026-12-29

- Promoted PR #1 into canonical `main` using a normal merge commit: `03b6128276e8b9d21ae89f4bd2cf7e2ec6d9d410`.
- PR #1 included the Google Apps Script rich-metadata parser, read-only HTML metadata preview, data/merge contracts, sanitized HTML fixtures and regression tests.
- Verified CI run `51838223134`: the `node-contracts` job completed successfully, including fixture safety, parser/merge contracts, read-only preview entry point, merge contract and UI contract.
- Refreshed `README.md` and `PROJECT_INSTRUCTION.md`; added `HANDOFF_CURRENT_RU.md` and `REPOSITORY_INVENTORY.md`.
- Inspected `Index.html`: filtering/sorting is applied to the full array before `list.map(cardHtml)`; the resulting DOM is row-major in a two-column CSS grid on wide screens, with one column at the narrow-screen breakpoint.
- Confirmed that GitHub stores source and docs; the live page is served by Apps Script, and the private library/backups are in Google Drive. No live Apps Script, Drive, Sheets or deployment action was performed.
- Branch audit found four refs already merged/behind main and three refs with unique/diverged work. Exact details are recorded in `BRANCH_CLEANUP_AUDIT_2026-12-29.md`. The available connected GitHub actions did not expose a branch-delete operation; no branch deletion is claimed.
- Private library exports, raw Stage 5D reports, personal HTML captures and credentials were intentionally not uploaded.
- Metadata batch commit, full per-episode catalogue capture, watched markers and player resume remain open tasks.
