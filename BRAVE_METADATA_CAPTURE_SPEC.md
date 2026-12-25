# Brave — browser-assisted rich metadata capture specification

Status: Stage 2 audit complete. Stage 3 test-copy preparation complete; no extension code changed.
Last reviewed: 2026-12-17
Reviewed artifact: `HDRezka-Tracker-Sync-v1.5.7-Preview-Order-Fix(2).zip` (version 1.5.7).

## Existing extension architecture (verified from ZIP)
- Manifest V3; files: `popup.js`, `popup.html`, `options.js`, `options.html`, `manifest.json`, Apps Script bridge copy and README.
- No background service worker and no content scripts. All page reading is initiated by the popup via `chrome.scripting.executeScript`.
- Current scan is restricted to `https://hdrezka-home.tv/continue/` and `#videosaves-list .b-videosaves__list_item`.
- Current payload contains personal-list row ID as legacy `rezkaId`, title-page URL, poster and list-owned fields. Personal status/progress/notes/ratings are intentionally not read or sent.
- The current popup offers only list Scan → Preview → Sync. It has no title-page queue, no title-page capture action and no metadata-specific endpoint action.
- Manifest permissions include `activeTab`, `scripting`, `tabs`, `storage`; host permissions cover `hdrezka-home.tv` and Apps Script endpoints. There is no separate title-page capture host permission for `rezka.ag`.

## Confirmed identity constraint
- `rezkaId` must remain the personal-list row ID for backward compatibility.
- The title-page numeric ID is a different identity and must be represented separately as `titleId`.
- Every captured patch should carry canonical `url` and `titleId`; it must omit legacy `rezkaId` and local `id`.
- Server-side matching for this flow must use exact canonical URL unless a separately verified titleId matching index is introduced. Never fuzzy-match by title.

## Required capture workflow
1. Scan `/continue/` as the existing extension does; preserve that workflow exactly.
2. Build a separate metadata queue from the verified title-page URLs, without changing the existing list payload.
3. Process pages only through normal browser navigation in a user-visible/controlled tab. Do not fetch hidden authenticated HTML through Apps Script, do not bypass anti-bot challenges, and do not read cookies, localStorage, sessionStorage, request headers, or credentials.
4. On each page, verify HTTPS, approved HDRezka hostname, canonical URL, titleId consistency, and expected page markers. If login, CAPTCHA, Anubis, challenge, or unknown markup is detected, mark source unavailable and stop/retry only by user action.
5. Extract only allowlisted metadata fields from DOM into a small normalized patch. Do not send full raw HTML or player configuration to Apps Script.
6. Send a metadata-specific `preview` request. Do not reuse ordinary list `preview` or `sync` actions.
7. Show per-title outcomes and field diffs; no commit button until a later separately reviewed stage.
8. Queue must be resumable, bounded, and deduplicate by canonical URL/titleId. Failed pages must not block successful independent pages, but no failed page may be silently marked complete.

## Required backend/API adjustment before capture integration
- Stage 1's `previewMetadataHtmlEnrichment(html)` is a read-only local/saved-HTML preview endpoint. It accepts raw HTML so the server-side parser can be tested, but it is NOT the intended transport for the browser capture workflow.
- Before Brave sends normalized patches, add a distinct API action such as `metadataPreview` accepting an allowlisted `patches` array (max batch size to be explicitly bounded). Validate each field against `METADATA_ENRICHMENT_FIELDS`; reject `id`, `rezkaId`, user-owned fields, unknown fields, unsafe URLs and duplicate identities.
- The metadata preview endpoint must call `previewMetadataEnrichment_()` and return compact outcomes/diffs only; never commit or append records.
- Existing `ping`, `preview`, and `sync` bridge actions must retain their exact behavior.

## Permissions and domain handling
- Current 1.5.7 scan is pinned to `hdrezka-home.tv`. Confirm which host(s) the browser actually navigates to for each title URL before adding permissions.
- Support the two project domains `hdrezka-home.tv` and `rezka.ag` only after confirming the exact navigation behavior on each. Add only exact HTTPS host patterns needed for navigation/capture. Do not add broad `<all_urls>` permissions.
- Keep current `activeTab` model where possible. If a controlled background tab/queue requires broader host access, document the reason and keep the permission set narrow.

## Blocking issue
The reviewed extension exists as a ZIP artifact, not as a source-controlled extension repository/branch available in the linked GitHub workspace. The available repositories are `GoogleHdRezka`, `hdrezka-tracker` (Vercel app), and `Uslugikosmetyczni`; none is an extension source repository. Do not mix extension files into the Vercel repo or silently treat the Google Edition repo as the extension repo. Stage 2 code changes should wait until the extension source repository is identified or a dedicated repository is explicitly chosen.

## Stage 2 acceptance criteria
- Extension source is under version control on an isolated branch.
- Existing list Scan/Preview/Sync behavior remains regression-tested and unchanged.
- New queue is separate and read-only.
- Browser capture extracts only allowlisted metadata; no raw HTML, cookies or credentials are transmitted.
- Mirror/domain allowlist, challenge handling, retry/resume and duplicate detection are tested.
- Metadata API preview action is separate from list import and has no write capability.
- Automated tests pass before packaging a new ZIP.

