# Portfolio visual refinement review

Branch: `refine/portfolio-visual-system`. Changes remain uncommitted; no push or deployment.

Preview: http://127.0.0.1:3000 . [Matching before-and-after gallery](index.html) includes homepage, About, and all four case studies at 390px and 1440px, with separate homepage viewport captures. These are authentic browser captures; WebP copies reduce review-file size. Original PNG captures and detailed test outputs are retained in `/private/tmp/portfolio-visual-review` for this session.

## References and direction

- [Emil Kowalski](https://emilkowal.ski/): restrained typography, grouped content, quiet navigation.
- [Rauno Freiberg](https://rauno.me/): deliberate composition, precise hover and focus feedback; no horizontal scrolling or decorative imitation.
- [Simon Pan listing](https://www.productdesignportfolios.com/portfolio/simon-pan): project presentation and storytelling from the supplied listing preview. His linked live domain returned an unknown-domain error, so a live case-study audit was unavailable.
- [Ryo Lu](https://ryo.lu/): personal identity through concise composition; no operating-system imitation.

Reference screenshots were captured before implementation in `/private/tmp/portfolio-visual-review/references`. Layouts, assets, text, and branding were not copied.

## Before and after

The mixed serif/system typography and competing portfolio style overrides now give way to one locally hosted Geist family, a predictable type and spacing scale, warm neutrals, and the existing forest-green accent. A compact two-column introduction puts the first project image inside the desktop viewport. The four projects use image-led editorial rows, with a full-width Clarity evidence interaction and compact supporting metadata. Screenshots keep their intrinsic ratios and offer full-size inspection.

About and the shared case template use the same typography and grid. Case text has a 760px maximum reading width; navigation, factual constraints, alternatives, reflections, and independent-MVP status remain clear. Nested workflow and iteration cards became simple lists and comparison rows. Case navigation now moves keyboard focus to every destination.

Current Clarity desktop/mobile evidence views and the published TransitFlow stop-selection view were captured from the real functioning applications. Clarity retains its fictional-source and evidence-only disclosures. Existing screenshots remain available; Muse and Exposure imagery retains complete frames. Application functionality, APIs, resume content, routes, and storage were preserved.

## Files changed

- `app/layout.tsx`, `public/fonts/geist-latin.woff2`, `public/fonts/Geist-OFL.txt`: local variable font and license.
- `app/globals.css`, `app/portfolio-interactions.css`, `app/hero-refinement.css`, `app/selected-work.css`, `app/creative-polish.css`, `app/interview-ready.css`: shared tokens, consolidated portfolio styles, responsive layouts, image presentation, and application typography isolation.
- `app/page.tsx`, `app/about/page.tsx`, `app/projects/[slug]/page.tsx`: concise introductions and consistent presentation.
- `components/selected-work.tsx`, `components/footer.tsx`, `components/case-navigation.tsx`, `components/redesign-story.tsx`: editorial composition, quieter labels, reading hierarchy, and keyboard destinations.
- `lib/product-screenshots.ts`, three new `public/product-previews/*evidence*.webp` / `*stops*.webp` assets: accurate screenshot dimensions, paths, descriptions, and refreshed captures.
- This review folder: matching screenshots and gallery.

## Verification

- `npm run test:all`: passed TypeScript (`lint` is configured as `tsc --noEmit`), GTFS fixtures, creative checks, screenshot/integration contracts, and case-study checks.
- `npm run build`: passed; all existing portfolio, application, study, and API routes retained. Rebuilt after the final keyboard-focus adjustment.
- Existing Playwright suite: **39/39 passed** on the production build, including imports, persistence, exports, route planning, citation retrieval, error recovery, and four application accessibility audits. Assertions were unchanged; a temporary copy redirected screenshot/report outputs outside historical tracked artifacts.
- Existing dedicated `clarity-demo.cjs`, `clarity-citations.cjs`, and `transit-stop-selection.cjs`: passed, including their API, keyboard, responsive, and accessibility assertions. Output paths were redirected outside historical artifacts.
- Portfolio responsive review: all six pages checked at **320, 390, 768, 1024, and 1440px**; no horizontal overflow or broken loaded images. First project imagery remains inside the 1024px and 1440px initial desktop viewport.
- Portfolio accessibility: 12 axe WCAG A/AA audits across the six pages at 390px and 1440px returned no violations. Keyboard checks cover skip navigation, mobile-menu Escape/focus return, case-menu Escape, every case-section focus destination, and the resume response.
- Matching desktop/mobile captures reviewed for typography, alignment, image framing, and whitespace. Reduced-motion settings were used throughout browser QA; CSS preserves the reduced-motion overrides.
- `git diff --check`: passed. No application logic, API routes, resume files, or existing tests changed.

## Remaining limits

No blocking design or automated accessibility issues were found in the checked pages. Automated audits cannot replace assistive-technology or participant testing. Existing application research limitations remain explicit. AI synthesis fallback/configuration tests use controlled mocks; no live model response or usability outcome is claimed. The repository has no separate ESLint command. The production build reports existing Autoprefixer compatibility warnings for legacy `align-items: start` rules in retained application/illustration styles; compilation succeeds.
