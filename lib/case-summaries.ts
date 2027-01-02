export type CaseSummarySlug = 'clarity-ai' | 'transitflow' | 'muse' | 'exposure' | 'roll';

export type CaseSummaryData = {
  eyebrow: string;
  problem: string;
  role: string;
  tools: string;
  built: string;
  hardDecision: string;
  currentLimits: string;
  appHref: string;
  appLabel: string;
  accent: string;
};

/** 30-second recruiter spec sheets grounded strictly in the existing case-study facts.
 *  Per user preference, "Current limits" preserves the originally written scope boundaries.
 */
export const CASE_SUMMARIES: Record<CaseSummarySlug, CaseSummaryData> = {
  'clarity-ai': {
    eyebrow: '30-second summary · AI tools · Independent MVP',
    problem:
      'Students struggle to verify AI answers against original sources without constantly switching tabs and losing their place.',
    role: 'Product design, interaction design, frontend prototype',
    tools: 'Figma explorations, React, Next.js, TypeScript',
    built:
      'A source-first research workspace with text import, evidence retrieval, side-by-side citation inspection, and browser-local saved findings.',
    hardDecision:
      'Separated quoted evidence search from optional AI synthesis so every claim stays tied to a real source passage even without an API key.',
    currentLimits:
      'Originally scoped to pasted text and small TXT/MD/CSV/JSON files; PDF ingestion and automatic pagination were listed as out of scope. No user-testing outcomes claimed; sample notes are fictional.',
    appHref: '/lab/clarity-ai',
    appLabel: 'Open Clarity AI',
    accent: '#9cc4dc',
  },
  transitflow: {
    eyebrow: '30-second summary · Mobility · Independent MVP',
    problem:
      'Local bus riders juggle opposite-side stops, separate route PDFs, and confusing distinctions between scheduled times and live tracking.',
    role: 'Product design, information architecture, frontend & API implementation',
    tools: 'React, Next.js, Leaflet, OpenStreetMap, GTFS, TypeScript',
    built:
      'An interactive Blacksburg transit planner backed by Blacksburg Transit’s published GTFS feed, with stop search, route filtering, and direct or one-transfer itineraries.',
    hardDecision:
      'Required an actual shared stop ID for transfers and labeled every web-app time Scheduled — refusing to invent ETAs or blur timetables with live predictions.',
    currentLimits:
      'Built as a scheduled transit explorer (with a clearly labeled synthetic sample fallback if the GTFS feed is unavailable). Mobile concept mockups at /mobile/transitflow show synthetic sample data. No live vehicle GPS, delay predictions, or completed external usability studies claimed.',
    appHref: '/lab/transitflow',
    appLabel: 'Open TransitFlow',
    accent: '#f0b27a',
  },
  muse: {
    eyebrow: '30-second summary · Creative tools · Independent MVP',
    problem:
      'Saving inspiration is usually a dead end — collections sit in flat grids instead of becoming a space where ideas connect.',
    role: 'Product design, interaction systems, frontend engineering',
    tools: 'React, Next.js, TypeScript, browser storage, pointer interactions',
    built:
      'A warm editorial discovery gallery connected to a spatial Studio canvas with drag, resize, notes, layer ordering, undo/redo, PNG export, and JSON board backup.',
    hardDecision:
      'Used a bounded, scrollable canvas instead of an infinite whiteboard so spatial arrangement stays clear and accessible on smaller screens.',
    currentLimits:
      'Single-user browser-local workspace with no cloud accounts, shared links, or real-time collaboration. Sample imagery is credited third-party work; no usability study results claimed.',
    appHref: '/lab/muse',
    appLabel: 'Open Muse',
    accent: '#e2a77e',
  },
  exposure: {
    eyebrow: '30-second summary · Photography tools · Independent MVP',
    problem:
      'Photographers bounce between heavy desktop cullers, ad-hoc proofing threads, and manual file exports just to deliver a finished set.',
    role: 'Product design, workflow architecture, frontend engineering',
    tools: 'React, Next.js, TypeScript, IndexedDB, fflate ZIP',
    built:
      'A photography-first browser workflow connecting local import, keyboard culling, client proofing preview, CSV manifest export, and byte-identical original ZIP delivery.',
    hardDecision:
      'Stored full original image blobs locally in IndexedDB rather than resizing on import, keeping exported files exact while keeping uploads strictly on-device.',
    currentLimits:
      'Client proofing is a local simulation with no shareable links, customer accounts, or email notifications. No cloud delivery, RAW editing, or completed user-testing metrics claimed.',
    appHref: '/lab/exposure',
    appLabel: 'Open Exposure',
    accent: '#d8a27a',
  },
  roll: {
    eyebrow: '30-second summary · Mobile consumer · Concept & local demo',
    problem:
      'After a shared weekend or event, group photos end up scattered across separate phones, chat threads, and social platforms.',
    role: 'Product concept, mobile interface design, interactive web demo',
    tools: 'React, Next.js, TypeScript, IndexedDB, Canvas recap export',
    built:
      'A high-fidelity mobile concept (/mobile/roll) plus an interactive browser-local album demo (/lab/roll) with simulated friends, delayed Reveal, and recap export.',
    hardDecision:
      'Chose private group albums and a delayed Reveal over a public algorithmic feed, prioritizing anticipation and collective memory over likes or reach.',
    currentLimits:
      'Browser-local demo only — friends shown in the demo are simulated, with no live accounts, cloud upload, or multi-device synchronization. Concept presentation has not undergone external usability testing.',
    appHref: '/lab/roll',
    appLabel: 'Open ROLL',
    accent: '#e9a16b',
  },
};