## Sanitized fixture regression tests (2026-12-17)

A minimal allowlisted fixture was generated locally from the saved `tuner.html`. It contains only public title metadata needed for parser tests: Open Graph title/URL/poster/short description, the IMDb-specific rating element, genre labels, duration, visible synopsis, and translator labels/active marker. Account identifiers, session/token fields, player configuration, watch controls, and unrelated page markup were excluded. The raw original HTML remains local and is not committed.

Two local tests pass in the isolated test copy:
- `tests/test_sanitized_fixture.py`: verifies canonical URL/title, IMDb 7.2 marker, six genres, 108-minute duration, full synopsis, seven translator entries, one active translator, and absence of known account-state markers.
- `tests/test_domain_policy.py`: tests a proposed strict HTTPS hostname policy accepting only exact `hdrezka-home.tv` and `rezka.ag` hosts while rejecting HTTP, unverified subdomains, lookalike domains, and unsafe schemes.

Important: these tests validate the sanitized fixture and proposed host-policy helper only. They do not execute or change `popup.js`, do not prove `rezka.ag` page compatibility, and do not yet implement the dual-domain support in the extension.


## Stage 3E — popup domain-gate regression characterization (2026-12-17)

The local test copy now has a third test, `tests/test_popup_domain_gate.py`, which inspects the actual current `popup.js` source and confirms its behavior: it accepts only `hdrezka-home.tv` and `www.hdrezka-home.tv`, and only on `/continue`; it does not accept `rezka.ag`. This is a characterization test documenting the existing limitation, not a feature test and not dual-domain support.

The proposed exact-host policy test was corrected to retain legacy `www.hdrezka-home.tv` compatibility while also including exact `rezka.ag`; it rejects arbitrary subdomains, HTTP, lookalike domains, and unsafe schemes. This is only a policy proposal until both real navigation paths are verified and the extension code is deliberately changed.

All three local tests currently pass: sanitized fixture, proposed host policy, and current popup-gate characterization. No extension runtime code was changed.


## Stage 4A — isolated metadata extractor prototype (2026-12-17)

**Status: PASS for a unit-tested read-only prototype; not yet integrated into the popup.**

Created `metadata-parser.js` in the local Brave test copy. It accepts a page `Document`, validates canonical title URLs against exact HTTPS hosts (`hdrezka-home.tv`, `www.hdrezka-home.tv`, `rezka.ag`), derives `titleId` from the canonical URL, extracts only currently verified fields (title, poster, IMDb-only rating, full description, genres, duration, translator names/active marker), and returns a compact patch. It never reads cookies, storage, headers, or credentials and never sends data.

The poster URL is separately validated as HTTPS because the observed poster is hosted on `static.hdrezka.ac`, not the title-page host. No unverified selectors are used for original title, country, quality, age rating or release date; those remain unimplemented until their exact DOM selectors are verified and tested.

Unit test `tests/test_metadata_parser.js` uses a controlled Document stub and verifies titleId, IMDb-only rating, poster URL, six genres, duration, full synopsis, translator selection, no `id`/`rezkaId`/user fields, rejection of unsafe canonical URLs, and acceptance of the exact `rezka.ag` hostname as a policy candidate. Existing three tests also pass. Total local tests: 4/4.

This prototype is not loaded by `popup.js`, does not modify the Manifest, does not navigate/fetch pages, and does not transmit patches to Apps Script. It does not prove that `rezka.ag` uses compatible selectors. Browser DOM integration and second-domain fixture coverage remain pending.


## Stage 4B — separate manual capture action (2026-12-17)

**Status: PASS for isolated source wiring and regression tests; not browser-runtime verified.**

In the local Brave test copy only:
- Added a separate popup action to capture metadata from the currently open title page.
- The action validates HTTPS, exact hdrezka-home.tv / www.hdrezka-home.tv host, and a title-page path before injection. rezka.ag is explicitly held back until its real page template is verified.
- Loads metadata-parser.js into the active tab and returns only its normalized allowlisted patch to the popup for local preview. It does not send anything to Apps Script, does not navigate tabs, and does not read raw HTML outside the parser's allowlisted DOM selectors.
- The legacy /continue/ scan handler was compared byte-for-byte with its pre-change copy and is unchanged. Existing Preview/Sync handlers were not altered.
- Added tests/test_popup_capture_wiring.py; updated tests/test_popup_domain_gate.py to separately assert the unchanged legacy gate and the new capture gate.
- Verification: node --check popup.js and all five direct local tests pass: metadata parser, capture wiring, sanitized fixture, domain policy, popup domain gate.

**Limitations:** no real Brave browser execution has been performed; Chrome/Brave scripting behavior and the actual page DOM must still be checked interactively. rezka.ag remains blocked pending a concrete page sample. No manifest permission was added, no original ZIP or installed extension was changed, and no Apps Script/Google/Drive request or write occurred.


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
