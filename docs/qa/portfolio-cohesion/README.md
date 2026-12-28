# Complete portfolio cohesion review

Review branch: `refine/portfolio-cohesion`. No commit, merge, push, or deployment. The pre-existing uncommitted dark-hero work and its review artifacts were preserved and developed into this complete-site refinement. Production remains unchanged.

Preview: http://127.0.0.1:3000

[Matching before-and-after gallery](index.html) covers the hero, project section, About, four case studies, four application entry points, and a representative study workspace at desktop/mobile sizes. Additional homepage comparisons cover 320, 768, and 1024px. Captures are authentic browser renders, saved here as compact WebP copies. Original PNGs and detailed test logs are in `/private/tmp/portfolio-cohesion-review` for this session.

## Audit and direction

The starting point had a dark homepage but light About/case-study pages, light application navigation, square green actions on some pages and rounded actions on others, repeated preview labels, nested screenshot frames, and a separately styled research tool. This made otherwise functional routes feel unrelated.

The unified direction uses charcoal `#111214`, neutral secondary/elevated surfaces, near-white text, one sage accent, locally hosted Geist, a 1160px grid, a predictable type/spacing scale, rounded actions, subtle separators, and consistent focus/pressed feedback. Application workspaces retain their individual product identities inside an explicit CSS token boundary.

