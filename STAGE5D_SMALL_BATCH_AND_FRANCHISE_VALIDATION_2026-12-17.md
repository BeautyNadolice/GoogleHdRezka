# Stage 5D — small-batch browser validation and franchise/parts clarification

Date: 2026-12-17
Branch: `feature/rich-hdrezka-metadata-draft`
Scope: local Brave extension only. No Google/Drive/Apps Script/Vercel/production changes.

## 1. User-run Queue Safety Test

Artifact supplied by user:
- `HDRezka-Tracker-v1.6.4-QUEUE-SAFETY-TEST.zip`
- SHA-256: `2d444443758bdd86ff20249950ff4dc1f28ecd9ac63c0a3296ff0c9de7619afb`
- ZIP integrity and file list inspected locally.
- Extension version remains 1.6.4; test archive folder is `HDRezka-Tracker-v1.6.4-REPORT-FIX`.

User supplied HTML report:
- `HDRezka-Stage5D-report-2026-12-17T15-37-00-020Z.html`
- Report run time: 17.12.2026 16:36:44–16:36:48 (local time shown in report).
- Summary: 5 total, 5 captured, 0 failed, 0 pending, 0 opened.
- All five rows show `captured`: titleIds 93576, 90587, 89473, 86878, 27261.
- Report states local processing; Google Drive not used.
- This is a second successful 5-item browser run, not a Google integration or library update test.

## 2. Important interpretation: empty schedules on films

The five-item sample contains four films and one episodic anime:
- 93576 Человек с мешком — film
- 90587 Настройщик — film
- 89473 Соперники Амзиа Кинга / Гнев улья — film
- 86878 Опасные отношения — film
- 27261 Марш смерти… [ТВ-1] — anime series

For the four films, `episodeSchedule: []` is expected and is not evidence of missing metadata or a defect. Do not treat empty schedules on films as a failure. The anime has a non-empty schedule with 12 episodes in season 1.

Correction to the previous chat's concern: the four empty film schedules do NOT demonstrate that the queue-safety change failed.

## 3. Source screenshots — franchise vs season distinction

User supplied three screenshots for titleId 27261:
1. Franchise section headed “Все части аниме ‘Рапсодия иного мира, что началась с марша смерти’” lists one part: `Марш смерти ... [ТВ-1]`.
2. The player displays one season tab, “Сезон 1”, and episode buttons “Серия 1” through “Серия 12”.
3. The title card shows IMDb 6.5, release date 11 January 2018, Japan, genres, 720p, duration 25 minutes, cast, poster and synopsis.

What these screenshots establish:
- The supplied franchise block lists one related title/part, TV-1.
- The player UI shows season 1 with 12 episodes.
- They do NOT show four seasons or four separate franchise parts.
- Do not infer additional seasons or sequels from a user's earlier uncertainty.
- “Franchise parts” and “seasons/episodes” are separate relationships and must be represented separately.

The user's desired rule:
- Use the site's franchise catalogue/page and the “all parts” block on title pages to discover related films/series/parts.
- A title that belongs to a multi-part franchise should be linked to the other parts in metadata.
- This relationship must not be confused with season navigation or episode schedule.
- If the page evidence is ambiguous, ask the user for the exact page/URL or screenshot instead of guessing.
- The user can provide the exact franchise page or screenshots; reuse existing evidence and do not ask for it again unnecessarily.

## 4. Queue safety source inspection

The ZIP's `metadata-queue.js` was inspected. Its `capture()` logic:
- checks `patch.titleId` against the numeric ID parsed from canonical URL;
- copies allowlisted scalar/list fields only when present and skips empty arrays;
- adds `episodeSchedule` only when it is an array with length > 0;
- rejects a capture if no useful metadata fields remain;
- stores accepted patch and marks the item captured.

However, the generated HTML report still serializes parser metadata and displays `episodeSchedule: []` for the four films. This is not necessarily a queue persistence defect: the report's `runResults`/export path may be serializing pre-normalized parser output rather than the normalized queue patch. The distinction has NOT yet been proven. Do not claim either that the queue fix failed or that the empty schedule was definitely omitted from the queue until the code path is traced end-to-end.

The current queue allowlist in this archive does not include franchise relationship fields such as `franchiseUrl` / `franchiseParts`. Franchise extraction/transfer is therefore not verified or implemented by this queue safety change.

## 5. What the 5-item test proves and does not prove

Proved:
- User successfully ran the 1.6.4 Queue Safety Test copy in Brave.
- Auto Mode completed 5/5 with no reported errors.
- Four film metadata captures contain title, poster, IMDb, description, genres, duration and translator entries.
- The anime capture contains title metadata and 12 episodes in season 1.
- The user's screenshots independently confirm the 12-episode season 1 UI and one listed franchise part (TV-1).

Not proved:
- No Google-side preview/transfer or Drive write was tested.
- No merge with the existing 425/426-record library was tested.
- No test proved preservation of personal fields during a real metadata merge.
- No missing-positive-availability-marker case was exercised by this sample (the 12 captured episodes are marked true).
- No multi-part franchise with 2+ actual entries was tested.
- No second-domain `rezka.ag` runtime compatibility was tested.
- No full 426-item run is authorized by this result.

## 6. Next work — in order

1. **Do not rerun the same five records just to obtain another 5/5.** The current report and screenshots are retained as evidence.
2. Trace the report-export path vs `metadata-queue.js capture()` normalization. Determine whether HTML report shows raw parser output or stored safePatch. Add a regression test that asserts the exact exported representation and the queue's persisted metadata representation.
3. Add a content-type-aware rule: an empty episode schedule is valid for a film/non-episodic title; an absent/unreadable schedule for a series is unknown and must not clear existing schedule.
4. Separately test missing availability marker => `null`/unknown, never false.
5. Design and implement franchise extraction as a distinct field/group, using the title page's “all parts” block and/or the site's franchise catalogue. Keep franchise relationships distinct from seasonNavigation and episodeSchedule. Do not invent missing parts.
6. Find a known multi-part franchise with at least two visible entries and ask the user for the relevant URL/screenshot only if the page cannot be inspected safely. Verify the scraper against that evidence.
7. Only after these local checks, continue to Google Edition Level C read-only preview design. No Drive write until separate explicit approval.

## 7. Safety boundaries

- Preserve original and installed extensions; test only in a separate unpacked folder.
- Do not press Google Sync.
- Do not run a full 426-record queue yet.
- Do not change Google Drive library, Apps Script deployment, Vercel, or `main`.
- Never run `setupGoogleEdition()`.
- Do not read/export cookies, tokens, personal watch progress, statuses, notes, ratings, or legacy personal-list row IDs.
- IMDb only; do not collect Kinopoisk or World Art.
