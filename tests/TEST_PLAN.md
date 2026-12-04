# Google Edition test plan

## Automated/static checks to add before release
- Syntax validation for server-side Apps Script code (using clasp/eslint-compatible parser where available).
- HTML script syntax validation.
- Contract tests for `validateEntries_`, `validateImportRecords_`, `normalizeImportedRecord_`, `mergeEntries_`.
- Assert that merge preserves `status`, `note`, `notes`, `rating`, `userRating`, and arbitrary unknown properties and top-level library metadata.
- Assert duplicate incoming IDs reject the whole import.
- Assert no Drive write occurs in `previewHtmlImport`.
- Assert setup is explicit and `getContext_` never calls setup.
- Assert optimistic concurrency rejects stale `updatedAt`.

## Manual integration tests
1. Run setup in a disposable Google account.
2. Confirm owner-only deployment from a second Google account is denied.
3. Create, edit, reload and delete a manual entry.
4. Import a real full saved HTML file; compare extracted count with visible source count.
5. Verify user-owned fields survive import.
6. Force a stale tab save and confirm conflict instead of overwrite.
7. Verify backup file exists and can be restored manually.
8. Test phone layout and file upload.

Do not mark any test passed until an actual result is recorded.

## DEV 0.1.4 parser compatibility checks
- Saved page contains `#videosaves-list` and `.b-videosaves__list_item` rows.
- Each row uses `.td.title a[href]`; metadata uses `.td.info`; update marker uses `a.new-episode`.
- Row ID uses `id="videosave-N"`; check duplicate/missing IDs.
- Verify watched state from `.watched-row` or `.view.watched`.
- Reject partial imports if any source row cannot be parsed.
- Verify `saveEntries` rejects missing or stale `expectedUpdatedAt`.

## Initial library migration (DEV 0.1.7)
- [ ] Setup creates a separate empty target library.
- [ ] Preview accepts a valid exported `{ entries: [...] }` library and shows counts/status distribution.
- [ ] Invalid JSON, missing `entries`, duplicate `id`, duplicate HDRezka `rezkaId`, and empty input are rejected.
- [ ] Preview does not modify Drive.
- [ ] Commit to empty target creates a pre-write backup and preserves top-level metadata, IDs, entry order, user fields, and unknown fields.
- [ ] A second initial import is rejected once target is non-empty.
- [ ] Stale `updatedAt` is rejected.
- [ ] Read-back mismatch is reported as an error/unknown outcome, not success.

## UI parity (DEV 0.1.7)
- [ ] All eight Vercel status filters are present.
- [ ] Statistics include watching, completed, waiting, new episodes, dropped, manual, HDRezka, and total.
- [ ] Status/type breakdowns match actual entries.
- [ ] Search covers title and original title.
- [ ] Source filter distinguishes HDRezka, manual, and manual entries with a source site.
- [ ] Default sorting matches Vercel ordering semantics.
- [ ] Manual add/edit retains original title and source site.
