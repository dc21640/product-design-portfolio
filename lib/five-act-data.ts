import type { DemoSlug } from '@/lib/demo-guides';
import type { SceneMeta } from '@/components/five-act-scenes';

export type FiveActData = {
  slug: DemoSlug;
  accent: string;
  eyebrow: string;
  title: string;
  headline: string;
  lead: string;
  heroImage: { src: string; width: number; height: number; alt: string; caption: string };
  problemHeadline: string;
  problemCopy: string;
  scenes: [SceneMeta, SceneMeta, SceneMeta];
  decisions: [
    { title: string; body: string; tradeoff: string },
    { title: string; body: string; tradeoff: string },
    { title: string; body: string; tradeoff: string },
  ];
  metadata: {
    role: string;
    tools: string;
    timeline: string;
    boundaries: string;
    beforeImage?: { src: string; alt: string; caption: string };
    afterImage?: { src: string; alt: string; caption: string };
  };
  handoffHeadline: string;
  handoffCopy: string;
  handoffCta: string;
  handoffNote: string;
  next: { href: string; category: string; title: string };
};

export const fiveActProjects: Record<DemoSlug, FiveActData> = {
  transitflow: {
    slug: 'transitflow',
    accent: '#4ca68f',
    eyebrow: 'TransitFlow · Blacksburg mobility',
    title: 'TransitFlow',
    headline: 'The city, made easier to navigate.',
    lead: 'Discover a clearer way to plan your journey across Blacksburg using published bus routes and schedules.',
    heroImage: {
      src: '/product-previews/transitflow-stops-desktop.webp',
      width: 2880,
      height: 1746,
      alt: 'TransitFlow interactive Blacksburg transit map built from published GTFS routes, stops, and schedule controls.',
      caption: 'Actual working web application · Published Blacksburg Transit GTFS schedules, not live tracking.',
    },
    problemHeadline: 'Getting there shouldn’t be the hard part.',
    problemCopy:
      'Interpreting bus corridors, identically named opposite-side stops, transfer waits, and service dates takes real effort—especially when timetables blur with live tracking promises.',
    scenes: [
      {
        pill: '1 · Choose stops',
        title: 'Choose where you’re going.',
        description: 'Pick published stops disambiguated by GTFS stop IDs and swap directions with one tap.',
      },
      {
        pill: '2 · See the route',
        title: 'See the entire journey.',
        description: 'Inspect published route geometry directly on the Blacksburg map—never a tiny generic schematic.',
      },
      {
        pill: '3 · Connections',
        title: 'Understand every connection.',
        description: 'Boarding, same-stop wait time, transfer leg, and scheduled arrival stay clear inside one card.',
      },
    ],
    decisions: [
      {
        title: 'Origin and destination first',
        body: 'Leading with From and To keeps riders focused on getting somewhere instead of parsing the entire GTFS network upfront.',
        tradeoff: 'Browsing route corridors without picking stops takes one extra step inside schedule details.',
      },
      {
        title: 'Routes anchored to geography',
        body: 'Selecting an itinerary highlights its corridor and pins directly on the map so direction and transfers make sense immediately.',
        tradeoff: 'On phones, the itinerary sheet shares screen height with the map via a collapsible drawer.',
      },
      {
        title: 'Scheduled, never pretended live',
        body: 'Every departure is labeled scheduled with strict service-calendar validation in America/New_York and an honest outage sample.',
        tradeoff: 'No delay predictions, live bus GPS positions, or unverified walking connections between separate stops.',
      },
    ],
    metadata: {
      role: 'Product design, information architecture, frontend & API implementation',
      tools: 'React, Next.js, TypeScript, Leaflet, OpenStreetMap, GTFS',
      timeline: '2026 — ongoing (Independent MVP)',
      boundaries:
        'Uses Blacksburg Transit’s published GTFS feed. No live bus tracking, delay estimates, pedestrian routing, or participant usability outcomes are claimed.',
      beforeImage: {
        src: '/design-review/before/transitflow-1440.png',
        alt: 'Earlier TransitFlow desktop interface before map-first redesign.',
        caption: 'Earlier iteration — preserved historical screenshot.',
      },
      afterImage: {
        src: '/product-previews/transitflow-stops-desktop.webp',
        alt: 'Current TransitFlow desktop interface with map-first layout.',
        caption: 'Current — focused From/To beside published GTFS map.',
      },
    },
    handoffHeadline: 'Now, find your way.',
    handoffCopy: 'Explore published Blacksburg bus schedules, compare routes, and plan your own journey.',
    handoffCta: 'Experience TransitFlow',
    handoffNote: 'Published schedules only — never live vehicle positions or real-time alerts.',
    next: { href: '/projects/clarity-ai', category: 'AI research · Web app', title: 'Clarity AI' },
  },

  'clarity-ai': {
    slug: 'clarity-ai',
    accent: '#8fb4d6',
    eyebrow: 'Clarity AI · Evidence-first research',
    title: 'Clarity AI',
    headline: 'Research that shows its work.',
    lead: 'Ask questions across your notes and inspect every supporting passage right beside the answer.',
    heroImage: {
      src: '/product-previews/clarity-ai-dark-desktop.webp',
      width: 2560,
      height: 1648,
      alt: 'Dark Clarity AI evidence-search workspace showing highlighted supporting passages beside inline citations.',
      caption: 'Actual working web application · Evidence-search mode using fictional sample notes.',
    },
    problemHeadline: 'An answer isn’t enough if you can’t check it.',
    problemCopy:
      'Switching tabs to verify claims breaks focus—and generic chat interfaces blur retrieved facts with model-generated summaries.',
    scenes: [
      {
        pill: '1 · Scope sources',
        title: 'Choose exactly what enters the search.',
        description: 'Include or exclude documents explicitly so outdated or deleted notes never bleed into findings.',
      },
      {
        pill: '2 · Follow citations',
        title: 'Inspect passages without losing your place.',
        description: 'Select [S1] or [S2] inline to highlight the exact supporting sentence in context.',
      },
      {
        pill: '3 · Compare & trust',
        title: 'Keep quoted evidence separate from synthesis.',
        description: 'Compare excerpts side-by-side with honest passage counts—never arbitrary confidence percentages.',
      },
    ],
    decisions: [
      {
        title: 'Inline passage highlighting',
        body: 'Citations open the matched sentence right inside the inspector instead of dropping readers into unanchored documents.',
        tradeoff: 'On narrow screens the inspector stacks below the result and shifts focus there cleanly.',
      },
      {
        title: 'Question-first workspace',
        body: 'The input leads immediately while source management remains searchable and collapsible on demand.',
        tradeoff: 'The browser-local MVP caps collections to small text sources without PDF OCR ingestion.',
      },
      {
        title: 'Honest mode transparency',
        body: 'Clearly distinguishes deterministic evidence search from optional server-side Claude synthesis.',
        tradeoff: 'Without an API key, visitors inspect direct quotes rather than generated prose.',
      },
    ],
    metadata: {
      role: 'Product design, interaction design, frontend prototype',
      tools: 'React, Next.js, TypeScript, local persistence, optional Claude API',
      timeline: '2026 — ongoing (Independent MVP)',
      boundaries:
        'Handles pasted text and small TXT/MD/CSV/JSON uploads in this browser. Sample notes are fictional; no usability metrics are claimed.',
      beforeImage: {
        src: '/design-review/before/clarity-ai-1440.png',
        alt: 'Historical Clarity AI desktop layout before dark refinement.',
        caption: 'Earlier iteration — preserved historical screenshot.',
      },
      afterImage: {
        src: '/product-previews/clarity-ai-dark-desktop.webp',
        alt: 'Current dark Clarity AI workspace with inline citation inspector.',
        caption: 'Current — dark evidence workspace with highlighted source passage.',
      },
    },
    handoffHeadline: 'Now, test it on real notes.',
    handoffCopy: 'Search the fictional sample collection or paste your own text to inspect citations directly.',
    handoffCta: 'Explore Clarity AI',
    handoffNote: 'Runs locally without a paid AI API key. Sample research notes are fictional.',
    next: { href: '/projects/muse', category: 'Creative tools · Visual discovery', title: 'Muse' },
  },

  muse: {
    slug: 'muse',
    accent: '#c99f7c',
    eyebrow: 'Muse · Creative discovery & boards',
    title: 'Muse',
    headline: 'Turn inspiration into something tangible.',
    lead: 'Collect visual references, arrange moodboards in space, and export crisp compositions locally.',
    heroImage: {
      src: '/product-previews/muse-desktop.webp',
      width: 1414,
      height: 1058,
      alt: 'Muse Studio moodboard canvas with arranged visual references and direction note.',
      caption: 'Actual working web application · Browser-local moodboard canvas with PNG & JSON export.',
    },
    problemHeadline: 'Saving inspiration shouldn’t be the dead end.',
    problemCopy:
      'Most bookmark tools trap references inside flat folders where you still have to move images elsewhere just to see how ideas relate.',
    scenes: [
      {
        pill: '1 · Discover',
        title: 'See the full reference before deciding.',
        description: 'Intrinsic-ratio photography and poster compositions stay uncropped inside a calm gallery.',
      },
      {
        pill: '2 · Collect',
        title: 'Save straight into an intentional board.',
        description: 'Preview attribution and destination before adding references into Quiet structures.',
      },
      {
        pill: '3 · Studio',
        title: 'Arrange images and notes in space.',
        description: 'Drag, resize, undo/redo, and export a shareable PNG or editable JSON backup.',
      },
    ],
    decisions: [
      {
        title: 'Image first, chrome on selection',
        body: 'Controls appear contextually when an element is selected so the moodboard never turns into a cluttered toolbar.',
        tradeoff: 'First-time users rely on concise contextual hints to discover resize handles and arrow nudging.',
      },
      {
        title: 'Bounded, predictable canvas',
        body: 'Keeping compositions bounded makes every item recoverable and keeps PNG export reliable.',
        tradeoff: 'Limits sprawling infinite-canvas murals in favor of calmer, tighter creative boards.',
      },
      {
        title: 'Local autosave & portability',
        body: 'Personal uploads and board edits persist in your browser with PNG and JSON backups.',
        tradeoff: 'No cloud accounts, public gallery links, or live multi-cursor collaboration.',
      },
    ],
    metadata: {
      role: 'Product design, interaction systems, frontend engineering',
      tools: 'React, Next.js, TypeScript, browser storage, canvas PNG export',
      timeline: '2026 — ongoing (Independent MVP)',
      boundaries:
        'Browser-local MVP using credited editorial photos and authored poster compositions. No external usability study outcomes are claimed.',
      beforeImage: {
        src: '/design-review/before/muse-1440.png',
        alt: 'Earlier Muse interface before streamlined Discover-to-Studio workflow.',
        caption: 'Earlier iteration — preserved historical screenshot.',
      },
      afterImage: {
        src: '/product-previews/muse-desktop.webp',
        alt: 'Current Muse Studio canvas with arranged references and note.',
        caption: 'Current — calm spatial canvas with portable exports.',
      },
    },
    handoffHeadline: 'Now, build your board.',
    handoffCopy: 'Explore Discover, arrange the sample Quiet structures board, and export your own PNG.',
    handoffCta: 'Create with Muse',
    handoffNote: 'Boards and personal uploads remain locally inside this browser.',
    next: { href: '/projects/exposure', category: 'Photography · Review & delivery', title: 'Exposure' },
  },

  exposure: {
    slug: 'exposure',
    accent: '#e0c18d',
    eyebrow: 'Exposure · Photography workflow',
    title: 'Exposure',
    headline: 'Every frame deserves a closer look.',
    lead: 'Review full-frame photographs without distraction, rate selects, and export untouched originals.',
    heroImage: {
      src: '/product-previews/exposure-desktop.webp',
      width: 2880,
      height: 2032,
      alt: 'Exposure near-black photography contact sheet showing six uncropped street photographs.',
      caption: 'Actual working web application · Original files stored in browser IndexedDB.',
    },
    problemHeadline: 'Judging a photograph starts with seeing all of it.',
    problemCopy:
      'Square crops chop off composition, while mixing internal culling ratings with client feedback makes final delivery messy.',
    scenes: [
      {
        pill: '1 · Contact sheet',
        title: 'Quiet dark surfaces around full frames.',
        description: 'Inspect an entire shoot in Fit mode before diving into one-by-one culling.',
      },
      {
        pill: '2 · Review',
        title: 'Rate and pick at keyboard speed.',
        description: 'Test live 1–5 star ratings and pick feedback right inside the full-frame reviewer.',
      },
      {
        pill: '3 · Proof & ZIP',
        title: 'Keep photographer picks separate from clients.',
        description: 'Simulate client approvals cleanly and package selected originals with a CSV manifest.',
      },
    ],
    decisions: [
      {
        title: 'Fit-mode photography by default',
        body: 'Portrait and landscape images preserve original aspect ratios across the grid, reviewer, and filmstrip.',
        tradeoff: 'Dark minimalist controls demand disciplined contrast and clear focus rings.',
      },
      {
        title: 'Keyboard speed + touch parity',
        body: 'Arrows, 1–5 ratings, P to pick, and X to reject work alongside visible buttons and touch swipe.',
        tradeoff: 'Shortcuts pause inside text inputs so revision notes never trigger accidental picks.',
      },
      {
        title: 'Real original-byte export',
        body: 'Uploaded files live in IndexedDB and export untouched via client-side ZIP with a CSV manifest.',
        tradeoff: 'Client proofing is a local simulation with no hosted sharing link or email delivery.',
      },
    ],
    metadata: {
      role: 'Product design, interaction design, frontend engineering',
      tools: 'React, Next.js, TypeScript, IndexedDB, fflate ZIP export',
      timeline: '2026 — ongoing (Independent MVP)',
      boundaries:
        'Bundled street samples are credited third-party images; uploaded files stay in browser IndexedDB. No real client delivery claimed.',
      beforeImage: {
        src: '/design-review/before/exposure-1440.png',
        alt: 'Earlier Exposure layout before darkroom simplification.',
        caption: 'Earlier iteration — preserved historical screenshot.',
      },
      afterImage: {
        src: '/product-previews/exposure-desktop.webp',
        alt: 'Current Exposure darkroom contact sheet.',
        caption: 'Current — full-frame photography contact sheet.',
      },
    },
    handoffHeadline: 'Now, make the final cut.',
    handoffCopy: 'Open the contact sheet, rate frames with keyboard shortcuts, and test local proofing and ZIP export.',
    handoffCta: 'Review with Exposure',
    handoffNote: 'Original uploads stay in IndexedDB; proofing is a local simulation.',
    next: { href: '/projects/roll', category: 'Fifth project · Shared mobile albums', title: 'ROLL.' },
  },

  roll: {
    slug: 'roll',
    accent: '#e9a16b',
    eyebrow: 'ROLL. · Shared photo albums',
    title: 'ROLL.',
    headline: 'Every perspective. One shared memory.',
    lead: 'Bring every friend’s frames from one shared night into a single private album—with optional delayed Reveal.',
    heroImage: {
      src: '/editorial/street-5.jpg',
      width: 1400,
      height: 933,
      alt: 'Warm dusk street flower shop representing the Blacksburg Autumn shared weekend album.',
      caption: 'Mobile product concept with a working browser-local demo (no live multiuser cloud sync).',
    },
    problemHeadline: 'Shared memories fragment across five phones.',
    problemCopy:
      'Group chats compress photos and bury favorite shots under replies, while public social feeds turn candid moments into performance.',
    scenes: [
      {
        pill: '1 · One album',
        title: 'A quiet container around one event.',
        description: 'Full-bleed photography, contributor stacks, and zero public likes or follower graphs.',
      },
      {
        pill: '2 · Together',
        title: 'Switch perspectives instantly.',
        description: 'Filter the sample weekend roll by each Demo Friend to see the event through their eye.',
      },
      {
        pill: '3 · The Reveal',
        title: 'A shared pause before unlocking the night.',
        description: 'Trigger the delayed Reveal locally to watch hidden frames develop into the finished roll.',
      },
    ],
    decisions: [
      {
        title: 'Private event containers',
        body: 'Organizing around trips and nights out protects candid memory keeping from algorithmic pressure.',
        tradeoff: 'No viral discovery loop exists—sharing stays intentionally invite-only.',
      },
      {
        title: 'Optional delayed Reveal',
        body: 'Holding frames back echoes developing film without punitive streaks or push-notification pressure.',
        tradeoff: 'Simultaneous unlocks across multiple phones would require a real-time backend.',
      },
      {
        title: 'Transparent privacy boundaries',
        body: 'Both concept and local demo surface visibility rules, local storage warnings, and deletion upfront.',
        tradeoff: 'Browser-local Demo Friends simulate collaboration without authenticated accounts or cloud sync.',
      },
    ],
    metadata: {
      role: 'Product concept, interaction design, frontend prototype',
      tools: 'React, Next.js, TypeScript, IndexedDB, HTML Canvas recap PNG',
      timeline: '2026 — ongoing (Independent concept & local demo)',
      boundaries:
        'Browser-local demo supports album CRUD, JPEG/PNG/WebP imports, Demo Friends, Replayable Reveal, and recap PNG export. No live cross-device sync or invitations exist.',
    },
    handoffHeadline: 'Now, start a roll.',
    handoffCopy: 'Create a local album, import photos, switch Demo Friends, trigger Reveal, and export a recap PNG.',
    handoffCta: 'Open ROLL',
    handoffNote: 'Browser-local demo only — no live multiuser accounts, invitations, or cloud sync.',
    next: { href: '/projects/transitflow', category: 'Mobility · Blacksburg GTFS', title: 'TransitFlow' },
  },
};
