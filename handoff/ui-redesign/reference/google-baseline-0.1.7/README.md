# HDRezka Tracker — Google Edition

Google Apps Script Web App edition of HDRezka Tracker. This repository is the source for the **single main Google version**. Development is performed directly on `main`; there are no parallel test projects, test deployments, test libraries, or test data stores.

## Source files

- `Code.gs` — Apps Script backend: Drive library storage, backup-before-write, script lock, optimistic concurrency, validation, imports, restore, and Google Sheets operation logs.
- `Index.html` — responsive web interface, library search/filters/statistics, manual entry management, one-time JSON migration, saved-HTML import, operation history, and backup restore.
- `appsscript.json` — Apps Script V8 manifest; web app access is restricted to the deploying owner.
- `tests/` — local code/contract checks only. These checks do not create or use a second Google environment or test library.

## Operating boundaries

- This is the Google Edition source. The older Vercel application is kept untouched as a rollback/reference version.
- The Google Edition uses one main Apps Script project, one main Drive library, and this one GitHub repository's `main` branch.
- Do not create another Apps Script project, deployment, Drive library, test folder, or test dataset for parallel use.
- Do not put personal library JSON, cookies, OAuth tokens, API keys, or private Drive IDs in GitHub.
- `setupGoogleEdition()` is an explicit, idempotent setup action. It creates the app's Drive folder, backup folder, logs spreadsheet, and an empty library only when those resources are not already configured/found. Do not run setup blindly against an unknown existing Apps Script project; first confirm it is the intended main project and inspect its Script Properties/Drive state.
- `getContext_()` does not auto-create Drive data.
- Direct `UrlFetchApp` import is not used. The recorded feasibility check returned an Anubis/CAPTCHA challenge rather than the library page.
- HTML import uses a page saved by the user in a normal browser session. The parser must reject unrecognized/partial input rather than silently importing incomplete data.
- Automatic scheduled sync, OAuth, and background browser automation are not included.

## Updating the existing main Apps Script project

1. Open the already designated main Google Apps Script project. Do not create a second project.
2. Synchronize the repository's `Code.gs`, `Index.html`, and `appsscript.json` into that existing project, preserving its existing project identity and deployment.
3. Before any operation that could replace data, confirm the Script Properties point to the intended main Drive folder and that the current `library.json` is present and backed up.
4. Save the source. Run `setupGoogleEdition()` only if the main project has not yet been initialized; it should not be used as a way to create a parallel environment.
5. The manifest configures the Web App to execute as the deploying user and be accessible only to that user. Verify the existing main deployment's settings rather than creating a second deployment.
6. Do not change the existing production URL or switch away from the Vercel rollback version without an explicit decision.

## Initial library migration

The initial JSON migration is allowed only when the Google Drive target library is empty. The UI previews record count and status/source distribution before confirmation. The server checks the expected `updatedAt` revision under a script lock, creates a backup before writing, writes the JSON, and verifies it by reading it back. A non-empty target is rejected; it is not merged or overwritten by this one-time migration path.

The known Vercel library snapshot contains 426 records. The browser-generated export contains 425 matching records; the additional Vercel-only manually added entry must not be discarded. Keep the original JSON backup outside GitHub. Do not silently normalize or repair corrupted text fields during migration.

## Ongoing import workflow

1. Open the user's saved HDRezka library page in a normal browser session.
2. Save the complete page as HTML.
3. In the Google Edition, select **Импорт HTML** and choose that file.
4. Review the preview and confirm only if the counts and sample records are plausible.
5. The app creates a backup before writing and verifies the result by reading it back.

## Data compatibility safeguards

- The complete top-level `library.json` document is preserved during saves/imports, including legacy `version` and unknown metadata fields.
- Existing entry IDs, order, user statuses/notes/ratings, and unknown entry fields are preserved when source data is refreshed.
- Missing/stale `expectedUpdatedAt` values are rejected.
- The saved-page parser rejects rows it cannot safely identify; do not weaken validation just to force an import.

## Verification status

Local checks currently pass for backend syntax, inline browser JavaScript syntax, merge contract behavior, and UI/data parity. These are code checks only. Real Apps Script runtime behavior, the existing main Drive folder, Sheets logging, the deployed Web App, and a real saved-HTML import still require verification in the user's actual main Google project. Do not report those as passed until observed there.