[Dennis Snellenberg's live portfolio](https://www.dennissnellenberg.com/) informed large image-led composition, confident typography, minimal navigation, and the relationship between project exploration and contact. A browser screenshot was retained in `/private/tmp/portfolio-cohesion-review/dennis-reference.png`. No branding, text, assets, custom cursor, or page transition was copied. The Primefold screenshot itself was not present in the supplied attachment folder; its atmospheric photography, dark overlays, and restrained navigation were interpreted from the written brief.

## Shared foundation and components

- `app/portfolio-tokens.css`: one source for brand colors, semantic aliases, typography, spacing, radii, focus, duration, and easing. Duplicate root palettes and homepage-only theme overrides were removed.
- `app/portfolio-interactions.css`: shared navigation, action hierarchy, About and case-study layout, section navigation, footer, and loading presentation.
- `AppGuide`: consistent product name, factual purpose, Portfolio link, Case study link, and keyboard-focusable Open workspace action for all four applications.
- `PortfolioLoading`: shared root/application loading view, readable status, and full-screen space reservation to keep the footer out of the initial loading viewport.
- `AboutPreview`: a concise personal bridge from selected work to About/contact.
- Existing `ProjectPreview` and screenshot pipeline: one natural-ratio image frame and full-size inspection, with redundant preview headers removed.

## Improvements by page

- **Homepage:** near-viewport cinematic hero; concise product/engineering positioning; visible work/resume actions; credited existing licensed Exposure sample photography; continuous dark transition into four editorial project rows; About preview; purposeful contact ending.
- **Selected work:** full-size flagship Clarity evidence view, consistent supporting rows, simple image frames, clear case/demo actions, retained factual audience/role/design-decision/status information. No fictional interface was added.
- **About:** the same dark brand, type scale, grid, and rounded resume action; engineering, computer science, and photography copy remains accurate. Narrow-screen headings were edited to avoid isolated words.
- **Four case studies:** shared dark introduction, factual role/tools/timeline, large authentic product visual, readable 760px article, restrained image framing, consistent prototype actions, accessible section navigation, and matched footer. Existing limitations and lack of participant research remain explicit.
- **Four apps:** one dark portfolio context bar leads into the original Clarity, TransitFlow, Muse, or Exposure interface. Internal application colors, business logic, APIs, imports, exports, storage, citations, and transit planning were preserved.
- **Study tools:** route-owned dark styles, matching controls and typography, simpler section framing, readable forms, and retained local-only session/CSV behavior. No participant results or metrics were fabricated.
- **Loading and interaction:** consistent status layout and reserved viewport space; visible keyboard focus; active navigation and case sections; Escape/focus return; restrained hover and pressed feedback; reduced-motion support. Essential content never depends on animation.

## Changed files

Shared styles: `app/portfolio-tokens.css` (new), `app/globals.css`, `app/portfolio-interactions.css`, `app/creative-polish.css`, `app/interview-ready.css`, `app/hero-refinement.css`, `app/selected-work.css`, and `app/study.css` (new).

Pages: `app/layout.tsx`, `app/page.tsx`, `app/about/page.tsx`, `app/loading.tsx` (new), `app/lab/loading.tsx`, and `app/study/[slug]/page.tsx`. The existing shared case template receives the unified presentation through its shared styles.

Components: `components/about-preview.tsx` (new), `components/portfolio-loading.tsx` (new), `components/app-guide.tsx`, `components/project-preview.tsx`, and visible labels in `components/usability-study.tsx`.

QA: `tests/browser/apps.spec.cjs` now waits for actual image readiness after stage changes before asserting geometry; the overflow and broken-image requirements remain unchanged. This fixes a reproduced image-loading race in the Exposure delivery screenshot check. Temporary test copies redirected artifacts outside historical tracked screenshots. This review folder contains visual evidence and summary JSON.

## Verification

- `npm run build`: passed on the cohesive production build.
- `npm run lint`: passed; this repository configures lint as `tsc --noEmit`.
- Explicit `npx tsc --noEmit`: passed.
- All four existing non-browser suites: GTFS fixtures, creative checks, design integration contracts, and case-study quality checks passed through `npm run test:all`.
- Existing Playwright suite: **39/39 passed**, including application workflows, import/export byte checks, persistence, route planning, citations, failure recovery, mobile composition, and four application accessibility audits.
- Existing standalone Clarity demo/API, citation inspection, and TransitFlow stop-selector checks passed. Optional synthesis behavior was checked through the existing controlled configuration/fallback tests; no live model output is claimed.
- Full-site review: **60 route/width combinations** across homepage, About, four cases, four apps, and both study routes at **320, 390, 768, 1024, and 1440px**. No horizontal overflow; shared header/footer/body use the same dark palette; application palettes were verified unchanged.
- **30 page-level axe WCAG A/AA audits** returned no violations, in addition to the existing application audits. Both study forms also passed audits and save/restore/edit/CSV checks at four widths in isolated test contexts. Test records were labeled as automated functional verification, never participant findings.
- Keyboard checks passed: skip link, mobile menu Tab/Enter/Escape and focus return, client navigation/active menu state, Work anchor focus, case-section destination focus, case-menu Escape, app workspace focus, and resume access.
- Image-backed hero text contrast was checked against rendered pixels beneath actual text-line rectangles at all five widths. The minimum measured ratio was **6.05:1**; brighter credit placement and narrow headline wrapping were corrected before the final captures.
- `git diff --check`: passed. Resume, API contracts, application business logic, existing image assets, and historical screenshot folders are unchanged.

## Lighthouse follow-up

The existing four-application Lighthouse audit completed on the final production build. These are local automated audit measurements, not participant or business outcomes:

| Application | Performance | Accessibility | LCP | CLS |
| --- | ---: | ---: | ---: | ---: |
| Exposure | 100 | 100 | 1.9 s | 0.026 |
| Muse | 99 | 100 | 2.0 s | 0 |
| TransitFlow | 89 | 100 | 3.8 s | 0.001 |
| Clarity AI | 100 | 100 | 0.9 s | 0.006 |

The first audit caught the shared loading fallback exposing the footer before taller application content streamed in. Reserving a viewport for that fallback removed the observed footer shift without changing application logic. TransitFlow still carries the cost of its external map/feed on initial load; the audit is a single local run, not a field-performance guarantee.

## Limitations

The Primefold attachment was unavailable; only its written direction could be used. The background is visibly credited third-party sample photography from the existing licensed collection, not Daven's photography. Automated audits and functional browser checks are not participant usability research or a complete assistive-technology evaluation. Live transit availability and external map-tile response times depend on upstream services; existing honest error/sample paths remain intact. There is no separate ESLint setup in this repository.

The earlier `docs/qa/dark-homepage-hero` folder records the previous isolated-hero iteration. This report and gallery supersede it for the complete-site review.
