import type { DemoSlug } from '@/lib/demo-guides';

export type FeatureChapter = {
  id: string;
  label: string;
  kicker: string;
  title: string;
  description: string;
  screenKind: 'phone' | 'interactive';
  screenIndex?: number;
  interactiveWidget?:
    | 'clarity-citation'
    | 'transit-route'
    | 'muse-collect'
    | 'exposure-rate'
    | 'roll-contributors'
    | 'roll-reveal';
};

export type ProductChaptersConfig = {
  slug: DemoSlug;
  productName: string;
  heading: string;
  intro: string;
  accent: string;
  ctaLabel: string;
  ctaHref: string;
  honestNote: string;
  chapters: FeatureChapter[];
};

export const productChapters: Record<DemoSlug, ProductChaptersConfig> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    productName: 'Clarity AI',
    heading: 'Explore Clarity AI in four chapters.',
    intro: 'Follow a research question from source collection to verified inline evidence.',
    accent: '#8fb4d6',
    ctaLabel: 'Open Clarity AI',
    ctaHref: '/lab/clarity-ai',
    honestNote: 'Uses fictional sample research notes. Evidence search runs without a paid AI API key.',
    chapters: [
      {
        id: 'gather',
        label: 'Bring research together',
        kicker: 'Chapter A · Sources',
        title: 'Every source inside one calm library.',
        description:
          'Paste notes or import plain-text documents into a single workspace where included and excluded scopes stay obvious.',
        screenKind: 'phone',
        screenIndex: 1,
      },
      {
        id: 'ask',
        label: 'Ask better questions',
        kicker: 'Chapter B · Retrieval',
        title: 'Direct passages, never invented summaries.',
        description:
          'Deterministic retrieval matches passages from your selected documents and reports exact source coverage counts.',
        screenKind: 'phone',
        screenIndex: 2,
      },
      {
        id: 'follow',
        label: 'Follow the evidence',
        kicker: 'Chapter C · Closer look',
        title: 'Tap a citation to highlight its source.',
        description:
          'Try the interactive citation preview beside this chapter. Selecting [S1] or [S2] highlights the supporting sentence in context.',
        screenKind: 'interactive',
        interactiveWidget: 'clarity-citation',
      },
      {
        id: 'organize',
        label: 'Compare & organize',
        kicker: 'Chapter D · Saved findings',
        title: 'Keep evidence tied to every saved answer.',
        description:
          'Compare multiple excerpts side-by-side and save findings locally without losing citation provenance on reload.',
        screenKind: 'phone',
        screenIndex: 4,
      },
    ],
  },
  transitflow: {
    slug: 'transitflow',
    productName: 'TransitFlow',
    heading: 'Explore TransitFlow in four chapters.',
    intro: 'See how published Blacksburg schedules become clear, map-synced journeys.',
    accent: '#4ca68f',
    ctaLabel: 'Plan a journey',
    ctaHref: '/lab/transitflow',
    honestNote: 'Scheduled sample timetable only — never live GPS tracking or real-time delay alerts.',
    chapters: [
      {
        id: 'find',
        label: 'Find your route',
        kicker: 'Chapter A · Stops',
        title: 'Clear From / To planning without clutter.',
        description:
          'Search published stops with stable GTFS IDs, swap directions with one tap, or pick a date in America/New_York.',
        screenKind: 'phone',
        screenIndex: 1,
      },
      {
        id: 'journey',
        label: 'See the journey',
        kicker: 'Chapter B · Closer look',
        title: 'Trace the route geometry leg by leg.',
        description:
          'Replay the simplified two-leg schematic below to see how origin, transfer, and destination stay visually anchored.',
        screenKind: 'interactive',
        interactiveWidget: 'transit-route',
      },
      {
        id: 'transfer',
        label: 'Understand every transfer',
        kicker: 'Chapter C · Details',
        title: 'Separate boarding, waiting, and arrival.',
        description:
          'Expand a journey card to inspect intermediate stops and same-stop wait time before stepping out the door.',
        screenKind: 'phone',
        screenIndex: 4,
      },
      {
        id: 'keep',
        label: 'Keep your plans',
        kicker: 'Chapter D · Saved trips',
        title: 'Save frequent routes and re-check dates.',
        description:
          'Frequent campus trips stay stored locally with honest prompts to re-verify schedules whenever feed dates shift.',
        screenKind: 'phone',
        screenIndex: 5,
      },
    ],
  },
  muse: {
    slug: 'muse',
    productName: 'Muse',
    heading: 'Explore Muse in four chapters.',
    intro: 'Move smoothly from finding visual inspiration to arranging a finished moodboard.',
    accent: '#c99f7c',
    ctaLabel: 'Open the Muse studio',
    ctaHref: '/lab/muse',
    honestNote: 'Reduced interactive preview — full drag, resize, undo/redo, and PNG export live inside /lab/muse.',
    chapters: [
      {
        id: 'discover',
        label: 'Find inspiration',
        kicker: 'Chapter A · Discover',
        title: 'Give imagery room to breathe.',
        description:
          'A calm, intrinsic-ratio gallery keeps typography and photography uncropped while category filters stay one tap away.',
        screenKind: 'phone',
        screenIndex: 0,
      },
      {
        id: 'collect',
        label: 'Collect ideas',
        kicker: 'Chapter B · Closer look',
        title: 'Save a reference directly into a collection.',
        description:
          'Try saving the sample reference into Quiet structures below to preview how collection confirmation connects Discover to Boards.',
        screenKind: 'interactive',
        interactiveWidget: 'muse-collect',
      },
      {
        id: 'studio',
        label: 'Make it yours',
        kicker: 'Chapter C · Studio',
        title: 'Arrange images and notes in space.',
        description:
          'Contextual selection reveals resize, layer, and undo tools only when needed—keeping the moodboard surface quiet.',
        screenKind: 'phone',
        screenIndex: 4,
      },
      {
        id: 'export',
        label: 'Create & export',
        kicker: 'Chapter D · Portability',
        title: 'Export a crisp PNG or editable JSON backup.',
        description:
          'Everything persists locally in your browser with portable exports ready for creative decks or later edits.',
        screenKind: 'phone',
        screenIndex: 5,
      },
    ],
  },
  exposure: {
    slug: 'exposure',
    productName: 'Exposure',
    heading: 'Explore Exposure in four chapters.',
    intro: 'Follow a shoot from contact sheet to distraction-free review and final selects.',
    accent: '#e0c18d',
    ctaLabel: 'Review a photography session',
    ctaHref: '/lab/exposure',
    honestNote: 'Proofing is a browser-local simulation; original uploads export untouched via client-side ZIP.',
    chapters: [
      {
        id: 'frames',
        label: 'Every frame matters',
        kicker: 'Chapter A · Contact sheet',
        title: 'Minimal chrome around complete frames.',
        description:
          'Six bundled street photographs stay uncropped on a quiet near-black grid built for calm first impressions.',
        screenKind: 'phone',
        screenIndex: 0,
      },
      {
        id: 'review',
        label: 'Review with intention',
        kicker: 'Chapter B · Full-screen viewer',
        title: 'Step into the darkroom one frame at a time.',
        description:
          'Arrow keys, ratings, and filmstrip context let photographers cull quickly without losing visual rhythm.',
        screenKind: 'phone',
        screenIndex: 1,
      },
      {
        id: 'select',
        label: 'Make the selection',
        kicker: 'Chapter C · Closer look',
        title: 'Rate and pick with instant feedback.',
        description:
          'Try rating the demonstration frame and toggling Pick below to experience the selection feedback loop.',
        screenKind: 'interactive',
        interactiveWidget: 'exposure-rate',
      },
      {
        id: 'deliver',
        label: 'Deliver with clarity',
        kicker: 'Chapter D · Proofing & ZIP',
        title: 'Separate picks from client proofing decisions.',
        description:
          'Approve frames or request revisions locally before packaging exact original bytes and a CSV manifest.',
        screenKind: 'phone',
        screenIndex: 5,
      },
    ],
  },
  roll: {
    slug: 'roll',
    productName: 'ROLL.',
    heading: 'Explore ROLL in five chapters.',
    intro: 'See how scattered event photos become one shared roll, Reveal moment, and recap.',
    accent: '#e9a16b',
    ctaLabel: 'Create a ROLL album',
    ctaHref: '/lab/roll',
    honestNote: 'Demo Friends and Reveal run locally in this browser—no live multiuser cloud sync or accounts.',
    chapters: [
      {
        id: 'perspectives',
        label: 'Every perspective',
        kicker: 'Chapter A · Opening',
        title: 'Candid photography before interface chrome.',
        description:
          'An intimate photo-first opening frames shared experiences around friends instead of algorithmic feeds.',
        screenKind: 'phone',
        screenIndex: 0,
      },
      {
        id: 'album',
        label: 'One shared album',
        kicker: 'Chapter B · Gathering',
        title: 'Every friend’s roll in one quiet home.',
        description:
          'Featured weekend albums lead the viewport with clear member stacks, photo counts, and optional Reveal timing.',
        screenKind: 'phone',
        screenIndex: 1,
      },
      {
        id: 'together',
        label: 'Made together',
        kicker: 'Chapter C · Closer look',
        title: 'Filter by every friend’s eye.',
        description:
          'Switch Demo Friends below to see how one event splits naturally into distinct perspectives.',
        screenKind: 'interactive',
        interactiveWidget: 'roll-contributors',
      },
      {
        id: 'reveal',
        label: 'The Reveal',
        kicker: 'Chapter D · Signature moment',
        title: 'A shared pause before unlocking the night.',
        description:
          'Explicitly trigger the Reveal below to transition the hidden roll into the developed album.',
        screenKind: 'interactive',
        interactiveWidget: 'roll-reveal',
      },
      {
        id: 'relive',
        label: 'Relive it',
        kicker: 'Chapter E · Keepsake recap',
        title: 'Turn scattered shots into a calm story.',
        description:
          'Select favorites inside the local demo and export a 1080×1350 editorial recap PNG ready to share.',
        screenKind: 'phone',
        screenIndex: 8,
      },
    ],
  },
};
