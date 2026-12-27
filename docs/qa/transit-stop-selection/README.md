# TransitFlow stop selection

Only origin/destination selection and its related validation, styling, and tests were changed. The GTFS API, scheduled-route algorithm, map rendering, location-permission behavior, route filter, and remaining page were preserved.

## Authentic data and captures

`published-network.json` is the actual JSON returned by the existing production `/api/transit/network` endpoint during this review. It identifies the original source as `https://www.bt4uclassic.org/gtfs/google_transit.zip`. The response contains 296 published stops and 24 routes. The unchanged Blacksburg route-code filter makes 232 of those stops available to both selectors. This QA snapshot is not used as runtime data; the app continues loading its existing API.

`before/` contains the original native selectors, captured from the functioning build at commit `11f913d` before editing, at 320, 375, and 1440 pixels. Each native selector contained 232 stops plus its placeholder. The operating-system native popup is not included in Chromium screenshots; the native-selector captures retain the genuine interface, without fabricating a popup. Map tiles were blocked during isolated checks, so the original map-background-unavailable message is visible in full-page captures. Route geometry remained functional.

`after/` contains the actual revised selector while filtering, after selecting published stops, with no matches, and with identical selections, at those same widths. Screenshots use the published stop snapshot above, not invented stop names or generated interfaces.

## Interaction and checks

- Name fragments and stop IDs filter the actual available stops. Multi-word searches match all entered fragments, without requiring adjacent words.
- Arrow keys navigate results; Enter commits a highlighted stop. Escape and Tab dismiss results without committing an unfinished query. Tab moves focus normally.
- Editing a selected value clears its committed ID and old route results. Clear buttons retain input focus. Selected names and IDs remain readable below each field.
- Missing selections and identical origin/destination receive explicit feedback. Swap exchanges the committed IDs, updates both visible fields, and announces the change.
- Options have at least 56px height, controls at least 44px, and labels wrap without horizontal scrolling.

Validation commands:

```
npm run test:all
npm run build
node tests/transit-stop-selection.cjs
```

The dedicated browser check hydrates the real build through local-file interception in isolated Chrome, with no localhost server or external navigation. At 320, 375, 768, and 1440 pixels it verifies name/ID matching, available options, ARIA state, keyboard selection, Tab and Escape, clearing, swap, validation, touch selection/target sizes, overflow, accessibility, map-to-origin selection, and invalidation of old route results.

Route regression uses the existing clearly labeled synthetic four-stop sample and the unchanged production route handler: A → D still returns its 09:42 transfer arrival, A → C remains a direct trip, and C → A has no route. This verifies deterministic planner behavior without claiming a current published-service journey or adding sample stops to the published data.

No push or deployment was performed during implementation.
