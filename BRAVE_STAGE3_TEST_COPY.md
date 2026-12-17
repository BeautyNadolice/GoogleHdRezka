# Brave extension — Stage 3 test-copy preparation

Date: 2026-12-17
Status: PASS — isolated test copy created and verified; no extension code changed.

## User decision
Do not create a separate GitHub repository. Keep ZIP 1.5.7 as the immutable baseline and work only in a separate test copy.

## Artifact identity
- Baseline ZIP: `HDRezka-Tracker-Sync-v1.5.7-Preview-Order-Fix(2).zip`
- Baseline ZIP SHA-256: `fd0dc50e35da26c2bb1927fc03f6cfbc31006ee8e4a173b1deca93645deb8891`
- Baseline extracted folder: `/mnt/data/hdrezka-audit/ext157/HDRezka-Tracker-Sync-v1.5.7-Preview-Order-Fix/`
- Test copy: `/mnt/data/hdrezka-audit/ext157/HDRezka-Tracker-Sync-v1.5.7-TEST-COPY/`

## Verification
- Baseline files: 8
- Test-copy files: 8
- Byte-for-byte comparison: PASS for all 8 files.
- Baseline ZIP itself was not modified.
- Installed Brave extension was not modified.
- No host permissions or source code were changed.
- No Apps Script deployment or Google Drive/library write was performed.

## Identity contract for future metadata patches
- `entryId`: personal-list row identity; retain legacy `rezkaId` unchanged for compatibility.
- `titleId`: numeric identity from the actual title page/canonical title URL; separate from `entryId`.
- `url`: canonical HTTPS title-page URL.
- Metadata patch must not contain local `id`, legacy `rezkaId`, personal status, notes, ratings, watch dates, favorites, or user progress.
- Match records by exact canonical URL in the initial workflow. Do not fuzzy-match by title. Do not introduce titleId matching until uniqueness and consistency are separately verified.

## Next gate
Before adding any page-capture code or host permission:
1. Use normal, user-visible browser navigation to one known title URL from the existing list.
2. Record the final hostname after redirects and confirm whether it is one of the already permitted hosts.
3. If a challenge/login/Anubis/CAPTCHA or unknown page appears, stop and mark that title unavailable; do not bypass it.
4. Only then specify the narrow host allowlist and capture approach.

## Explicit non-actions
No GitHub extension repository was created. No extension files were copied into Google Edition or Vercel. No change was made to production Apps Script, Drive, the 425-record library, or the installed extension.
