# HDRezka Tracker — approved Nightscape artwork reference

**Approved:** 2026-12-07 (user reviewed the Vercel Production screenshot and replied “super”).  
**Visual source of truth:** Vercel Production, commit `94b32abff2ee15c1e0efbe05bc58a3569e741043`.  
**Production deployment:** `dpl_FLmnQTnn4nnZHduZnCJ2Hj9M83KK` — `READY`; canonical domain `https://hdrezka-tracker.vercel.app`.

## Approved assets

| Role | Repository path | Public URL | Dimensions |
|---|---|---|---:|
| Main/background + hero | `public/images/hdrezka-main-nightscape-4x.webp` | `https://hdrezka-tracker.vercel.app/images/hdrezka-main-nightscape-4x.webp` | 5736 × 3548 |
| Sidebar | `public/images/hdrezka-sidebar-nightscape-4x.webp` | `https://hdrezka-tracker.vercel.app/images/hdrezka-sidebar-nightscape-4x.webp` | 1360 × 3548 |

Both files were confirmed present on `BeautyNadolice/hdrezka-tracker` `main`. The user-visible Production screenshot confirms the composition is rendered on the live Vercel site.

## Visual rules to carry into Google Edition

- Keep the approved dark navy panels and violet accents.
- Main artwork is the background layer behind the dashboard and the hero/header image.
- Sidebar artwork is a separate vertical crop, covering the sidebar; hide it on narrow mobile layouts.
- Use dark translucent gradients over the images to preserve text, controls, cards and table readability.
- Preserve the existing Google Edition layout, controls, data labels and behavior; this is an artwork/background update, not a UI redesign.
- Do not use the master panorama as a direct CSS asset; use the two prepared crops above.

## Google Edition implementation status

- `Index.html` in `BeautyNadolice/GoogleHdRezka` `main` now references these exact Nightscape asset URLs and includes responsive background overlays.
- `tests/ui-contract.test.js` now asserts the new asset names and rejects the superseded desktop asset names.
- This is a GitHub source update only. It has **not** been copied into the existing Apps Script editor or deployed to the existing Web App.
- Actual image loading inside Apps Script HtmlService remains **NOT VERIFIED**. The user must not be asked to create a second Apps Script project, deployment, Drive folder, or library for this check.
- If HtmlService blocks the external image requests, embed the same approved image bytes in the existing main Apps Script source. Do not introduce a second environment or use Vercel as a data/API backend.

## Verification boundary

The Vercel Production screenshot verifies the approved visual result on Vercel. It does not prove that the external images load inside HtmlService, nor that the Google Edition has been deployed. Keep those statuses separate.
