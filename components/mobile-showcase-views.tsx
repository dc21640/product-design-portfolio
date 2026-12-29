'use client';

import Link from 'next/link';
import { IPhoneFrame, MobileFlowExplorer } from '@/components/mobile-frame';
import { rollScreens } from '@/components/roll-screens';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';

const coreFlowIds = ['home', 'create', 'invite', 'album', 'recap'];
const coreFlow = coreFlowIds.map((id) => rollScreens.find((s) => s.id === id)!);

export function RollConceptView() {
  return (
    <main id="main" tabIndex={-1} className="mc-page">
      {/* 1. Hero */}
      <section className="mc-hero">
        <div className="mc-shell mc-hero-grid">
          <div>
            <p className="mc-kicker">Independent mobile product concept</p>
            <h1>ROLL.</h1>
            <p className="mc-hero-sub">Every perspective. One shared memory.</p>
            <p className="mc-hero-sub" style={{ fontSize: 16, marginTop: -12 }}>
              A private, photo-first mobile concept where friends combine every frame from a trip, concert, or night
              out into one calm collaborative album.
            </p>
            <div className="mc-hero-actions">
              <a className="mc-btn-primary" href="#walkthrough">
                Explore walkthrough ↓
              </a>
              <Link className="mc-btn-secondary" href="/mobile">
                All mobile concepts ↗
              </Link>
            </div>
            <p className="mc-concept-banner">
              Visual product concept — interactive screen walkthrough only. No live accounts, multiuser syncing, or
              cloud photo storage are implemented.
            </p>
          </div>
          <div className="mc-hero-trio" aria-label="ROLL hero mobile screens">
            <div className="mc-trio-side">
              <IPhoneFrame theme="roll" size="compact">
                {rollScreens[0].render()}
              </IPhoneFrame>
            </div>
            <div className="mc-trio-center">
              <IPhoneFrame theme="roll" size="large" title="Blacksburg Autumn · Home">
                {rollScreens[1].render()}
              </IPhoneFrame>
            </div>
            <div className="mc-trio-side">
              <IPhoneFrame theme="roll" size="compact">
                {rollScreens[7].render()}
              </IPhoneFrame>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Problem & Opportunity */}
      <section className="mc-section">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Problem &amp; opportunity</p>
            <h2>Shared moments end up scattered across five phones.</h2>
            <p>
              After a weekend trip or graduation, photos live across compressed group chats, private camera rolls, and
              performative social feeds. ROLL imagines a quieter alternative designed strictly for the people who were
              there.
            </p>
          </div>
          <div className="mc-two-col">
            <div className="mc-info-card">
              <h3>The problem</h3>
              <ul>
                <li>Friends hesitate to share full sets of candid photos inside noisy public social apps.</li>
                <li>Messaging threads compress images and bury favorite frames under days of replies.</li>
                <li>No one sees the whole story until weeks later — if ever.</li>
              </ul>
            </div>
            <div className="mc-info-card">
              <h3>Primary user scenario</h3>
              <p>
                Four friends spend an autumn weekend in Blacksburg. One creates a private album and shares a QR code at
                dinner. Everyone contributes photos during the trip, unlocks them together via{' '}
                <strong>The Reveal</strong>, and saves a calm editorial recap of the weekend.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Core Walkthrough */}
      <section className="mc-section" id="walkthrough">
        <div className="mc-shell">
          <MobileFlowExplorer
            kicker="Interactive concept walkthrough"
            heading="Home → Create → Invite → Album → Recap"
            screens={coreFlow}
          />
        </div>
      </section>

      {/* 4. All 10 High-Fidelity Screens */}
      <section className="mc-section" id="screens">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Complete mobile screen system</p>
            <h2>Ten art-directed concept screens.</h2>
            <p>
              Built as editable React and CSS iPhone-proportioned mockups using authentic bundled editorial photography
              and safe-area spacing — never flattened wireframe boxes.
            </p>
          </div>
          <div className="mc-gallery-grid">
            {rollScreens.map((screen) => (
              <IPhoneFrame key={screen.id} theme={screen.theme} title={screen.title} caption={screen.description}>
                {screen.render()}
              </IPhoneFrame>
            ))}
          </div>
        </div>
      </section>

      {/* 5. The Reveal Spotlight */}
      <section className="mc-section">
        <div className="mc-shell mc-spotlight">
          <div>
            <p className="mc-kicker">Signature feature concept</p>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', letterSpacing: '-0.035em', margin: '0 0 14px' }}>
              The Reveal turns photo sharing into a shared pause.
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--portfolio-body)' }}>
              Inspired by waiting for a disposable camera to develop, friends can optionally keep uploads hidden until
              the next morning. Everyone discovers the night’s perspectives together — with zero public likes or
              algorithmic pressure.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
            <IPhoneFrame theme="roll" title="08 · The Reveal">
              {rollScreens[7].render()}
            </IPhoneFrame>
            <IPhoneFrame theme="roll" title="09 · Album Recap">
              {rollScreens[8].render()}
            </IPhoneFrame>
          </div>
        </div>
      </section>

      {/* 6. Visual Design System */}
      <section className="mc-section">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Visual design system</p>
            <h2>Intimate charcoal, warm paper, one quiet amber accent.</h2>
            <p>ROLL stays cohesive with the dark portfolio while adopting a warmer photographic personality.</p>
          </div>
          <div className="mc-tokens-grid">
            {[
              { name: 'Darkroom Charcoal', hex: '#121110' },
              { name: 'Warm Surface', hex: '#181512' },
              { name: 'Film Cream', hex: '#f5efe6' },
              { name: 'Amber Accent', hex: '#e9a16b' },
              { name: 'Danger Coral', hex: '#f0958d' },
            ].map((t) => (
              <div className="mc-swatch" key={t.name}>
                <i style={{ background: t.hex }} />
                <strong>{t.name}</strong>
                <span>{t.hex}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Honest Limitations & Next Steps */}
      <section className="mc-section" style={{ borderBottom: 0 }}>
        <div className="mc-shell">
          <div className="mc-two-col">
            <div className="mc-info-card">
              <h3>Concept limitations</h3>
              <ul>
                <li>Independent design concept — no live backend, accounts, push notifications, or cloud uploads.</li>
                <li>Uses bundled editorial demonstration photography rather than user-submitted event albums.</li>
                <li>No fabricated user interviews, usability study counts, or retention claims.</li>
              </ul>
            </div>
            <div className="mc-info-card">
              <h3>Future validation plan</h3>
              <ul>
                <li>Test invite-link trust and privacy comprehension with small friend groups after a real trip.</li>
                <li>Evaluate whether delayed Reveal timing increases anticipation or causes forgotten uploads.</li>
                <li>Validate original-quality export workflows and album retention expectations.</li>
              </ul>
            </div>
          </div>
          <div className="mc-hero-actions" style={{ marginTop: 40 }}>
            <Link className="mc-btn-primary" href="/mobile">
              View all 5 mobile concepts →
            </Link>
            <Link className="mc-btn-secondary" href="/#work">
              ← Back to portfolio
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export function MobileHubView() {
  return (
    <main id="main" tabIndex={-1} className="mc-page">
      {/* Hero */}
      <section className="mc-hero">
        <div className="mc-shell">
          <p className="mc-kicker">Mobile product design</p>
          <h1 style={{ fontSize: 'clamp(40px, 5.5vw, 72px)', maxWidth: 820 }}>
            Five products designed for the palm of your hand.
          </h1>
          <p className="mc-hero-sub">
            Introducing <strong>ROLL</strong> — an original private photo-sharing concept — alongside native mobile
            adaptations reimagining Clarity AI, TransitFlow, Muse, and Exposure for touch-first interactions.
          </p>
          <p className="mc-concept-banner" style={{ maxWidth: 740 }}>
            These mobile screens are high-fidelity design concepts built as editable React/CSS iPhone mockups — not
            shipped native iOS/Android applications or live multiuser backends. Each existing web application remains
            interactive under <code>/lab/*</code>.
          </p>
          <nav className="mc-jump-nav" aria-label="Jump to mobile concept">
            <a href="#roll">ROLL (New)</a>
            <a href="#clarity-ai">Clarity AI</a>
            <a href="#transitflow">TransitFlow</a>
            <a href="#muse">Muse</a>
            <a href="#exposure">Exposure</a>
          </nav>
        </div>
      </section>

      {/* Featured New Concept: ROLL */}
      <section className="mc-section" id="roll">
        <div className="mc-shell mc-spotlight">
          <div>
            <p className="mc-kicker">Featured new concept</p>
            <h2 style={{ fontSize: 'clamp(34px, 4.5vw, 56px)', letterSpacing: '-0.04em', margin: '0 0 12px' }}>
              ROLL.
            </h2>
            <p style={{ fontSize: 19, color: 'var(--portfolio-text)', margin: '0 0 12px' }}>
              Every perspective. One shared memory.
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--portfolio-body)', margin: '0 0 24px' }}>
              A private collaborative album app with 10 art-directed screens, delayed group reveals, QR invites, and
              calm editorial recaps — zero public feeds, zero likes race.
            </p>
            <div className="mc-hero-actions">
              <Link className="mc-btn-primary" href="/mobile/roll">
                Open full ROLL case study →
              </Link>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
            <IPhoneFrame theme="roll" size="compact" title="Welcome">
              {rollScreens[0].render()}
            </IPhoneFrame>
            <IPhoneFrame theme="roll" title="Shared Album">
              {rollScreens[4].render()}
            </IPhoneFrame>
          </div>
        </div>
      </section>

      {/* Clarity AI Mobile Adaptation */}
      <section className="mc-section" id="clarity-ai">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Analytical &amp; precise</p>
            <h2>Clarity AI — Mobile Research Workspace</h2>
            <p>
              Adapts evidence-first research to narrow viewports with full-screen citation sheets, stacked source
              comparison, and clear separation between evidence search and optional AI synthesis.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-secondary" href="/lab/clarity-ai">
                Open working web app ↗
              </Link>
              <Link className="mc-btn-secondary" href="/projects/clarity-ai">
                Case study
              </Link>
            </div>
          </div>
          <MobileFlowExplorer
            kicker="6 mobile concept screens"
            heading="Clarity AI touch workflow"
            screens={clarityMobileScreens}
          />
          <div className="mc-decision-strip">
            <div>
              <strong>Mobile design decision</strong>
              <p>Replaced the desktop split-pane inspector with a full-screen citation sheet so reading stays comfortable at 390px without losing the active question.</p>
            </div>
            <div>
              <strong>Touch &amp; gesture model</strong>
              <p>Stacked source-comparison cards, thumb-reachable scope toggles, and one-tap return paths back to the exact answer excerpt.</p>
            </div>
            <div>
              <strong>Concept vs. live app</strong>
              <p>The working web app at <code>/lab/clarity-ai</code> runs real retrieval and exports; these mobile frames illustrate a native iOS adaptation.</p>
            </div>
          </div>
        </div>
      </section>

      {/* TransitFlow Mobile Adaptation */}
      <section className="mc-section" id="transitflow">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Geographic &amp; navigational</p>
            <h2>TransitFlow — Mobile Trip Planner</h2>
            <p>
              Native bottom-sheet planning paired with a dark Blacksburg map, distinct transfer markers, and honest
              scheduled-only labels. Route examples shown inside the mockups are concept illustrations derived from
              the app’s synthetic sample timetable.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-secondary" href="/lab/transitflow">
                Open working web app ↗
              </Link>
              <Link className="mc-btn-secondary" href="/projects/transitflow">
                Case study
              </Link>
            </div>
          </div>
          <MobileFlowExplorer
            kicker="6 mobile concept screens"
            heading="TransitFlow touch workflow"
            screens={transitMobileScreens}
          />
          <div className="mc-decision-strip">
            <div>
              <strong>Mobile design decision</strong>
              <p>Bottom-sheet trip planning keeps the dark Blacksburg map visible above active results instead of burying the route behind a full-page form.</p>
            </div>
            <div>
              <strong>Touch &amp; gesture model</strong>
              <p>Large stop-search rows with Stop ID disambiguation, quick Leave/Arrive toggle, and amber transfer rings separating each leg visually.</p>
            </div>
            <div>
              <strong>Concept vs. live app</strong>
              <p>The live GTFS planner runs at <code>/lab/transitflow</code>; mockups display illustrative sample times labeled scheduled only.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Muse Mobile Adaptation */}
      <section className="mc-section" id="muse">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Creative &amp; expressive</p>
            <h2>Muse — Mobile Creative Studio</h2>
            <p>
              Translates Muse’s warm editorial gallery and spatial moodboard editor into calm bottom-sheet saving and
              focused touch controls.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-secondary" href="/lab/muse">
                Open working web app ↗
              </Link>
              <Link className="mc-btn-secondary" href="/projects/muse">
                Case study
              </Link>
            </div>
          </div>
          <MobileFlowExplorer
            kicker="6 mobile concept screens"
            heading="Muse touch workflow"
            screens={museMobileScreens}
          />
          <div className="mc-decision-strip">
            <div>
              <strong>Mobile design decision</strong>
              <p>Splits discovery, saving, and canvas arrangement into focused bottom sheets so small screens never feel crowded by desktop toolbars.</p>
            </div>
            <div>
              <strong>Touch &amp; gesture model</strong>
              <p>Contextual bottom controls appear only for the selected item (Note, Resize, Undo), keeping photography unobstructed.</p>
            </div>
            <div>
              <strong>Concept vs. live app</strong>
              <p>The functional browser studio lives at <code>/lab/muse</code> with IndexedDB persistence and PNG/JSON export.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Exposure Mobile Adaptation */}
      <section className="mc-section" id="exposure" style={{ borderBottom: 0 }}>
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Professional &amp; image-focused</p>
            <h2>Exposure — Mobile Photography Workflow</h2>
            <p>
              Edge-to-edge darkroom culling, vertically stacked frame comparison, local-only client proofing, and
              honest original-file ZIP export.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-secondary" href="/lab/exposure">
                Open working web app ↗
              </Link>
              <Link className="mc-btn-secondary" href="/projects/exposure">
                Case study
              </Link>
            </div>
          </div>
          <MobileFlowExplorer
            kicker="6 mobile concept screens"
            heading="Exposure touch workflow"
            screens={exposureMobileScreens}
          />
          <div className="mc-decision-strip">
            <div>
              <strong>Mobile design decision</strong>
              <p>Edge-to-edge uncropped review keeps photography primary while stacking frame comparisons vertically for confident one-handed culling.</p>
            </div>
            <div>
              <strong>Touch &amp; gesture model</strong>
              <p>Swipe between frames, tap explicit Pick/Reject buttons, and keep photographer ratings strictly separate from client proofing approvals.</p>
            </div>
            <div>
              <strong>Concept vs. live app</strong>
              <p>Real IndexedDB import, culling, proofing simulation, and exact-byte ZIP export run at <code>/lab/exposure</code>.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
