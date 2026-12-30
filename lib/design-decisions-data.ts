import type { DemoSlug } from '@/lib/demo-guides';

export type DecisionAnnotation = {
  id: string;
  label: string;
  detail: string;
};

export type DesignDecisionItem = {
  id: string;
  shortLabel: string;
  title: string;
  challenge: string;
  solution: string;
  rationale: string;
  tradeoff: string;
  demoHref: string;
  demoLabel: string;
  currentImage?: { src: string; width: number; height: number; alt: string; caption: string };
  beforeImage?: { src: string; width: number; height: number; alt: string; caption: string };
  rollScreenIndex?: number;
  annotations: DecisionAnnotation[];
};

export type ProjectDecisions = {
  slug: DemoSlug;
  heading: string;
  intro: string;
  accent: string;
  items: DesignDecisionItem[];
};

export const projectDecisions: Record<DemoSlug, ProjectDecisions> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    heading: 'Behind the interface',
    intro: 'Explore the decisions that shaped how Clarity AI keeps answers tied to original sources.',
    accent: '#8fb4d6',
    items: [
      {
        id: 'citations',
        shortLabel: 'Citation visibility',
        title: 'Keep supporting passages beside the answer',
        challenge:
          'When citations appear only as footnotes at the bottom of a summary, readers lose their place switching between claim and source.',
        solution:
          'Inline citation markers open the matching document right inside the Evidence panel and highlight the exact supporting passage.',
        rationale:
          'Keeping claim and source visible together lowers verification friction and turns source checking into a one-click habit rather than a separate chore.',
        tradeoff:
          'A split reading layout feels dense on smaller viewports, so narrow screens stack the inspector below the answer and move focus there on activation.',
        demoHref: '/lab/clarity-ai',
        demoLabel: 'Open Clarity AI evidence inspector',
        currentImage: {
          src: '/product-previews/clarity-ai-dark-desktop.webp',
          width: 2560,
          height: 1648,
          alt: 'Current dark Clarity AI workspace showing an evidence-search response beside its highlighted source passage.',
          caption: 'Current — dark evidence workspace with inline citation inspector.',
        },
        beforeImage: {
          src: '/design-review/before/clarity-ai-1440.png',
          width: 1440,
          height: 900,
          alt: 'Historical Clarity AI desktop layout captured before the dark refinement and inline citation pass.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'inline',
            label: 'Inline passage highlight',
            detail: 'Clicking [S1] opens the source and highlights the exact matched sentence rather than dumping an unanchored wall of text.',
          },
          {
            id: 'return',
            label: 'Return path',
            detail: 'A clear Return to citation action prevents readers from losing their research question while reading full document context.',
          },
        ],
      },
      {
        id: 'sources',
        shortLabel: 'Source organization',
        title: 'Put the question first and keep the library on demand',
        challenge:
          'An always-open sidebar packed with document controls made asking a first research question feel like configuring software.',
        solution:
          'The workspace leads with the question input and suggested prompts while keeping source management searchable, toggleable, and collapsible.',
        rationale:
          'First-time visitors can verify how evidence retrieval works immediately, while returning researchers retain precise include/exclude scope control.',
        tradeoff:
          'Power users editing many sources must open the library drawer first; the MVP caps documents to 8 text sources in browser storage.',
        demoHref: '/lab/clarity-ai',
        demoLabel: 'Try source management in Clarity AI',
        currentImage: {
          src: '/product-previews/clarity-ai-dark-desktop.webp',
          width: 2560,
          height: 1648,
          alt: 'Clarity AI question-first workspace with collapsible library and supporting passage.',
          caption: 'Current — question-first hierarchy with scoped library.',
        },
        beforeImage: {
          src: '/design-review/before/clarity-ai-1440.png',
          width: 1440,
          height: 900,
          alt: 'Earlier Clarity AI layout with permanent competing panels.',
          caption: 'Earlier iteration — competing permanent setup panels.',
        },
        annotations: [
          {
            id: 'scope',
            label: 'Explicit source scope',
            detail: 'Deleted or excluded sources never bleed into follow-up retrieval queries.',
          },
          {
            id: 'saved',
            label: 'Saved findings keep excerpts',
            detail: 'Saved answers store their supporting citations so research remains verifiable after a reload.',
          },
        ],
      },
      {
        id: 'trust',
        shortLabel: 'Evidence vs. synthesis',
        title: 'Never confuse retrieved passages with AI generation',
        challenge:
          'When no language-model API key is configured, generic chat UIs often imply an AI answer is missing or fake a confident summary.',
        solution:
          'Clarity AI explicitly labels evidence-search-only mode, reports verifiable passage/source counts, and reserves synthesis solely for optional server-side Claude responses.',
        rationale:
          'Honest system status builds more trust than arbitrary confidence percentages or simulated model output.',
        tradeoff:
          'Without a configured key, visitors receive direct quoted passages rather than prose synthesis—an intentional boundary to prevent hallucinated answers.',
        demoHref: '/lab/clarity-ai',
        demoLabel: 'Explore evidence-search mode',
        currentImage: {
          src: '/product-previews/clarity-ai-dark-desktop.webp',
          width: 2560,
          height: 1648,
          alt: 'Clarity AI showing explicit evidence-search-only banner above quoted passages.',
          caption: 'Current — explicit mode label separates search from AI synthesis.',
        },
        annotations: [
          {
            id: 'banner',
            label: 'Mode transparency',
            detail: 'States plainly when no AI model was used to generate the result.',
          },
          {
            id: 'counts',
            label: 'Verifiable coverage counts',
            detail: 'Shows matched passage and source counts instead of invented confidence scores.',
          },
        ],
      },
    ],
  },
  transitflow: {
    slug: 'transitflow',
    heading: 'Behind the interface',
    intro: 'Explore the decisions that turned raw Blacksburg GTFS data into a calm scheduled trip planner.',
    accent: '#4ca68f',
    items: [
      {
        id: 'planning',
        shortLabel: 'Plan vs. explore',
        title: 'Lead with From and To instead of the whole network',
        challenge:
          'Rendering dozens of bus routes and hundreds of stops at once overwhelms riders whose real job is simply getting from A to B.',
        solution:
          'A focused From / To form anchors the workspace beside the interactive map; network browsing and route keys stay tucked under schedule details.',
        rationale:
          'Organizing around the rider’s immediate task reduces decision fatigue while keeping geographic context permanently visible.',
        tradeoff:
          'Riders who want to browse route corridors before choosing stops need one extra tap into Schedule details.',
        demoHref: '/lab/transitflow',
        demoLabel: 'Open TransitFlow trip planner',
        currentImage: {
          src: '/product-previews/transitflow-stops-desktop.webp',
          width: 2880,
          height: 1746,
          alt: 'Current TransitFlow workspace with focused From and To picker beside the Blacksburg map.',
          caption: 'Current — focused From / To planner beside live-panning Leaflet map.',
        },
        beforeImage: {
          src: '/design-review/before/transitflow-1440.png',
          width: 1440,
          height: 900,
          alt: 'Earlier TransitFlow layout where stop exploration competed with trip planning.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'swap',
            label: 'One-tap swap & IDs',
            detail: 'Similarly named stops are disambiguated using stable GTFS stop IDs so riders never accidentally pick the wrong side of the street.',
          },
          {
            id: 'fallback',
            label: 'Honest outage sample',
            detail: 'If the agency feed is unavailable, a labeled synthetic timetable lets visitors test interactions without pretending it is real bus service.',
          },
        ],
      },
      {
        id: 'clarity',
        shortLabel: 'Scheduled clarity',
        title: 'Label every time as scheduled — never live',
        challenge:
          'Many student transit concepts blur published timetables with real-time GPS tracking, eroding trust when a bus runs early or late.',
        solution:
          'Explicit scheduled-only notices, service-date validation in America/New_York, and visible transfer wait times appear on every result card.',
        rationale:
          'Treating data boundaries as core product copy protects riders from making travel decisions on assumptions the feed cannot guarantee.',
        tradeoff:
          'The planner conservatively omits unverified walking transfers between separate stop IDs and does not show delay predictions.',
        demoHref: '/lab/transitflow',
        demoLabel: 'Compare scheduled trips',
        currentImage: {
          src: '/product-previews/transitflow-stops-desktop.webp',
          width: 2880,
          height: 1746,
          alt: 'TransitFlow clearly displaying date, Leave after time, and Published schedules label.',
          caption: 'Current — explicit America/New_York schedule picker and feed status.',
        },
        annotations: [
          {
            id: 'dates',
            label: 'Strict calendar rules',
            detail: 'Handles weekends, holidays, service exceptions, and post-midnight GTFS trips exceeding 24:00 without silently swapping dates.',
          },
        ],
      },
      {
        id: 'sync',
        shortLabel: 'Map & results sync',
        title: 'Keep selected itineraries tethered to the map',
        challenge:
          'A list of stop names means little if a rider cannot see which direction the bus travels or where a transfer occurs.',
        solution:
          'Selecting an itinerary clips and highlights only the active legs, pins origin, transfer, and destination markers, and fits the map viewport automatically.',
        rationale:
          'Spatial orientation confirms transfers immediately before the rider expands the full stop-by-stop breakdown.',
        tradeoff:
          'On mobile screens, a collapsible bottom sheet shares height with the map so users can focus on either without scrolling past the map.',
        demoHref: '/lab/transitflow',
        demoLabel: 'Inspect synced route map',
        currentImage: {
          src: '/product-previews/transitflow-stops-desktop.webp',
          width: 2880,
          height: 1746,
          alt: 'TransitFlow map highlighting published routes and stop markers beside trip controls.',
          caption: 'Current — route geometry and planner state stay synchronized.',
        },
        beforeImage: {
          src: '/design-review/before/transitflow-1440.png',
          width: 1440,
          height: 900,
          alt: 'Historical TransitFlow layout captured before synchronized map emphasis.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'legs',
            label: 'Color-coded leg geometry',
            detail: 'Two-leg trips visually separate the first bus, transfer wait time, and connecting route on both the card and map.',
          },
        ],
      },
    ],
  },
  muse: {
    slug: 'muse',
    heading: 'Behind the interface',
    intro: 'Explore how Muse bridges passive visual discovery with active moodboard composition.',
    accent: '#c99f7c',
    items: [
      {
        id: 'workflow',
        shortLabel: 'Discover → Create',
        title: 'Turn saving inspiration into the start of a board',
        challenge:
          'Bookmark tools trap visual references inside static folders where designers still have to export them elsewhere just to arrange ideas.',
        solution:
          'Three clear areas—Discover, Boards, and Studio—connect keyword search directly into editable spatial compositions.',
        rationale:
          'Making imagery primary in Discover and spatial grouping immediate in Studio completes the creative loop without switching apps.',
        tradeoff:
          'A bounded Studio canvas keeps every item recoverable and PNG export predictable, though it limits sprawling infinite-canvas murals.',
        demoHref: '/lab/muse',
        demoLabel: 'Open Muse Studio',
        currentImage: {
          src: '/product-previews/muse-desktop.webp',
          width: 1414,
          height: 1058,
          alt: 'Current Muse Studio canvas arranging visual references and a warm direction note.',
          caption: 'Current — calm spatial moodboard canvas with notes.',
        },
        beforeImage: {
          src: '/design-review/before/muse-1440.png',
          width: 1440,
          height: 900,
          alt: 'Historical Muse layout captured before the streamlined Discover-to-Studio workflow.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'context',
            label: 'Save with context',
            detail: 'Clicking an image reveals its title, tags, and credit before choosing a destination board or creating a new one.',
          },
        ],
      },
      {
        id: 'canvas',
        shortLabel: 'Canvas interaction',
        title: 'Show editing controls only when an element is selected',
        challenge:
          'Permanent toolbars draped over every tile obscure photography and turn a moodboard into a cluttered spreadsheet.',
        solution:
          'Pointer drag, aspect-locked corner resize, keyboard arrow nudging, layer order, and remove actions appear contextually for the selected item.',
        rationale:
          'Restrained chrome protects the visual composition while supporting mouse, trackpad, touch, and keyboard-only workflows.',
        tradeoff:
          'First-time visitors need subtle contextual guidance to discover corner handles and arrow-key nudging.',
        demoHref: '/lab/muse',
        demoLabel: 'Try arranging on the canvas',
        currentImage: {
          src: '/product-previews/muse-desktop.webp',
          width: 1414,
          height: 1058,
          alt: 'Muse board canvas keeping images uncropped without noisy per-item chrome.',
          caption: 'Current — quiet canvas with contextual tools on selection.',
        },
        annotations: [
          {
            id: 'undo',
            label: 'Undo / Redo history',
            detail: 'Meaningful moves, resizes, additions, removals, and note edits are reversible.',
          },
        ],
      },
      {
        id: 'persistence',
        shortLabel: 'Saving & export',
        title: 'Protect local creative work with honest autosave and export',
        challenge:
          'Nothing breaks trust faster than losing an arranged moodboard after refreshing or accidentally wiping an imported image.',
        solution:
          'Edits persist automatically in browser storage with truthful save status, plus one-click PNG export and editable JSON backup.',
        rationale:
          'Local portability lets recruiters and designers inspect real outputs without needing accounts or cloud sync.',
        tradeoff:
          'Browser storage quotas apply to personal uploads, and boards stay local to one device.',
        demoHref: '/lab/muse',
        demoLabel: 'Test PNG & JSON export',
        currentImage: {
          src: '/product-previews/muse-desktop.webp',
          width: 1414,
          height: 1058,
          alt: 'Muse moodboard ready for PNG and JSON export.',
          caption: 'Current — local persistence paired with PNG and JSON export.',
        },
        beforeImage: {
          src: '/design-review/before/muse-1440.png',
          width: 1440,
          height: 900,
          alt: 'Earlier Muse interface captured prior to persistence and export refinements.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'portable',
            label: 'Non-destructive backups',
            detail: 'Exporting a PNG produces a clean visual board while JSON preserves editable coordinates and notes.',
          },
        ],
      },
    ],
  },
  exposure: {
    slug: 'exposure',
    heading: 'Behind the interface',
    intro: 'Explore how Exposure puts full-frame photographs first from culling to original-file delivery.',
    accent: '#e0c18d',
    items: [
      {
        id: 'photo-first',
        shortLabel: 'Photography first',
        title: 'Preserve the whole frame before asking for judgment',
        challenge:
          'Fixed-height square crops chop off subjects and distort framing decisions when a photographer is judging composition.',
        solution:
          'Near-black quiet surfaces surround uncropped Fit-mode photography across the contact sheet, full-screen reviewer, and filmstrip.',
        rationale:
          'When chrome recedes, lighting, expression, and edge composition carry the review session.',
        tradeoff:
          'Compact dark controls demand disciplined contrast ratios and explicit keyboard focus indicators.',
        demoHref: '/lab/exposure',
        demoLabel: 'Open Exposure contact sheet',
        currentImage: {
          src: '/product-previews/exposure-desktop.webp',
          width: 2880,
          height: 2032,
          alt: 'Current Exposure dark contact sheet showing six complete street photographs.',
          caption: 'Current — photography-first dark contact sheet.',
        },
        beforeImage: {
          src: '/design-review/before/exposure-1440.png',
          width: 1440,
          height: 900,
          alt: 'Historical Exposure layout captured before full-frame darkroom simplification.',
          caption: 'Earlier iteration — preserved historical screenshot.',
        },
        annotations: [
          {
            id: 'fit',
            label: 'Fit by default',
            detail: 'Portrait and landscape images maintain their true aspect ratios without cropping subjects.',
          },
        ],
      },
      {
        id: 'culling',
        shortLabel: 'Fast culling',
        title: 'Pair keyboard speed with discoverable mouse and touch controls',
        challenge:
          'Moving through a full shoot with only a mouse is slow, yet shortcut-only tools lock out first-time visitors and touch users.',
        solution:
          'Arrow keys, 1–5 ratings, P to pick, and X to reject work alongside visible buttons, a filmstrip, and an optional shortcut guide.',
        rationale:
          'Every action stays fast for working photographers while remaining self-evident to anyone opening the app for the first time.',
        tradeoff:
          'Shortcuts intentionally pause whenever focus sits inside a text input so typing notes never triggers accidental picks.',
        demoHref: '/lab/exposure',
        demoLabel: 'Try full-screen Review',
        currentImage: {
          src: '/product-previews/exposure-desktop.webp',
          width: 2880,
          height: 2032,
          alt: 'Exposure library wired directly into keyboard-driven Review.',
          caption: 'Current — direct transition from Library into keyboard-first Review.',
        },
        annotations: [
          {
            id: 'filmstrip',
            label: 'Continuous filmstrip context',
            detail: 'Visible pick/rating markers keep photographers oriented inside the full shoot.',
          },
        ],
      },
      {
        id: 'separation',
        shortLabel: 'Photographer vs. client',
        title: 'Separate internal culling from client proofing and export',
        challenge:
          'Mixing photographer ratings with client approvals invites accidental overwrites and sends unculled frames into review.',
        solution:
          'Three distinct stages—Library, Review, and Delivery/Proofing—keep favorites, rejects, and client approvals separate, then ZIP exact stored original bytes.',
        rationale:
          'Clear stage boundaries reflect how real shoots move from raw edit to final selects without overpromising cloud portals.',
        tradeoff:
          'Client proofing is explicitly a browser-local simulation; real external galleries require authentication and hosted storage.',
        demoHref: '/lab/exposure',
        demoLabel: 'Preview proofing & ZIP export',
        currentImage: {
          src: '/product-previews/exposure-desktop.webp',
          width: 2880,
          height: 2032,
          alt: 'Exposure three-stage navigation separating Library, Review, and Delivery.',
          caption: 'Current — distinct stages with original-byte ZIP packaging.',
        },
        beforeImage: {
          src: '/design-review/before/exposure-1440.png',
          width: 1440,
          height: 900,
          alt: 'Earlier Exposure interface with competing workflow controls.',
          caption: 'Earlier iteration — competing status and workflow controls.',
        },
        annotations: [
          {
            id: 'zip',
            label: 'Exact original bytes',
            detail: 'Imported files live in IndexedDB and export untouched via client-side ZIP with a CSV manifest.',
          },
        ],
      },
    ],
  },
  roll: {
    slug: 'roll',
    heading: 'Behind the interface',
    intro: 'Explore the concept decisions behind ROLL—and how the browser-local demo brings them to life.',
    accent: '#e9a16b',
    items: [
      {
        id: 'private-albums',
        shortLabel: 'Private albums',
        title: 'Organize around shared events, not public feeds',
        challenge:
          'After a trip or celebration, photos scatter across group chats and compression strips quality while public feeds optimize for performance.',
        solution:
          'ROLL centers on private, invite-only event albums with full-bleed covers, member stacks, and zero follower counts or algorithmic feeds.',
        rationale:
          'A quiet event container prioritizes reliving memories with friends over broadcasting to strangers.',
        tradeoff:
          'No viral discovery loop exists—by design, growth depends on friends inviting friends to real moments.',
        demoHref: '/lab/roll',
        demoLabel: 'Open ROLL interactive demo',
        rollScreenIndex: 1,
        annotations: [
          {
            id: 'home',
            label: 'Event-first hierarchy',
            detail: 'Featured weekend roll leads the viewport immediately with contributors and Reveal timing visible at a glance.',
          },
        ],
      },
      {
        id: 'contributors',
        shortLabel: 'Contributors',
        title: 'Make every friend’s perspective easy to isolate',
        challenge:
          'In shared albums, everyone’s images blur together unless you can quickly credit and browse who shot what.',
        solution:
          'Color-coded contributor avatars, filter chips, and subtle viewer credit let participants jump between the whole event and one friend’s roll.',
        rationale:
          'Seeing the same night through four different eyes is the defining emotional value of a collaborative album.',
        tradeoff:
          'In the browser-local demo, switching contributors uses clearly labeled Demo Friends rather than real authenticated accounts.',
        demoHref: '/lab/roll',
        demoLabel: 'Try Demo Friends in ROLL',
        rollScreenIndex: 4,
        annotations: [
          {
            id: 'filter',
            label: 'Local state simulation',
            detail: 'Switching active contributor updates album counts, uploads, favorites, and reactions truthfully inside this browser.',
          },
        ],
      },
      {
        id: 'reveal',
        shortLabel: 'The Reveal',
        title: 'Hold back frames until everyone can relive the night together',
        challenge:
          'Checking photos piecemeal during an event pulls people out of the moment and spoils the joy of seeing the full collection.',
        solution:
          'An optional Delayed Reveal keeps frames tucked behind a calm film curtain until the host unlocks them—replayable inside the local demo.',
        rationale:
          'A gentle pause echoes developing a disposable camera without using punitive streaks or push-notification pressure.',
        tradeoff:
          'Some groups prefer instant sharing; Reveal is strictly optional per album, and multi-device simultaneous unlocks require a real backend.',
        demoHref: '/lab/roll',
        demoLabel: 'Replay Reveal in ROLL',
        rollScreenIndex: 7,
        annotations: [
          {
            id: 'replay',
            label: 'Honest local trigger',
            detail: 'Triggering Reveal unlocks real album state in the browser immediately; it never claims to sync across devices.',
          },
        ],
      },
      {
        id: 'privacy',
        shortLabel: 'Privacy controls',
        title: 'State sharing boundaries before someone joins or uploads',
        challenge:
          'Personal photography carries higher privacy stakes than public posts, yet apps routinely bury visibility rules inside settings.',
        solution:
          'Both the Invite concept and the browser-local demo surface exact visibility rules, contributor lists, deletion controls, and storage warnings upfront.',
        rationale:
          'Transparency earns trust—especially for personal camera-roll moments.',
        tradeoff:
          'True private cross-device sharing would require authenticated accounts, server-side membership ACLs, encrypted cloud storage, and revocation.',
        demoHref: '/mobile/roll',
        demoLabel: 'Inspect Invite & Privacy screens',
        rollScreenIndex: 10,
        annotations: [
          {
            id: 'local-only',
            label: 'Zero unapproved uploads',
            detail: 'The local demo stores imported photos solely in browser IndexedDB and warns that clearing site data removes them.',
          },
        ],
      },
    ],
  },
};
