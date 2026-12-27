# Clarity citation inspection review

The original citation interaction was captured before editing, from the working production build at commit `2be9ab8`. `before/inspection-{320,375,1440}.png` shows that interaction. `after/` retains the revised interaction at the same widths, including the expanded original source. `multiple-passages-1440.png` shows navigation through the actual retrieved passages.

All captures use the real bundled fictional sample documents and the real evidence retrieval API. No interfaces, documents, citations, page numbers, or results were generated for these screenshots. The fictional-content and evidence-only disclosures remain visible.

## Interaction

Selecting a citation opens a dedicated evidence region next to the response on desktop, or an inline expansion below it on mobile. The region shows the source name, highlighted excerpt, original question, mode disclosure, and optional full source text. Passage navigation uses the evidence list actually returned by search; its passage count describes that list, not document pages. The source schema contains no page or line metadata, so none is invented or displayed.

Return controls and Escape restore focus to the precise initiating citation. The view is nonmodal, so the response remains available to keyboard users. Whitespace-normalized excerpts map back to original source characters for highlighting. Saved excerpts remain inspectable if their originals have been removed, with an explicit unavailable-original notice.

## Checks

- `npm run test:all`
- `npm run build`
- `node tests/clarity-citations.cjs`
- `CLARITY_QA_OUTPUT=/private/tmp/clarity-citation-regression node tests/clarity-demo.cjs`

Browser checks use the real production build and API handler through local-file interception in isolated Chrome. No localhost server, external navigation, or deployment is involved. Checks cover 320, 375, 768, 1024, and 1440 pixels; correct source/excerpt mapping; passage navigation; opening with Enter and Space; Return and Escape; focus restoration; original question/response preservation; long whitespace-rich imported text; removed originals; overflow; and WCAG accessibility. The long imported-source fixture exists only in isolated test storage and is not added to the product or screenshot collection. The earlier demo captures are preserved; regression captures go to the temporary directory above.
