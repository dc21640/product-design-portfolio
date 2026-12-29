'use client';

import Link from 'next/link';
import { ArrowUpRight } from '@/components/icons';
import { IPhoneFrame, MobileFlowExplorer, type ScreenTheme } from '@/components/mobile-frame';
import {
  DesktopMobileCompare,
  MobileNextProject,
  PresentationModeButton,
  type PresentationSlide,
} from '@/components/mobile-exhibition-kit';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';
import { productScreenshots } from '@/lib/product-screenshots';
import type { Project } from '@/lib/site';

type Config = {
  slug: Project['slug'];
  title: string;
  subtitle: string;
  kicker: string;
  theme: ScreenTheme;
  problem: string;
  opportunity: string;
  scenario: string;
  compareMobileIndex: number;
  compareRationale: string;
  decisions: { title: string; body: string }[];
  limitations: string[];
  validation: string[];
  next: { title: string; category: string; href: string };
};

const configs: Record<Project['slug'], Config> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    title: 'Clarity AI',
    subtitle: 'Evidence-first research redesigned for comfortable single-handed reading and citation verification.',
    kicker: 'Mobile adaptation concept · Analytical & precise',
    theme: 'dark',
    problem:
      'Desktop research splits the screen between question, answer, and source panel. Shrinking three columns onto a phone makes both quotes and citations cramped and tiring to verify.',
    opportunity:
      'Reframe mobile research around sequential focus: pick sources, ask clearly, read verifiable counts, and slide open a full-screen citation sheet that keeps exact highlighted passages intact.',
    scenario:
      'A student commuting back from the library double-checks two notes on their phone, toggles off an unrelated document, reads the exact highlighted sentence in context, and exports Markdown for later.',
    compareMobileIndex: 3,
    compareRationale:
      'Replaces the sticky desktop split-pane inspector with a full-screen citation sheet and stacked source-comparison cards, preserving exact highlighted passages with zero horizontal squeezing.',
    decisions: [
      { title: 'Focus beats density', body: 'Each workflow stage (Ask, Sources, Saved) takes the full width of the screen instead of fighting inside cramped panes.' },
      { title: 'Honest evidence mode', body: 'Maintains the strict separation between quoted evidence retrieval and optional model synthesis, with zero fake confidence percentages.' },
      { title: 'Stacked source comparison', body: 'Quotes from two documents stack vertically under shared terms so mobile readers never have to pan sideways.' },
    ],
    limitations: [
      'Proposed native mobile experience — not a shipped iOS or Android app.',
      'Working web version runs at /lab/clarity-ai with browser-local storage and optional server-side synthesis.',
      'No participant usability studies or accuracy metrics are claimed.',
    ],
    validation: [
      'Test whether readers reliably return to their active question after opening full-screen citation sheets.',
      'Verify whether stale-source badges stay noticeable on small screens when documents change.',
    ],
    next: { title: 'TransitFlow Mobile', category: 'Mobility · Navigation', href: '/mobile/transitflow' },
  },
  transitflow: {
    slug: 'transitflow',
    title: 'TransitFlow',
    subtitle: 'A map-first Blacksburg trip companion designed around one-handed bottom sheets and crisp transfer clarity.',
    kicker: 'Mobile adaptation concept · Geographic & navigational',
    theme: 'transit',
    problem:
      'Checking the next bus usually happens while walking or standing at a stop. Desktop sidebars and dense route tables obscure the map and force awkward zooming.',
    opportunity:
      'Keep the dark Blacksburg map continuously visible behind a thumb-reachable bottom sheet that moves smoothly from From/To selection to sorted scheduled journeys and clipped transfer routes.',
    scenario:
      'A student outside campus searches for their destination, chooses Leave after or Arrive by, scans two color-coded options with explicit transfer wait minutes, and checks the highlighted map route before walking to the stop.',
    compareMobileIndex: 3,
    compareRationale:
      'Moves the desktop side panel into a collapsible bottom sheet anchored at thumb height so the active clipped route, emerald origin, amber transfer, and coral destination stay visible together.',
    decisions: [
      { title: 'Geographic orientation first', body: 'Route lines stay in view behind active bottom-sheet steps so riders build spatial confidence before boarding.' },
      { title: 'Scheduled-only honesty', body: 'Every displayed time is explicitly labeled scheduled from GTFS timetables — never implied as live bus tracking.' },
      { title: 'Same-stop transfer clarity', body: 'Transfers highlight both route badges and the exact wait duration in minutes using distinct amber map markers.' },
    ],
    limitations: [
      'Proposed mobile concept using illustrative times from TransitFlow’s synthetic sample timetable.',
      'Live Blacksburg Transit GTFS schedules run inside the working web app at /lab/transitflow.',
      'No live GPS positions, real-time ETAs, or pedestrian turn-by-turn routing.',
    ],
    validation: [
      'Test bottom-sheet snap heights during one-handed use on smaller iPhone screens.',
      'Confirm riders distinguish synthetic concept illustrations from real published timetables.',
    ],
    next: { title: 'Muse Mobile', category: 'Creative tools · Moodboarding', href: '/mobile/muse' },
  },
  muse: {
    slug: 'muse',
    title: 'Muse',
    subtitle: 'Warm visual discovery and touch-friendly moodboarding translated into calm, gesture-first mobile flows.',
    kicker: 'Mobile adaptation concept · Creative & expressive',
    theme: 'warm',
    problem:
      'Creative inspiration strikes away from a desk, yet desktop canvas editors overwhelm phones with permanent toolbars, floating inspector boxes, and tiny resize handles.',
    opportunity:
      'Separate collecting from arranging using tactile bottom sheets and a clean contextual toolbar that surfaces Note, Resize, and Undo only when a canvas item is selected.',
    scenario:
      'A designer saves two street photographs while out for coffee, creates a board in one bottom sheet, adjusts a note and image crop with simple taps, and exports a clean PNG reference.',
    compareMobileIndex: 4,
    compareRationale:
      'Trades desktop floating menus for focused contextual bottom controls (Note, Resize, Undo) and warm bottom-sheet Save/Export flows so photography remains the centerpiece.',
    decisions: [
      { title: 'Imagery stays unobstructed', body: 'Controls stay tucked into bottom sheets and disappear while browsing full-bleed photography.' },
      { title: 'Progressive canvas tools', body: 'Only essential manipulation controls appear on mobile, deferring fine desktop multi-item alignment to larger displays.' },
      { title: 'Distinct warm personality', body: 'Preserves Muse’s warm paper aesthetic (#faf7f1) inside the dark portfolio titanium frame.' },
    ],
    limitations: [
      'Mobile canvas mockups are high-fidelity design concepts — not a native iOS/Android release.',
      'Full interactive web studio with IndexedDB persistence and PNG/JSON export runs at /lab/muse.',
      'No cloud sync or collaborative board editing.',
    ],
    validation: [
      'Observe whether users discover corner resize vs. bottom-toolbar Resize comfortably on touch screens.',
      'Evaluate satisfaction with two-option PNG / JSON export clarity.',
    ],
    next: { title: 'Exposure Mobile', category: 'Photography · Culling & proofing', href: '/mobile/exposure' },
  },
  exposure: {
    slug: 'exposure',
    title: 'Exposure',
    subtitle: 'Edge-to-edge darkroom photo culling, vertical frame comparison, and local client proofing for phones.',
    kicker: 'Mobile adaptation concept · Professional & image-focused',
    theme: 'exposure',
    problem:
      'Photographers often cull and check selects on desktop keyboards (arrows, 1–5, P, X). Simply dropping keyboard-centric toolbars onto a phone obscures the photograph and breaks focus.',
    opportunity:
      'Strip mobile review down to edge-to-edge uncropped frames, swipe navigation, explicit Pick/Reject buttons, vertically stacked A/B comparison, and clearly separated client proofing decisions.',
    scenario:
      'A photographer reviews a quick street shoot between locations, compares two nearly identical frames stacked vertically, previews the client approval screen locally, and verifies the exact ZIP export count.',
    compareMobileIndex: 1,
    compareRationale:
      'Replaces keyboard shortcuts and multi-column contact sheets with full-bleed swipe review, thumb-sized Pick/Reject pills, and vertically stacked comparison so frames stay large and uncropped.',
    decisions: [
      { title: 'Zero cropping in review', body: 'Frames display whole with minimal chrome so composition and exposure decisions stay honest.' },
      { title: 'Separate photographer vs. client', body: 'Keeps star ratings and picks distinct from local-only client proofing approvals and revision notes.' },
      { title: 'Honest local delivery', body: 'ZIP exports preserve original file bytes without pretending cloud galleries or emails were sent.' },
    ],
    limitations: [
      'Concept adaptation only — not a launched native mobile photography app.',
      'Real IndexedDB photo import, culling, proofing simulation, and exact-byte ZIP export run at /lab/exposure.',
      'Does not support RAW camera formats (.CR3, .ARW, .NEF).',
    ],
    validation: [
      'Compare culling speed and error rate between tap-based Pick/Reject pills and horizontal swipe gestures.',
      'Test whether client-preview simulation labels clearly communicate browser-local scope.',
    ],
    next: { title: 'ROLL.', category: 'New mobile concept · Shared memories', href: '/mobile/roll' },
  },
};

