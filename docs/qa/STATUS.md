# Application overhaul — verified QA

All four application redesigns are implemented and verified against the optimized production build. No participant usability outcomes are claimed.

## Checks completed

- `npm run lint`: passed (TypeScript).
- `npm run test:gtfs`: passed, including the opt-in sample through the actual planning engine.
- `npm run test:creative`: passed (21 bundled references, four apps, résumé).
- `npm run test:design`: passed.
- `npm run test:case-study`: passed.
- `npm run build`: passed. Existing portfolio CSS compatibility warnings remain non-blocking.
- `npm run test:browser`: **39 passed, zero skipped, zero flaky, zero unexpected failures**.
- axe WCAG A/AA audits: **zero violations** in the four audited initial states.

The prior Exposure timeout passed on isolated rerun and in the final complete run. The final report is `browser-results.json`.

## Functional verification

- **Exposure:** imported three originals, favorited two, reviewed and rated them, downloaded a ZIP, and verified its two selected image files byte for byte. Uploaded originals and selections survived refresh and migration of old sample imagery. Portrait framing, keyboard focus, mobile swipe, approvals, and failed-import handling passed.
- **Muse:** discovered a reference, saved it to a new board, moved and resized it, exercised undo/redo, added a note, exported a 2020 × 1510 PNG, and verified persistence after refresh and moving between boards.
- **TransitFlow:** planned direct and transfer journeys using validated synthetic GTFS fixtures through the actual planner, selected a route on the map, changed destination and verified new directions, swapped locations, and recovered from a simulated feed outage. This does not verify current agency departures.
- **Clarity AI:** asked a sample question, inspected an inline citation and highlighted passage, saved/reopened the answer with its evidence, added and retrieved a new source, exercised follow-up and error recovery, and verified source persistence.

## Mobile Lighthouse measurements

| App | Performance | Accessibility |
| --- | ---: | ---: |
| Exposure | 97 | 100 |
| Muse | 99 | 100 |
| TransitFlow | 88 | 100 |
| Clarity AI | 100 | 100 |

These are local production-build mobile simulations, not field metrics or guarantees. Raw reports and the measurement summary are in this directory. TransitFlow remains below the requested 90 performance target; its map initialization and external map-tile loading remain a limitation. All applications exceed the 95 accessibility target in these measurements.

Reproduce against a running production server with `npm run test:lighthouse`. Chrome must be installed; `CHROME_PATH` may specify its location.

## Visual review

Screenshots cover all requested sizes: 1440 × 900, 1280 × 800, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844, and 375 × 812. Additional captures cover Exposure review, populated delivery and client review; Muse preview, boards and canvas; TransitFlow results; Clarity evidence; and responsive homepage/case studies. Screenshots were reviewed for framing, overflow, hierarchy, controls, and responsive behavior.

- [Exposure before/after](../../public/design-review/exposure-comparison.jpg)
- [Muse before/after](../../public/design-review/muse-comparison.jpg)
- [TransitFlow before/after](../../public/design-review/transitflow-comparison.jpg)
- [Clarity AI before/after](../../public/design-review/clarity-ai-comparison.jpg)

Full captures are in `public/design-review/before/` and `public/design-review/after/`. Homepage previews use responsive captures of the actual applications. Licensed sample photography is credited in [IMAGE-CREDITS.md](../IMAGE-CREDITS.md), and is not represented as Daven’s work.

## Product boundaries

Exposure originals stay in IndexedDB and client proofing is device-local. Muse has a bounded local canvas and browser-storage quotas. TransitFlow uses published schedules, never live predictions; its opt-in sample is synthetic and unsuitable for travel. Clarity handles text sources; AI synthesis requires a configured server key, with evidence search available without it. No interviews, participant outcomes, or measured usability gains are fabricated.
