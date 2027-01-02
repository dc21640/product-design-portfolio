export type LaunchSlug = 'clarity-ai' | 'muse' | 'exposure' | 'roll';

export type LaunchHighlight = {
  id: string;
  tag: string;
  caption: string;
  kind: 'zoom-image' | 'split-card' | 'metric-poster' | 'phone-pair';
  image: string;
  imageAlt: string;
  imagePos?: string;
  imageScale?: number;
  mobileImage?: string;
  overlayTitle?: string;
  overlayMeta?: string;
  overlayAccent?: string;
};

export type LaunchCloserItem = {
  id: string;
  label: string;
  summary: string;
  callout: string;
  origin: string;
  scale: number;
};

export type LaunchBentoTile = {
  value: string;
  accent?: boolean;
  title: string;
  body: string;
};

export type LaunchBeat = {
  title: string;
  note: string;
};

export type LaunchConfig = {
  slug: LaunchSlug;
  name: string;
  accent: string;
  accentDeep: string;
  accentGlow: string;
  onAccent: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  heroImageWidth: number;
  heroImageHeight: number;
  heroImageAlt: string;
  heroFrameBg: string;
  heroAspect?: string;
  heroFit?: 'contain' | 'cover';
  statementWords: string[];
  statementAccentFrom: number;
  highlightsTitle: string;
  highlights: [LaunchHighlight, LaunchHighlight, LaunchHighlight, LaunchHighlight];
  filmBeats: [LaunchBeat, LaunchBeat, LaunchBeat, LaunchBeat];
  mobileFilmTitle: string;
  mobileFilmStills: Array<{
    step: string;
    title: string;
    image?: string;
    alt?: string;
    body?: string;
  }>;
  closerTitle: string;
  closerImage: string;
  closerImageAlt: string;
  closerAspect?: string;
  closerFit?: 'contain' | 'cover';
  closerItems: [LaunchCloserItem, LaunchCloserItem, LaunchCloserItem, LaunchCloserItem];
  bentoTitle: string;
  bento: [
    LaunchBentoTile,
    LaunchBentoTile,
    LaunchBentoTile,
    LaunchBentoTile,
    LaunchBentoTile,
    LaunchBentoTile,
  ];
  handoffHeadline: string;
  handoffImage: string;
  handoffImageAlt: string;
  handoffCta: string;
  handoffHref: string;
  notesProblem: string;
  notesDecisions: [string, string, string];
  notesLimitations: [string, string, string];
  notesMeta: string;
  mobileConceptHref: string;
  studyHref?: string;
  nextHref: string;
  nextLabel: string;
};

