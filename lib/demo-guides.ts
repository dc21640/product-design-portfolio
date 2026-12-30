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
  scratchLabel: string;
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
    accent: '#8fb4d6',
    headline: 'Research that shows its work.',
    summary: 'Explore a sample research collection or add your own sources to investigate a question.',
    sampleLabel: 'Explore a Sample',
    scratchLabel: 'Start From Scratch',
    contextualTip: 'Select a citation to inspect the supporting passage.',
    dataNote:
      'Sample notes are fictional demonstration content stored locally. Evidence search runs without an AI model key.',
    caseStudyHref: '/projects/clarity-ai',
    mobileHref: '/mobile/clarity-ai',
    steps: [
      { id: 'sources', label: 'Inspect sources', tip: 'Review the fictional sample notes loaded in the library.' },
      { id: 'ask', label: 'Ask a question', tip: 'Submit a suggested question or type your own research prompt.' },
      { id: 'cite', label: 'Inspect a citation', tip: 'Select a citation to inspect the supporting passage in context.' },
      { id: 'save', label: 'Save finding', tip: 'Save the result locally so you can return after reloading.' },
    ],
  },
  transitflow: {
    slug: 'transitflow',
    title: 'TransitFlow',
    accent: '#4ca68f',
    headline: 'A clearer way through Blacksburg.',
    summary: 'Plan a scheduled journey, explore the transit network, or start with a sample trip.',
    sampleLabel: 'Explore a Sample',
    scratchLabel: 'Start From Scratch',
    contextualTip: 'Choose a journey to highlight it on the map.',
    dataNote:
      'Uses published Blacksburg Transit GTFS schedules — never live vehicle positions. If the feed is unavailable, use the labeled synthetic sample.',
    caseStudyHref: '/projects/transitflow',
    mobileHref: '/mobile/transitflow',
    steps: [
      { id: 'stops', label: 'Choose stops', tip: 'Pick origin and destination stops or try the labeled sample scenario.' },
      { id: 'compare', label: 'Compare options', tip: 'Review scheduled departures, durations, and any transfers.' },
      { id: 'map', label: 'Inspect map', tip: 'Choose a journey to highlight it on the map.' },
      { id: 'itinerary', label: 'Expand details', tip: 'Open stop-by-stop boarding instructions and save your trip.' },
    ],
  },
  muse: {
    slug: 'muse',
    title: 'Muse',
    accent: '#c99f7c',
    headline: 'Find inspiration. Make it yours.',
    summary: 'Explore a sample creative board or start collecting inspiration of your own.',
    sampleLabel: 'Explore a Sample',
    scratchLabel: 'Start From Scratch',
    contextualTip: 'Select an element to move or resize it.',
    dataNote:
      'Sample boards use credited editorial and authored demo assets. Personal uploads and boards stay in this browser.',
    caseStudyHref: '/projects/muse',
    mobileHref: '/mobile/muse',
    steps: [
      { id: 'board', label: 'Open sample board', tip: 'Visit Boards and open Quiet structures to explore an arranged canvas.' },
      { id: 'move', label: 'Arrange elements', tip: 'Select an element to move or resize it with pointer or arrow keys.' },
      { id: 'note', label: 'Edit a note', tip: 'Update text inside a note or add another visual from Discover.' },
      { id: 'export', label: 'Export PNG', tip: 'Download your moodboard as a PNG or save a JSON backup.' },
    ],
  },
  exposure: {
    slug: 'exposure',
    title: 'Exposure',
    accent: '#e0c18d',
    headline: 'Every frame deserves a closer look.',
    summary: 'Explore a sample photography session or import your own photographs.',
    sampleLabel: 'Explore a Sample',
    scratchLabel: 'Start From Scratch',
    contextualTip: 'Rate a photograph or mark it as a pick.',
    dataNote:
      'Sample photos are bundled credited street images. Imported originals stay in IndexedDB; proofing is a local simulation.',
    caseStudyHref: '/projects/exposure',
    mobileHref: '/mobile/exposure',
    steps: [
      { id: 'sheet', label: 'Open contact sheet', tip: 'Browse the six bundled street photographs in Library.' },
      { id: 'rate', label: 'Rate & pick', tip: 'Rate a photograph (1–5) or mark it as a pick (P) in Review.' },
      { id: 'proof', label: 'Preview proofing', tip: 'Open Proofing to try the local client-approval simulation.' },
      { id: 'export', label: 'Export selects', tip: 'Download selected files and manifest metadata as a ZIP.' },
    ],
  },
  roll: {
    slug: 'roll',
    title: 'ROLL.',
    accent: '#e9a16b',
    headline: 'Every perspective. One shared memory.',
    summary: 'Explore a shared photo album or create your own collection of memories.',
    sampleLabel: 'Explore a Sample',
    scratchLabel: 'Start From Scratch',
    contextualTip: 'Tap a photo to see who captured it.',
    dataNote:
      'Browser-local demo using Demo Friends and bundled editorial imagery. Not synced across devices or backed by accounts.',
    caseStudyHref: '/projects/roll',
    mobileHref: '/mobile/roll',
    steps: [
      { id: 'album', label: 'Open sample album', tip: 'Explore Blacksburg Autumn or create your own local album.' },
      { id: 'friends', label: 'Switch contributor', tip: 'Use Demo Friends to see how multiple people add and react.' },
      { id: 'reveal', label: 'Trigger Reveal', tip: 'Open Friday Night Reveal to unlock hidden sample frames.' },
      { id: 'recap', label: 'Build recap', tip: 'Pick favorites and export a 1080×1350 editorial recap PNG.' },
    ],
  },
};
