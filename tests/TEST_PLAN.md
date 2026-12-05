# Google Edition — main-version verification plan

This plan applies to the single main Google Apps Script project and its one real Drive library. It does **not** authorize or require a second project, deployment, Drive folder, test library, or test dataset. Local automated checks may use synthetic in-memory fixtures only; never write synthetic records to the real library.

## Local code checks

- Syntax validation for `Code.gs` and the inline JavaScript in `Index.html`.
- Contract checks for `validateEntries_`, `validateImportRecords_`, `normalizeImportedRecord_`, `mergeEntries_`, and `parseLibraryText_`.
- Verify merge preserves status, note, notes, rating, userRating, arbitrary unknown properties, and top-level metadata.
- Verify duplicate incoming IDs reject the import.
- Verify preview functions do not write to Drive (static/code-level assertion; runtime confirmation is separate).
- Verify setup is explicit and `getContext_` never calls setup.
- Verify optimistic concurrency rejects stale `updatedAt`.
- Verify the UI includes the required Vercel-compatible filters, statistics, search, source distinction, and sorting behavior.

## Main Google project checks

Perform only in the already designated main Apps Script project, after confirming it is the correct project and its existing Drive target is understood.

1. Confirm the Web App deployment is owner-only and executes as the deploying owner. Do not create a second deployment for testing.
2. Confirm Script Properties point to the intended main Drive folder, backup folder, and log spreadsheet.
3. Confirm the existing `library.json` state and create/retain a backup before any migration or write.
4. Add, edit, reload, and delete a manual record only if the user explicitly approves a live test record; remove it afterward and verify the resulting library.
5. Import the verified initial library only if the main target is empty. Review preview counts before confirming. The expected source snapshot is 426 records, including the manual YummyAnime entry.
6. Import a real saved HTML page only after reviewing the preview count and sample. Do not proceed if any source row is skipped, duplicated, malformed, or unrecognized.
7. Verify user-owned fields survive import and stale-tab writes are rejected.
8. Verify a backup is created before writes/restores and that restore performs validation and read-back.
9. Verify `SYNC_RUNS` and `SYNC_EVENTS` contain accurate operation records.
10. Check the page layout on desktop and phone.

## Required reporting discipline

- Mark each check passed only after its result is actually observed.
- Distinguish local static/contract checks from real Apps Script, Drive, Sheets, and deployed-Web-App checks.
- Never use personal production data in GitHub or synthetic data in the real library.
- Never silently replace a non-empty library or change the main deployment URL.