export const LAUNCH_CONFIGS: Record<LaunchSlug, LaunchConfig> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    name: 'Clarity AI',
    accent: '#7ab8f5',
    accentDeep: '#4a85c5',
    accentGlow: 'rgba(92, 152, 224, 0.34)',
    onAccent: '#061220',
    heroTitle: 'Answers. With receipts.',
    heroSubtitle: 'Evidence-first research across your own documents.',
    heroImage: '/product-previews/clarity-ai-dark-desktop.webp',
    heroImageWidth: 2560,
    heroImageHeight: 1648,
    heroImageAlt: 'Clarity AI dark-mode evidence workspace showing highlighted source passage beside inline citation.',
    heroFrameBg: '#191a1d',
    heroAspect: '2560 / 1648',
    statementWords: ['An', 'answer', 'isn’t', 'enough', 'if', 'you', 'can’t', 'check', 'it.'],
    statementAccentFrom: 7,
    highlightsTitle: 'Get the highlights.',
    highlights: [
      {
        id: 'scope',
        tag: 'Sources',
        caption: 'Include or exclude notes before asking.',
        kind: 'zoom-image',
        image: '/product-previews/clarity-ai-dark-desktop.webp',
        imageAlt: 'Clarity AI evidence search header and question scope.',
        imagePos: '12% 18%',
        imageScale: 1.35,
      },
      {
        id: 'citations',
        tag: 'Citations',
        caption: 'Open [S1] without losing your place.',
        kind: 'split-card',
        image: '/product-previews/clarity-ai-dark-desktop.webp',
        imageAlt: 'Clarity AI inline citation inspector panel.',
        overlayTitle: '[S1] Read original source ↗',
        overlayMeta: 'Interview field notes · Fictional sample document',
        overlayAccent: 'Supporting passage highlighted inline',
      },
      {
        id: 'honest',
        tag: 'Mode',
        caption: 'Quoted evidence stays separate from AI prose.',
        kind: 'metric-poster',
        image: '/product-previews/clarity-ai-dark-desktop.webp',
        imageAlt: 'Clarity AI evidence-search mode notice.',
        overlayTitle: 'Evidence search only',
        overlayMeta: 'No AI model runs without an explicit API key. Direct quotes stay clearly labeled.',
      },
      {
        id: 'mobile',
        tag: 'Inspect',
        caption: 'Full context stays readable on small screens.',
        kind: 'phone-pair',
        image: '/product-previews/clarity-ai-dark-mobile.webp',
        mobileImage: '/product-previews/clarity-ai-dark-mobile.webp',
        imageAlt: 'Clarity AI mobile citation inspector highlighting a supporting passage.',
        overlayTitle: 'Traceable everywhere.',
        overlayMeta: 'Save answers, return to citations, and export findings directly from this browser.',
      },
    ],
    filmBeats: [
      { title: 'Ask a focused question', note: 'Starts with your question and selected sources' },
      { title: 'Scope your collection', note: 'Only included documents enter retrieval' },
      { title: 'Highlight the evidence', note: 'Exact matched sentences stand out in context' },
      { title: 'Inspect [S1] inline', note: 'Verify every quote right beside the answer' },
    ],
    mobileFilmTitle: 'From question to source.',
    mobileFilmStills: [
      {
        step: '01 · Ask',
        title: 'Start with a concrete research question.',
        body: '“What made verification difficult?” searches strictly across included documents in this browser.',
      },
      {
        step: '02 · Highlight',
        title: 'See exact passages pulled into view.',
        image: '/product-previews/clarity-ai-dark-desktop.webp',
        alt: 'Clarity AI highlighted supporting passage beside inline citation.',
      },
      {
        step: '03 · Inspect',
        title: 'Read the full source passage on mobile.',
        image: '/product-previews/clarity-ai-dark-mobile.webp',
        alt: 'Clarity AI mobile evidence inspector.',
      },
      {
        step: '04 · Honest mode',
        title: 'Evidence-only without a paid API key.',
        body: 'Clearly separates deterministic passage retrieval from optional server-side Claude synthesis.',
      },
    ],
    closerTitle: 'Built for verification.',
    closerImage: '/product-previews/clarity-ai-dark-desktop.webp',
    closerImageAlt: 'Zoomed inspection of the dark Clarity AI evidence workspace.',
    closerAspect: '2560 / 1648',
    closerItems: [
      {
        id: 'mode-banner',
        label: 'Explicit mode banner',
        summary: 'States plainly when no AI model was used so retrieved quotes are never confused with generated prose.',
        callout: 'Evidence search only',
        origin: '24% 20%',
        scale: 1.85,
      },
      {
        id: 'citation-chip',
        label: 'Anchored [S1] citation',
        summary: 'Opens the matched sentence directly inside the right-hand inspector without switching tabs.',
        callout: '[S1] Read original source ↗',
        origin: '16% 84%',
        scale: 1.95,
      },
      {
        id: 'passage-highlight',
        label: 'Line-level passage highlight',
        summary: 'Keeps the supporting sentence lit in context so readers judge relevance themselves.',
        callout: 'Supporting passage',
        origin: '82% 55%',
        scale: 1.85,
      },
      {
        id: 'full-source',
        label: 'Return & full-source toggle',
        summary: 'Expand the full document text inline or jump straight back to the citation button.',
        callout: 'Read full source text',
        origin: '82% 82%',
        scale: 1.9,
      },
    ],
    bentoTitle: 'Grounded in real evidence.',
    bento: [
      { value: '0 API', accent: true, title: 'Required to explore', body: 'Deterministic evidence search runs fully without a paid key.' },
      { value: '[S1]', title: 'Inline citations', body: 'Every quoted sentence links back to its exact source passage.' },
      { value: 'TXT / MD', title: 'Local uploads', body: 'Paste text or import small TXT, MD, CSV, and JSON files.' },
      { value: 'Fictional', accent: true, title: 'Sample notes', body: 'Demo research documents are labeled clearly, never faked studies.' },
      { value: 'Optional', title: 'Claude synthesis', body: 'Server-side synthesis activates only when configured.' },
      { value: 'Local', title: 'Saved findings', body: 'Revisit saved questions, comparisons, and exports in browser.' },
    ],
    handoffHeadline: 'Now, test it on real notes.',
    handoffImage: '/product-previews/clarity-ai-dark-desktop.webp',
    handoffImageAlt: 'Clarity AI ready to launch.',
    handoffCta: 'Open Clarity AI',
    handoffHref: '/lab/clarity-ai',
    notesProblem:
      'Switching tabs to verify claims breaks focus, and generic chat interfaces blur retrieved facts with model-generated summaries.',
    notesDecisions: [
      'Highlight supporting sentences inline inside the inspector instead of dropping readers at the top of a document.',
      'Lead with the research question while keeping source inclusion explicit and collapsible.',
      'State clearly whether a result is deterministic evidence search or optional model synthesis.',
    ],
    notesLimitations: [
      'No OCR or scanned PDF ingestion inside the browser-local MVP.',
      'Sample notes are fictional interface demonstrations, not external research.',
      'No completed external usability study metrics are claimed.',
    ],
    notesMeta: 'Role: Product design, interaction design, frontend prototype · Next.js, TypeScript, local storage',
    mobileConceptHref: '/mobile/clarity-ai',
    studyHref: '/study/clarity-ai',
    nextHref: '/projects/muse',
    nextLabel: 'Next: Muse →',
  },

  muse: {
    slug: 'muse',
    name: 'Muse',
    accent: '#d9a47a',
    accentDeep: '#a6744d',
    accentGlow: 'rgba(217, 164, 122, 0.3)',
    onAccent: '#1a0f07',
    heroTitle: 'Collect. Arrange. Compose.',
    heroSubtitle: 'A calmer space from inspiration to finished moodboard.',
    heroImage: '/product-previews/muse-desktop.webp',
    heroImageWidth: 1414,
    heroImageHeight: 1058,
    heroImageAlt: 'Muse Studio moodboard canvas showing arranged posters, textures, and direction note.',
    heroFrameBg: '#f3eee4',
    heroAspect: '1414 / 1058',
    statementWords: ['Saving', 'inspiration', 'shouldn’t', 'be', 'where', 'ideas', 'stop', 'moving.'],
    statementAccentFrom: 5,
    highlightsTitle: 'Get the highlights.',
    highlights: [
      {
        id: 'discover',
        tag: 'Discover',
        caption: 'Uncropped references keep their original proportions.',
        kind: 'zoom-image',
        image: '/launch/muse/live-discover-2x.webp',
        imageAlt: 'Muse Discover gallery with uncropped photography and posters.',
        imagePos: '50% 60%',
        imageScale: 1.06,
      },
      {
        id: 'boards',
        tag: 'Boards',
        caption: 'Group references into intentional creative directions.',
        kind: 'split-card',
        image: '/product-previews/muse-desktop.webp',
        imageAlt: 'Muse Studio arranged references.',
        overlayTitle: 'Quiet structures',
        overlayMeta: '4 saved references · 1 note · Local autosave',
        overlayAccent: 'Bounded canvas keeps every item recoverable',
      },
      {
        id: 'note',
        tag: 'Direction',
        caption: 'Write context right beside the visual references.',
        kind: 'metric-poster',
        image: '/product-previews/muse-desktop.webp',
        imageAlt: 'Muse sticky direction note on canvas.',
        overlayTitle: 'Like a well-loved book',
        overlayMeta: 'Sticky notes, undo/redo, and contextual selection tools keep chrome quiet.',
      },
      {
        id: 'export',
        tag: 'Export',
        caption: 'Take finished boards out as PNG or JSON.',
        kind: 'phone-pair',
        image: '/product-previews/muse-mobile.webp',
        mobileImage: '/product-previews/muse-mobile.webp',
        imageAlt: 'Muse mobile reference detail card with attribution.',
        overlayTitle: 'Yours to keep.',
        overlayMeta: 'Personal uploads, board edits, PNG export, and editable JSON backups stay local.',
      },
    ],
    filmBeats: [
      { title: 'Browse uncropped work', note: 'Curated photography and authored posters keep intrinsic ratios' },
      { title: 'Save into a direction', note: 'Add references straight into Quiet structures' },
      { title: 'Compose in space', note: 'Drag, resize, and annotate directly on the canvas' },
      { title: 'Export with confidence', note: 'Download crisp PNG compositions or JSON backups' },
    ],
    mobileFilmTitle: 'From reference to board.',
    mobileFilmStills: [
      {
        step: '01 · Discover',
        title: 'See every reference uncropped.',
        image: '/launch/muse/live-discover-2x.webp',
        alt: 'Muse Discover gallery.',
      },
      {
        step: '02 · Detail',
        title: 'Check attribution before saving.',
        image: '/product-previews/muse-mobile.webp',
        alt: 'Muse mobile image detail view.',
      },
      {
        step: '03 · Studio',
        title: 'Arrange images and notes together.',
        image: '/product-previews/muse-desktop.webp',
        alt: 'Muse Studio canvas.',
      },
      {
        step: '04 · Export',
        title: 'Portable PNG and JSON locally.',
        body: 'Boards autosave inside your browser with full undo/redo and downloadable backups.',
      },
    ],
    closerTitle: 'Built for creative focus.',
    closerImage: '/product-previews/muse-desktop.webp',
    closerImageAlt: 'Zoomed inspection of Muse Studio canvas.',
    closerAspect: '1414 / 1058',
    closerItems: [
      {
        id: 'textures',
        label: 'Tactile reference tiles',
        summary: 'Gentle card framing preserves full image proportions without harsh crops.',
        callout: 'The surface of things',
        origin: '16% 28%',
        scale: 1.85,
      },
      {
        id: 'poster',
        label: 'Editorial typography balance',
        summary: 'Posters and photography sit side-by-side so visual tension becomes visible immediately.',
        callout: 'Matter & meaning',
        origin: '43% 28%',
        scale: 1.85,
      },
      {
        id: 'note-card',
        label: 'Inline direction note',
        summary: 'Capture design intent directly inside the composition instead of burying it in docs.',
        callout: 'Direction note',
        origin: '47% 65%',
        scale: 1.9,
      },
      {
        id: 'dot-grid',
        label: 'Quiet bounded grid',
        summary: 'Subtle dot rhythm aligns compositions while keeping PNG exports predictable.',
        callout: 'Bounded Studio canvas',
        origin: '76% 52%',
        scale: 1.75,
      },
    ],
    bentoTitle: 'Made for tangible thinking.',
    bento: [
      { value: '17', accent: true, title: 'Curated references', body: 'Credited photography and authored poster compositions built in.' },
      { value: '3 areas', title: 'Clear workflow', body: 'Discover, Boards, and Studio stay one click apart.' },
      { value: 'PNG', accent: true, title: 'Real canvas export', body: 'Render finished compositions directly out of your browser.' },
      { value: 'JSON', title: 'Editable backup', body: 'Save board layouts locally and reopen them cleanly later.' },
      { value: 'Undo', title: 'Full edit history', body: 'Move, resize, add notes, and reverse edits confidently.' },
      { value: 'Local', title: 'Browser storage', body: 'Personal uploads and boards never leave your device.' },
    ],
    handoffHeadline: 'Now, build your board.',
    handoffImage: '/product-previews/muse-desktop.webp',
    handoffImageAlt: 'Muse Studio ready to launch.',
    handoffCta: 'Open Muse',
    handoffHref: '/lab/muse',
    notesProblem:
      'Most bookmark tools trap references inside flat folders where you still have to copy images elsewhere just to see how ideas relate.',
    notesDecisions: [
      'Reveal manipulation chrome only when an item is selected so photography dominates.',
      'Use a bounded canvas to keep every reference recoverable and PNG exports dependable.',
      'Pair curated Discover attribution with direct save-to-board flow and local autosave.',
    ],
    notesLimitations: [
      'No cloud accounts, shared links, or real-time multi-cursor collaboration.',
      'Curated search covers only the bundled gallery and local uploads.',
      'No external usability study outcomes are claimed.',
    ],
    notesMeta: 'Role: Product design, interaction systems, frontend engineering · Next.js, TypeScript, canvas PNG export',
    mobileConceptHref: '/mobile/muse',
    studyHref: '/study/muse',
    nextHref: '/projects/exposure',
    nextLabel: 'Next: Exposure →',
  },

  exposure: {
    slug: 'exposure',
    name: 'Exposure',
    accent: '#e6c280',
    accentDeep: '#b38f4e',
    accentGlow: 'rgba(230, 194, 128, 0.3)',
    onAccent: '#1c1506',
    heroTitle: 'Every frame. Uncropped.',
    heroSubtitle: 'Calm photo culling, proofing, and untouched original exports.',
    heroImage: '/product-previews/exposure-desktop.webp',
    heroImageWidth: 2880,
    heroImageHeight: 2032,
    heroImageAlt: 'Exposure near-black photography contact sheet showing six uncropped street photographs.',
    heroFrameBg: '#1c1c1e',
    heroAspect: '2880 / 2032',
    statementWords: ['Judging', 'a', 'photograph', 'starts', 'with', 'seeing', 'all', 'of', 'it.'],
    statementAccentFrom: 6,
    highlightsTitle: 'Get the highlights.',
    highlights: [
      {
        id: 'sheet',
        tag: 'Contact sheet',
        caption: 'Quiet dark surfaces around full-frame photos.',
        kind: 'zoom-image',
        image: '/product-previews/exposure-desktop.webp',
        imageAlt: 'Exposure six-photo darkroom contact sheet.',
        imagePos: '50% 58%',
        imageScale: 1.08,
      },
      {
        id: 'review',
        tag: 'Review',
        caption: 'Rate and pick frames at keyboard speed.',
        kind: 'zoom-image',
        image: '/design-review/after/exposure-1440-review.png',
        imageAlt: 'Exposure full-frame Fit-mode photo reviewer.',
        imagePos: '50% 50%',
        imageScale: 1.04,
      },
      {
        id: 'proofing',
        tag: 'Proofing',
        caption: 'Keep photographer selects separate from clients.',
        kind: 'metric-poster',
        image: '/product-previews/exposure-desktop.webp',
        imageAlt: 'Exposure proofing workflow summary.',
        overlayTitle: 'Clear cut, zero clutter',
        overlayMeta: 'Arrows navigate, 1–5 rate, P picks, X rejects. Client proofing runs locally.',
      },
      {
        id: 'delivery',
        tag: 'Delivery',
        caption: 'Export untouched originals plus a CSV manifest.',
        kind: 'phone-pair',
        image: '/product-previews/exposure-mobile.webp',
        mobileImage: '/product-previews/exposure-mobile.webp',
        imageAlt: 'Exposure mobile full-frame reviewer with star ratings.',
        overlayTitle: 'Original bytes intact.',
        overlayMeta: 'Imported photographs stay inside IndexedDB and export cleanly via client-side ZIP.',
      },
    ],
    filmBeats: [
      { title: 'Scan the full shoot', note: 'Six uncropped frames side by side on dark surfaces' },
      { title: 'Step into full-frame', note: 'Fit mode protects portrait and landscape composition' },
      { title: 'Rate & pick fast', note: 'Keyboard 1–5 stars, P to pick, X to reject' },
      { title: 'Package selected originals', note: 'Client-side ZIP export with delivery CSV manifest' },
    ],
    mobileFilmTitle: 'From contact sheet to ZIP.',
    mobileFilmStills: [
      {
        step: '01 · Contact sheet',
        title: 'See every photograph uncropped.',
        image: '/product-previews/exposure-desktop.webp',
        alt: 'Exposure contact sheet.',
      },
      {
        step: '02 · Review',
        title: 'Rate and pick right on mobile.',
        image: '/product-previews/exposure-mobile.webp',
        alt: 'Exposure mobile reviewer.',
      },
      {
        step: '03 · Proofing',
        title: 'Separate picks from client feedback.',
        body: 'Simulate client approvals and revision notes without muddying internal ratings.',
      },
      {
        step: '04 · Export',
        title: 'Untouched original files in ZIP.',
        body: 'Client-side fflate packaging delivers selected originals alongside a CSV manifest.',
      },
    ],
    closerTitle: 'Built like a darkroom.',
    closerImage: '/product-previews/exposure-desktop.webp',
    closerImageAlt: 'Zoomed inspection of Exposure contact sheet.',
    closerAspect: '2880 / 2032',
    closerItems: [
      {
        id: 'import-cta',
        label: 'Real file import',
        summary: 'Drop JPEG, PNG, or WebP files directly into browser IndexedDB — never generated placeholders.',
        callout: 'Import Photos',
        origin: '92% 6%',
        scale: 1.9,
      },
      {
        id: 'tabs',
        label: 'Focused workflow tabs',
        summary: 'Move cleanly between Library, Review, Proofing, and Delivery without nested menus.',
        callout: 'Library · Review · Delivery',
        origin: '15% 12%',
        scale: 1.85,
      },
      {
        id: 'aspect',
        label: 'True aspect ratio frames',
        summary: 'No square crops cutting off composition edges during initial culling.',
        callout: 'Fit mode by default',
        origin: '50% 42%',
        scale: 1.65,
      },
      {
        id: 'favorite',
        label: 'One-click favorite & rate',
        summary: 'Heart icons stay reachable on cards while 1–5 star ratings live in full-frame Review.',
        callout: 'Quick cull control',
        origin: '32% 58%',
        scale: 1.9,
      },
    ],
    bentoTitle: 'Respect every pixel.',
    bento: [
      { value: 'Fit', accent: true, title: 'Uncropped default', body: 'Portrait and landscape ratios stay intact across every view.' },
      { value: '1–5', title: 'Keyboard speed', body: 'Arrows navigate, 1–5 rate, P picks, and X rejects.' },
      { value: 'ZIP', accent: true, title: 'Original bytes', body: 'Client-side fflate exports untouched files plus CSV manifest.' },
      { value: 'IDB', title: 'Local storage', body: 'Real uploaded photographs stay inside browser IndexedDB.' },
      { value: '4 views', title: 'Cohesive flow', body: 'Library, Review, Proofing, and Delivery stay cleanly separated.' },
      { value: '6', title: 'Bundled studies', body: 'Credited street samples load immediately for hands-on testing.' },
    ],
    handoffHeadline: 'Now, make the final cut.',
    handoffImage: '/product-previews/exposure-desktop.webp',
    handoffImageAlt: 'Exposure contact sheet ready to launch.',
    handoffCta: 'Open Exposure',
    handoffHref: '/lab/exposure',
    notesProblem:
      'Square thumbnails cut off composition during culling, while mixing internal ratings with client feedback makes final delivery error-prone.',
    notesDecisions: [
      'Default to Fit mode on quiet near-black surfaces so color and framing stay accurate.',
      'Pair full keyboard culling speed with touch-friendly buttons and pause shortcuts inside text inputs.',
      'Export real original file bytes via client-side ZIP rather than recompressed screenshots.',
    ],
    notesLimitations: [
      'Client proofing is a local simulation with no hosted share links or email delivery.',
      'Not a RAW processor or Lightroom editing replacement.',
      'No external usability study metrics are claimed.',
    ],
    notesMeta: 'Role: Product design, interaction design, frontend engineering · Next.js, TypeScript, IndexedDB, fflate',
    mobileConceptHref: '/mobile/exposure',
    nextHref: '/projects/roll',
    nextLabel: 'Next: ROLL. →',
  },

  roll: {
    slug: 'roll',
    name: 'ROLL.',
    accent: '#f29c64',
    accentDeep: '#c46c38',
    accentGlow: 'rgba(242, 156, 100, 0.34)',
    onAccent: '#1e0e04',
    heroTitle: 'Every perspective. One roll.',
    heroSubtitle: 'Private shared photo albums with an optional delayed Reveal.',
    heroImage: '/launch/roll/live-home-2x.webp',
    heroImageWidth: 2880,
    heroImageHeight: 1358,
    heroImageAlt: 'ROLL dark-mode shared album workspace with Demo Friends switcher and featured Blacksburg Autumn album.',
    heroFrameBg: '#121110',
    heroAspect: '2880 / 1358',
    statementWords: ['Shared', 'memories', 'shouldn’t', 'scatter', 'across', 'five', 'different', 'phones.'],
    statementAccentFrom: 5,
    highlightsTitle: 'Get the highlights.',
    highlights: [
      {
        id: 'home',
        tag: 'Albums',
        caption: 'One private container for each shared night.',
        kind: 'zoom-image',
        image: '/launch/roll/live-home-2x.webp',
        imageAlt: 'ROLL Home shared album interface.',
        imagePos: '60% 35%',
        imageScale: 1.04,
      },
      {
        id: 'friends',
        tag: 'Perspectives',
        caption: 'Switch Demo Friends to see every eye.',
        kind: 'split-card',
        image: '/editorial/street-5.jpg',
        imageAlt: 'Blacksburg Autumn warm flower shop evening photograph.',
        overlayTitle: '4 Demo Friends',
        overlayMeta: 'Daven · Maya · Jordan · Sam — local simulation',
        overlayAccent: 'Filter the album by contributor',
      },
      {
        id: 'reveal',
        tag: 'The Reveal',
        caption: 'A shared pause before unlocking the night.',
        kind: 'metric-poster',
        image: '/editorial/street-2.jpg',
        imageAlt: 'Evening city street perspective.',
        overlayTitle: 'Hold the frames',
        overlayMeta: 'Trigger the delayed Reveal locally to develop the finished weekend roll.',
      },
      {
        id: 'recap',
        tag: 'Recap',
        caption: 'Export an editorial recap right from your browser.',
        kind: 'phone-pair',
        image: '/launch/roll/mobile-home-2x.webp',
        mobileImage: '/launch/roll/mobile-home-2x.webp',
        imageAlt: 'ROLL mobile home view.',
        overlayTitle: 'Private by default.',
        overlayMeta: 'Zero public likes, zero follower graphs, zero cloud uploads in this browser-local demo.',
      },
    ],
    filmBeats: [
      { title: 'Collect scattered frames', note: 'Different friends shoot the same night from different angles' },
      { title: 'One private container', note: 'Frames land together in Blacksburg Autumn' },
      { title: 'Lift the Reveal curtain', note: 'Delayed Reveal echoes film development without pressure' },
      { title: 'Keep the shared recap', note: 'Editorial recap card ready to export as PNG' },
    ],
    mobileFilmTitle: 'From scattered shots to one roll.',
    mobileFilmStills: [
      {
        step: '01 · Home',
        title: 'Create a private album around one event.',
        image: '/launch/roll/mobile-home-2x.webp',
        alt: 'ROLL mobile home screen.',
      },
      {
        step: '02 · Perspectives',
        title: 'Switch Demo Friends locally.',
        image: '/launch/roll/live-home-2x.webp',
        alt: 'ROLL Demo Friends switcher.',
      },
      {
        step: '03 · Featured roll',
        title: 'Blacksburg Autumn · evening street study.',
        image: '/editorial/street-5.jpg',
        alt: 'Featured album evening flower shop photo.',
      },
      {
        step: '04 · Local boundary',
        title: 'Browser-local demo, honest about scope.',
        body: 'No live multiuser cloud sync, accounts, or push invitations — all albums and PNG recaps stay in this browser.',
      },
    ],
    closerTitle: 'Built for closeness.',
    closerImage: '/launch/roll/live-home-2x.webp',
    closerImageAlt: 'Zoomed inspection of ROLL workspace.',
    closerAspect: '2880 / 1358',
    closerItems: [
      {
        id: 'privacy-notice',
        label: 'Upfront local notice',
        summary: 'States honestly that albums stay inside IndexedDB + localStorage with zero cloud sync.',
        callout: 'Local demo only',
        origin: '16% 28%',
        scale: 1.9,
      },
      {
        id: 'demo-friends',
        label: 'Demo Friends switcher',
        summary: 'Swap active contributors to feel how multiple perspectives populate one shared album.',
        callout: 'Daven · Maya · Jordan · Sam',
        origin: '16% 68%',
        scale: 1.85,
      },
      {
        id: 'create-album',
        label: 'Two-path entry',
        summary: 'Create your own local album or jump straight into the curated Blacksburg Autumn roll.',
        callout: 'Create Album · Explore Demo',
        origin: '54% 48%',
        scale: 1.75,
      },
      {
        id: 'featured-roll',
        label: 'Photography leads',
        summary: 'Warm candid imagery dominates the album header instead of social stats or likes.',
        callout: 'Featured album',
        origin: '65% 86%',
        scale: 1.7,
      },
    ],
    bentoTitle: 'Quiet, private, shared.',
    bento: [
      { value: '4', accent: true, title: 'Demo Friends', body: 'Switch perspectives locally inside one curated sample roll.' },
      { value: 'Reveal', title: 'Delayed unlock', body: 'Replayable film-inspired pause without punitive streaks.' },
      { value: 'PNG', accent: true, title: 'Recap export', body: 'Generate an editorial album recap directly via HTML Canvas.' },
      { value: '0', title: 'Public metrics', body: 'No follower counts, algorithmic feeds, or public likes.' },
      { value: 'IDB', title: 'Local albums', body: 'Create albums and import JPEG/PNG/WebP photos in browser.' },
      { value: 'Honest', title: 'No fake sync', body: 'Clearly scoped as a browser-local demo, not a live social app.' },
    ],
    handoffHeadline: 'Now, start a roll.',
    handoffImage: '/launch/roll/live-home-2x.webp',
    handoffImageAlt: 'ROLL ready to launch.',
    handoffCta: 'Open ROLL',
    handoffHref: '/lab/roll',
    notesProblem:
      'Group chats compress photos and bury favorite shots under replies, while public social feeds turn candid nights into performance.',
    notesDecisions: [
      'Frame each trip or night out as a quiet private container with full-bleed photography.',
      'Introduce an optional delayed Reveal inspired by developing film without push pressure.',
      'Be explicit that Demo Friends simulate collaboration inside one browser without cloud sync.',
    ],
    notesLimitations: [
      'No real multiuser accounts, cross-device sync, or invite links exist.',
      'Albums and imported photos stay inside this browser only.',
      'No external usability study results are claimed.',
    ],
    notesMeta: 'Role: Product concept, interaction design, frontend prototype · Next.js, TypeScript, IndexedDB, Canvas PNG',
    mobileConceptHref: '/mobile/roll',
    nextHref: '/projects/transitflow',
    nextLabel: 'Next: TransitFlow →',
  },
};
