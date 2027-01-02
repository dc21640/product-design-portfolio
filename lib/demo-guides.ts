export type DemoSlug = 'clarity-ai' | 'transitflow' | 'muse' | 'exposure' | 'roll';

export type GuidedStep = {
  id: string;
  label: string;
  tip: string;
};

export type DemoGuideConfig = {
  slug: DemoSlug;
  title: string;
  accent: string;
  headline: string;
  summary: string;
  sampleLabel: string;
  contextualTip: string;
  dataNote: string;
  caseStudyHref: string;
  mobileHref: string;
  steps: GuidedStep[];
};

export const demoGuides: Record<DemoSlug, DemoGuideConfig> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    title: 'Clarity AI',
    accent: '#9cc4dc',
    headline: 'Research with verifiable citations.',
    summary: 'Search PDF, text, or Markdown notes and inspect the exact passage behind every answer.',
    sampleLabel: 'Try with sample data',
    contextualTip: 'Loads fictional sample notes and runs an example question — never overwrites your own sources.',
    dataNote:
      'Sample notes are fictional demo content stored locally. Evidence search works without an AI model key.',
    caseStudyHref: '/projects/clarity-ai',
    mobileHref: '/mobile/clarity-ai',
    steps: [
      { id: 'sources', label: 'Review sources', tip: 'Check which documents are included under Sources.' },
      { id: 'ask', label: 'Search passages', tip: 'Ask a question or click a suggested prompt to pull quotes.' },
      { id: 'cite', label: 'Open citation', tip: 'Click any citation badge to highlight the exact source passage.' },
      { id: 'save', label: 'Save or export', tip: 'Save your finding locally or export it as Markdown.' },
    ],
  },
  transitflow: {
    slug: 'transitflow',
    title: 'TransitFlow',
    accent: '#4ca68f',
    headline: 'Plan scheduled Blacksburg bus trips.',
    summary: 'Pick two stops to compare scheduled departures, transfers, and route maps across Blacksburg.',
    sampleLabel: 'Try with sample data',
    contextualTip: 'Shows a labeled synthetic sample itinerary on the map — never overwrites saved trips.',
    dataNote:
      'Published Blacksburg Transit GTFS schedules by default. Sample mode uses clearly labeled synthetic data.',
    caseStudyHref: '/projects/transitflow',
    mobileHref: '/mobile/transitflow',
    steps: [
      { id: 'stops', label: 'Pick stops', tip: 'Choose From and To stops, or load the sample trip in one click.' },
      { id: 'compare', label: 'Compare trips', tip: 'Review departure times, total minutes, and transfers.' },
      { id: 'map', label: 'View route map', tip: 'Select any option to highlight its stops and path on the map.' },
      { id: 'save', label: 'Save trip', tip: 'Expand boarding steps or save the trip for later.' },
    ],
  },
  muse: {
    slug: 'muse',
    title: 'Muse',
    accent: '#c99f7c',
    headline: 'Collect images and arrange moodboards.',
    summary: 'Gather visual references, arrange them on a spatial canvas, and export a high-res PNG.',
    sampleLabel: 'Try with sample data',
    contextualTip: 'Opens the Quiet structures sample board in Studio — keeps all your own boards intact.',
    dataNote:
      'Sample boards use credited demo assets. Personal uploads, boards, and notes stay strictly in this browser.',
    caseStudyHref: '/projects/muse',
    mobileHref: '/mobile/muse',
    steps: [
      { id: 'board', label: 'Open Studio', tip: 'Start in Studio with a pre-arranged sample board or add images from Discover.' },
      { id: 'arrange', label: 'Move & rotate', tip: 'Drag cards, use corner handles, or apply Grid / Editorial / Collage.' },
      { id: 'palette', label: 'Copy colors', tip: 'Tap any hex swatch in the Palette bar to copy it.' },
      { id: 'export', label: 'Export PNG', tip: 'Download a sharp 2× PNG or save an editable JSON backup.' },
    ],
  },
  exposure: {
    slug: 'exposure',
    title: 'Exposure',
    accent: '#e0c18d',
    headline: 'Cull, compare, and export photographs.',
    summary: 'Import a shoot locally, rate and pick favorites fast, and export original files as a ZIP.',
    sampleLabel: 'Try with sample data',
    contextualTip: 'Shows the six bundled sample photos in Library — never removes your own imports.',
    dataNote:
      'Original uploads stay in IndexedDB on this device. Client proofing is a local preview simulation.',
    caseStudyHref: '/projects/exposure',
    mobileHref: '/mobile/exposure',
    steps: [
      { id: 'sheet', label: 'Browse photos', tip: 'Open Library to scan thumbnails, duplicates, and sharpness suggestions.' },
      { id: 'rate', label: 'Rate & pick', tip: 'Click any photo to rate (1–5), Pick (P), Reject (X), or Undo (Z).' },
      { id: 'compare', label: 'Compare 2–4', tip: 'Use Compare inside Review to inspect shots with synced zoom.' },
      { id: 'export', label: 'Export ZIP', tip: 'Open Delivery to download byte-identical originals and CSV notes.' },
    ],
  },
  roll: {
    slug: 'roll',
    title: 'ROLL.',
    accent: '#e9a16b',
    headline: 'Shared albums with a delayed Reveal.',
    summary: 'Collect photos from friends into one private album, develop frames together, and export a recap.',
    sampleLabel: 'Try with sample data',
    contextualTip: 'Opens the Blacksburg Autumn sample album — keeps any albums you created untouched.',
    dataNote:
      'Browser-local demo: friends shown are simulated and photos stay in this browser with no uploads.',
    caseStudyHref: '/projects/roll',
    mobileHref: '/mobile/roll',
    steps: [
      { id: 'album', label: 'Open sample album', tip: 'Explore Blacksburg Autumn to see photos tagged by each friend.' },
      { id: 'friends', label: 'Switch friend', tip: 'Pick another simulated friend to add frames or react.' },
      { id: 'reveal', label: 'Develop Reveal', tip: 'Open Friday Night Reveal and click Reveal now to watch frames develop.' },
      { id: 'recap', label: 'Export story PNG', tip: 'Open Recap to download a 9:16 phone story image.' },
    ],
  },
};