const screenMap = {
  'clarity-ai': clarityMobileScreens,
  transitflow: transitMobileScreens,
  muse: museMobileScreens,
  exposure: exposureMobileScreens,
};

export function MobileAdaptationView({ slug }: { slug: Project['slug'] }) {
  const cfg = configs[slug];
  const screens = screenMap[slug];
  const desktop = productScreenshots[slug].desktop;

  const slides: PresentationSlide[] = [
    {
      kicker: cfg.kicker,
      title: `${cfg.title} — Mobile Concept`,
      body: cfg.subtitle,
      note: 'Proposed native mobile adaptation · Working web app available at /lab/' + slug,
      visual: () => (
        <IPhoneFrame theme={cfg.theme} size="large" title={screens[0].title}>
          {screens[0].render()}
        </IPhoneFrame>
      ),
    },
    {
      kicker: 'Problem',
      title: 'Why shrinking desktop fails',
      body: cfg.problem,
      visual: () => (
        <div className="mc-compare-frame" style={{ width: '100%' }}>
          <img src={desktop.src} alt={desktop.alt} width={desktop.width} height={desktop.height} />
        </div>
      ),
    },
    {
      kicker: 'Product opportunity',
      title: 'Designed natively for touch',
      body: cfg.opportunity,
      visual: () => (
        <IPhoneFrame theme={cfg.theme} size="large" title={screens[cfg.compareMobileIndex].title}>
          {screens[cfg.compareMobileIndex].render()}
        </IPhoneFrame>
      ),
    },
    {
      kicker: 'Key interface',
      title: screens[2].title,
      body: screens[2].description,
      visual: () => (
        <IPhoneFrame theme={cfg.theme} size="large" title={screens[2].title}>
          {screens[2].render()}
        </IPhoneFrame>
      ),
    },
    {
      kicker: 'Key interface',
      title: screens[4].title,
      body: screens[4].description,
      visual: () => (
        <IPhoneFrame theme={cfg.theme} size="large" title={screens[4].title}>
          {screens[4].render()}
        </IPhoneFrame>
      ),
    },
    {
      kicker: 'Completion & output',
      title: screens[5].title,
      body: screens[5].description,
      note: 'Validation next: ' + cfg.validation[0],
      visual: () => (
        <IPhoneFrame theme={cfg.theme} size="large" title={screens[5].title}>
          {screens[5].render()}
        </IPhoneFrame>
      ),
    },
  ];

  return (
    <main id="main" tabIndex={-1} className="mc-page">
      {/* 1. Hero */}
      <section className="mc-hero">
        <div className="mc-shell mc-hero-grid">
          <div>
            <p className="mc-kicker">{cfg.kicker}</p>
            <h1>{cfg.title}</h1>
            <p className="mc-hero-sub">{cfg.subtitle}</p>
            <div className="mc-hero-actions">
              <a className="mc-btn-primary" href="#prototype">
                Explore prototype ↓
              </a>
              <PresentationModeButton deckTitle={`${cfg.title} Mobile Concept`} slides={slides} />
              <Link className="mc-btn-secondary" href={`/lab/${slug}`}>
                Try web app <ArrowUpRight size={16} />
              </Link>
            </div>
            <p className="mc-concept-banner">
              Proposed mobile experience — high-fidelity interactive concept screens only. Not a shipped native app.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
            <IPhoneFrame theme={cfg.theme} size="large" title={screens[0].title}>
              {screens[0].render()}
            </IPhoneFrame>
          </div>
        </div>
      </section>

      {/* 2. Context, Problem & Scenario */}
      <section className="mc-section">
        <div className="mc-shell">
          <div className="mc-two-col">
            <div className="mc-info-card">
              <h3>Problem</h3>
              <p>{cfg.problem}</p>
            </div>
            <div className="mc-info-card">
              <h3>Product opportunity</h3>
              <p>{cfg.opportunity}</p>
            </div>
          </div>
          <div className="mc-info-card" style={{ marginTop: 20 }}>
            <h3>Intended mobile scenario</h3>
            <p>{cfg.scenario}</p>
          </div>
        </div>
      </section>

      {/* 3. Desktop <-> Mobile Comparison */}
      <section className="mc-section" id="comparison">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Cross-platform design decision</p>
            <h2>Desktop web app vs. proposed mobile experience.</h2>
            <p>A direct comparison showing how layout, hierarchy, and controls evolve from keyboard to thumb.</p>
          </div>
          <DesktopMobileCompare
            productName={cfg.title}
            desktop={desktop}
            mobileTheme={cfg.theme}
            mobileTitle={screens[cfg.compareMobileIndex].title}
            mobileScreen={screens[cfg.compareMobileIndex].render}
            rationale={cfg.compareRationale}
            webHref={`/lab/${slug}`}
          />
        </div>
      </section>

      {/* 4. Interactive Prototype */}
      <section className="mc-section" id="prototype">
        <div className="mc-shell">
          <MobileFlowExplorer
            kicker="Interactive concept prototype"
            heading={`${cfg.title} mobile walkthrough`}
            screens={screens}
          />
        </div>
      </section>

      {/* 5. All 6 Screens Grid */}
      <section className="mc-section">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile screen system</p>
            <h2>Six editable concept screens.</h2>
          </div>
          <div className="mc-gallery-grid">
            {screens.map((s) => (
              <IPhoneFrame key={s.id} theme={s.theme} title={s.title} caption={s.description}>
                {s.render()}
              </IPhoneFrame>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Design Decisions, Limitations & Validation */}
      <section className="mc-section" style={{ borderBottom: 0 }}>
        <div className="mc-shell">
          <div className="mc-decision-strip" style={{ marginTop: 0, marginBottom: 28 }}>
            {cfg.decisions.map((d) => (
              <div key={d.title}>
                <strong>{d.title}</strong>
                <p>{d.body}</p>
              </div>
            ))}
          </div>
          <div className="mc-two-col">
            <div className="mc-info-card">
              <h3>Limitations</h3>
              <ul>
                {cfg.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="mc-info-card">
              <h3>Future validation</h3>
              <ul>
                {cfg.validation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mc-hero-actions" style={{ marginTop: 32 }}>
            <Link className="mc-btn-primary" href={`/lab/${slug}`}>
              Open working web app <ArrowUpRight size={16} />
            </Link>
            <Link className="mc-btn-secondary" href={`/projects/${slug}`}>
              Read full case study
            </Link>
          </div>
        </div>
      </section>

      <MobileNextProject {...cfg.next} />
    </main>
  );
}
