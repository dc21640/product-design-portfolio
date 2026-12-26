# Clarity demo review

Scope: Clarity AI's interactive demonstration, its API, source fixtures, styles, and tests. No portfolio homepage, other project, or case-study content was changed.

## Authentic captures

`before/` contains screenshots of the functioning application built from commit `014db8c`, captured before editing. `after/` contains screenshots of the updated application. Both use the bundled fictional documents and actual evidence-retrieval API handler, at 375, 768, and 1440 pixels. Screenshots are retained as captured; interfaces were not generated or composited.

After states include initial, response, citation inspection, empty query, empty collection, loading, no results, and recoverable error. The loading state uses a delayed request; the recoverable error uses an injected HTTP 503 to verify recovery. These are deliberate test conditions, not claims about a production outage. Fictional sources do not represent actual participant research.

## Verification

- `npm run test:all`
- `npm run build`
- `node tests/clarity-demo.cjs` (after building)

The dedicated test hydrates the real production build in isolated headless Chrome. Network requests are intercepted from local build files, and evidence searches invoke the real built route handler. No localhost server is used. It covers grounded example queries, unsupported questions, validation, loading, recovery, keyboard submission and citation inspection, saved responses, imported documents, persistence, empty-library recovery, overflow and WCAG accessibility checks at all three widths.

Optional synthesis has an existing Anthropic implementation. No key or model was configured in the review environment, so the actual UI explains its unavailability and exposes no synthesis button. Evidence search always avoids model calls. Synthesis requires both `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`, plus an explicit user action. Provider success, invalid citations, and service failure are tested with mocked responses; no live model output or capability is claimed. Evidence fallbacks retain the exact no-model disclosure.

No push or deployment was performed.
