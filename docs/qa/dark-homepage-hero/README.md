# Dark homepage hero review

Status: uncommitted on `refine/dark-homepage-hero`. No merge, push, or deployment.

Local production preview: http://127.0.0.1:3000

[Before-and-after gallery](index.html): homepage viewport and full-page captures at 320, 390, 768, 1024, and 1440px. Original PNGs and raw QA outputs are retained in `/private/tmp/dark-hero-review`; this folder contains compact WebP review copies.

## Changes

- Full-width cinematic hero with an existing Exposure sample photograph, contrast-controlled dark overlay, and restrained charcoal/white/sage palette.
- Single Geist sans-serif system; concise headline and factual introduction describing Industrial Engineering, Virginia Tech, the Computer Science minor, and interactive product work.
- Visible rounded `View work` and `Open resume` actions; existing project shortcuts and availability information retained.
- Dark homepage navigation with the existing accessible mobile menu, keyboard interaction, and focus return.
- Shared dark colors continue through selected work and the homepage footer. Four authentic project previews, case-study links, and application links remain intact.
- Case studies, About, APIs, application logic, resume content, and original image assets were not modified. Other routes retain their existing theme.

## Changed files

- `app/page.tsx`: hero structure, background image, copy, CTA links, existing project shortcuts.
- `app/hero-refinement.css`: homepage-scoped palette, image masks, responsive hero and navigation styling, pill buttons, project/footer transition, reduced-motion support.
- `components/navigation.tsx`: homepage-only theme class derived from the current route; existing menu logic unchanged.
- `docs/qa/dark-homepage-hero/`: this report and matching visual comparisons.

## Image provenance

The background is the existing `public/editorial/street-3.jpg`, photographed by **ayumi kubo** and already bundled under the Unsplash License. It is third-party sample photography, not Daven's photography. A visible credit links to the existing image-credit document. No fictional interface, generated image, new remote image request, or additional dependency was introduced. Next Image provides responsive optimization, intrinsic fill layout, and priority loading. The background is decorative to assistive technology; the credit remains available.

## Verification

- `npm run test:all`: passed TypeScript/configured lint, GTFS fixtures, creative checks, design integration contracts, and case-study checks.
- `npm run build`: passed; rebuilt after the final image-mask adjustment.
- Existing Playwright suite: **39/39 passed**, including the four application journeys, imports/exports, persistence, source evidence, routing, failure recovery, and accessibility audits. Assertions were unchanged; temporary copies redirected generated screenshots/reports outside historical tracked artifacts.
- Existing standalone `clarity-demo.cjs`, `clarity-citations.cjs`, and `transit-stop-selection.cjs`: all passed with generated artifacts redirected outside historical files.
- Final homepage QA at **320, 390, 768, 1024, and 1440px**: no horizontal overflow; headline and both CTAs fit; CTAs meet 44px minimum targets; all four demo links retain correct routes.
- Five homepage axe WCAG A/AA audits: no violations. Keyboard checks include mobile menu Enter/Tab/Escape and focus return, skip link, and `View work` anchor focus. Resume and image-credit requests returned HTTP 200. About retains its existing light navigation theme.
- Image-backed text contrast was separately checked against rendered background pixels beneath actual text-line rectangles at all five widths. All supporting text met 4.5:1 and the large headline met 3:1. This caught and corrected a brighter tablet background area that standard axe analysis did not detect.
- Screenshots reviewed at all requested widths. Motion is limited to button color feedback; reduced-motion CSS disables transitions.
- `git diff --check`: passed. No staged changes or commits created.

## Remaining considerations

The referenced attachment was not available in this turn, so the implementation follows the written design direction rather than a direct image comparison. The background is clearly credited sample photography; an original photograph can replace it later without changing the layout. Automated accessibility checks do not replace assistive-technology or participant testing. The repository's `lint` command is TypeScript (`tsc --noEmit`); no separate ESLint setup exists.
