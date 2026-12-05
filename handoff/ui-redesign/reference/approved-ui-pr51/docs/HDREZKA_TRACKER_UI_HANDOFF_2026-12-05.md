# HDRezka Tracker — UI handoff package
**Date:** 2026-12-05  
**GitHub PR:** [#51](https://github.com/BeautyNadolice/hdrezka-tracker/pull/51)  
**Branch:** `fix/approved-artwork-icons-2026-12-05`  
**Base:** `main` at `8664bb4bea43fc7f3247c06b62d68a55ca395b1b`  
**Purpose:** Transfer the approved desktop visual corrections into the separate Google/backend development chat without losing the implementation details.

## Approved visual target
Use the supplied approved reference image `Темна неонова бібліотека HDRezka Tracker(1).webp` as the visual source of truth. The reference contains:
- a separate cinematic cherry-blossom / full-moon / pagoda artwork strip for the desktop header;
- a separate Mount Fuji / torii / sakura illustration for the bottom of the desktop sidebar;
- a dark navy and violet interface with consistent outlined vector icons, colored status tiles, analytics panels, update/continuation cards, and a real library table.

**Important:** Do not use the full reference screenshot as a CSS background. It contains UI controls and text. Only the two artwork-only crops are used as decorative backgrounds.

## Files changed in this UI package
1. `app/page.tsx`
   - Adds a small inline SVG icon component and replaces placeholder text glyphs with consistent vector icons in navigation, KPI tiles, analytics headings, teasers, library heading, status pills, and row actions.
   - Preserves existing data fetching, filters, sorting, record editing, poster rendering, Google Drive API calls, and all state/data field names.
2. `app/globals.css`
   - Uses the clean artwork-only header crop and the scenic sidebar crop.
   - Sets the approved header artwork across the full-height desktop banner, matching the reference composition rather than leaving a narrow decorative strip on the right.
   - Sets the sidebar artwork as its own bottom illustration, with desktop sidebar width adjusted to 244px.
   - Adds icon sizing/alignment rules; desktop header height is 146px and content gutters are adjusted to the reference proportions. Mobile layout is not intentionally redesigned in this task.
3. `components/SyncManager.tsx`
   - Adds matching SVG icons to Settings, History, and Synchronize controls.
   - Does not change the settings, history, schedule, or sync request logic.
5. `public/images/hdrezka-desktop-header.webp`
   - Replaced with a clean crop of the approved header artwork only; no text/buttons are baked into the image.
6. `public/images/hdrezka-desktop-sidebar.webp`
   - Replaced with the scenic sidebar crop showing Mount Fuji, torii, and sakura; no navigation or text is baked into the image.
4. Header action and final desktop refinements
   - The add button shows both the plus icon and the visible Ukrainian label `Додати тайтл`.
   - Sidebar width is set to 244px on desktop.
   - Header height is set to 146px on desktop; the artwork fills the entire banner instead of appearing as a narrow strip at the right.
   - Content gutters are reduced to match the reference proportions.

## Protected behavior and data boundaries
- Do not change Google Drive OAuth, token storage, library read/write, revision checks, backup logic, scheduled sync, cron, sync history, or HDRezka parsing as part of this visual handoff.
- Do not run `/api/cron/hdrezka-sync`, `/api/sync/retry`, or any manual sync while testing the UI.
- Do not read, edit, or overwrite the user's Google Drive library for visual verification.
- Do not insert sample/demo records into the real library.
- All KPI values and table rows must remain derived from the real library. Never hardcode the reference screenshot's sample values.
- Keep the existing internal Russian status/type/source values unchanged; translate only their visible labels.
- Production changes require a separate explicit approval after the new Preview is reviewed.

## Remaining items / deliberately deferred
- Fine typography adjustments are deferred, as requested.
- The counts for “Очікую нові серії”, “На потім”, and “Не зацікавило” differed from the reference in the latest Production screenshot. This must be investigated separately against the real status values in the data model; do not fix by hardcoding counts or by changing Drive data.
- Do not redesign the mobile layout in this pass. The user's current review is focused on desktop.

## Suggested instructions for the Google/backend development chat
1. Read this handoff before changing code.
2. Import/cherry-pick the UI branch changes rather than recreating the visuals manually.
3. Review the diff for `app/page.tsx`, `app/globals.css`, `components/SyncManager.tsx`, and the two artwork assets.
4. Preserve all API contracts and internal data values.
5. Run repository tests and a build in an isolated environment. Do not trigger any live sync or Drive write.
6. Only after a successful build, publish a single Preview for visual review. Do not promote to Production until the user explicitly approves the final result.

## Current verification and transfer state
- PR #51 is open and not merged, targeting `main`. GitHub's mergeability flag can change; the package does not require merging PR #51.
- Use the latest head SHA shown on PR #51 when importing; commits may advance while this handoff is being prepared.
- A Preview build had been observed running for an earlier head; a completed successful build for the final handoff commit has not yet been confirmed. No visual browser review is claimed.
- Production has not been updated. Do not merge or deploy without the user's explicit approval.
- The code and image assets are already committed in this branch. The handoff file is part of the same branch, so the receiving chat can import the exact branch/PR rather than manually reconstructing snippets.

## Exact transfer instruction
In the receiving Google/backend chat, provide this repository and branch:
- Repository: `BeautyNadolice/hdrezka-tracker`
- Branch: `fix/approved-artwork-icons-2026-12-05`
- PR: `https://github.com/BeautyNadolice/hdrezka-tracker/pull/51`
- Head: `0c649092f505daeabbd07f38324121d577dce361`

Do not copy the full dashboard screenshot into the CSS. Import the code and the two separate artwork assets from this branch. First inspect the PR diff and confirm compatibility with the Google/backend worktree; preserve the backend implementation if it differs. Do not blindly overwrite backend files with this branch. If merging changes across two active branches, cherry-pick only the UI commits or port the exact UI changes after comparing the common base.
