'use client';

import Link from 'next/link';
import { ArrowUpRight } from '@/components/icons';
import { IPhoneFrame, MobileFlowExplorer } from '@/components/mobile-frame';
import {
  DesktopMobileCompare,
  MobileNextProject,
  PresentationModeButton,
  type PresentationSlide,
} from '@/components/mobile-exhibition-kit';
import { rollScreens } from '@/components/roll-screens';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';
import { productScreenshots } from '@/lib/product-screenshots';

const coreFlowIds = ['welcome', 'home', 'create', 'invite', 'album', 'add-photos', 'viewer', 'recap'];
const coreFlow = coreFlowIds.map((id) => rollScreens.find((s) => s.id === id)!);

const rollSlides: PresentationSlide[] = [
  {
    kicker: 'Independent mobile product concept',
    title: 'ROLL.',
    body: 'Every perspective. One shared memory. A private collaborative album concept built for small groups of friends.',
    note: 'Visual concept only — no live multiuser backend, accounts, or cloud storage.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="01 · Welcome">
        {rollScreens[0].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'The problem',
    title: 'Shared memories fragment across five phones.',
    body: 'Group chats compress photos and bury favorite shots beneath replies. Public social apps reward performance over candid memory keeping.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="02 · Home">
        {rollScreens[1].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey A · Create & invite',
    title: 'Start private by default.',
    body: 'Organizers name the event, set an optional Reveal timer, and verify invite-only visibility before inviting a single person.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="03 · Create Album">
        {rollScreens[2].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey A · Invite friends',
    title: 'Dinner-table QR invitation.',
    body: 'Friends scan once or open an expiring link — clearly previewing privacy expectations and members before joining.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="04 · Invite Friends">
        {rollScreens[3].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey D · Privacy',
    title: 'Transparent joining.',
    body: 'Invited friends see exact contributor counts and the absence of public feeds or follower graphs before accepting.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="11 · Accept Invitation">
        {rollScreens[10].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey B · Contribute',
    title: 'Add multiple frames without friction.',
    body: 'Numbered selection rings and an original-quality indicator replace opaque messaging-app compression.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="06 · Add Photos">
        {rollScreens[5].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey C · Relive together',
    title: 'Filter by every friend’s perspective.',
    body: 'Contributor chips let participants browse the whole weekend or jump straight to one friend’s roll.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="05 · Shared Album">
        {rollScreens[4].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey C · Photo viewer',
    title: 'Full-screen frames, quiet reactions.',
    body: 'Photography takes the full canvas with subtle contributor credit and comments instead of public likes counts.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="07 · Photo Viewer">
        {rollScreens[6].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Journey E · The Reveal',
    title: 'A shared pause before unlocking.',
    body: 'Optional morning reveal lets everyone experience the night’s perspectives simultaneously without manipulative streak mechanics.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="08 · The Reveal">
        {rollScreens[7].render()}
      </IPhoneFrame>
    ),
  },
  {
    kicker: 'Completion & validation',
    title: 'Keepsake recap & next steps.',
    body: 'Editorial recap turns 42 scattered shots into one calm visual story. Next step: validate invite trust and Reveal timing with real friend groups.',
    visual: () => (
      <IPhoneFrame theme="roll" size="large" title="09 · Album Recap">
        {rollScreens[8].render()}
      </IPhoneFrame>
    ),
  },
];

const rollJourneys = [
  { label: 'Journey A', title: 'Create a shared memory', text: 'Create album → Name event → Pick cover → Invite friends → View album.' },
  { label: 'Journey B', title: 'Contribute photographs', text: 'Open empty or active roll → Select frames → Review count → Add to collection.' },
  { label: 'Journey C', title: 'Relive an event', text: 'Browse shared grid → Filter by friend → Inspect full-screen frame → Explore recap.' },
  { label: 'Journey D', title: 'Privacy & permissions', text: 'Accept invitation clearly → Manage members → Control downloads → Leave cleanly.' },
  { label: 'Journey E', title: 'The Reveal', text: 'Optional delayed unlock shows what members see before and after development.' },
];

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
                Explore prototype ↓
              </a>
              <Link className="mc-btn-secondary" href="/lab/roll">
                Try local demo ↗
              </Link>
              <Link className="mc-btn-secondary" href="/projects/roll">
                Case study ↗
              </Link>
              <PresentationModeButton deckTitle="ROLL — Mobile Product Concept" slides={rollSlides} />
            </div>
            <p className="mc-concept-banner">
              Visual product concept — interactive screen prototype only. No live accounts, multiuser syncing, or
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

      {/* 2. Problem, Scenario & Five Core Journeys */}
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
          <div className="mc-journeys-grid">
            {rollJourneys.map((j) => (
              <div className="mc-info-card" key={j.label} style={{ padding: 20 }}>
                <p className="mc-kicker" style={{ marginBottom: 6 }}>{j.label}</p>
                <h3 style={{ fontSize: 16, marginBottom: 6 }}>{j.title}</h3>
                <p style={{ fontSize: 13, margin: 0 }}>{j.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive Core Prototype */}
      <section className="mc-section" id="walkthrough">
        <div className="mc-shell">
          <MobileFlowExplorer
            kicker="Interactive concept prototype"
            heading="Welcome → Home → Create → Invite → Album → Recap"
            screens={coreFlow}
          />
        </div>
      </section>

      {/* 4. All 12 High-Fidelity Screens */}
      <section className="mc-section" id="screens">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Complete mobile screen system</p>
            <h2>Twelve art-directed concept screens.</h2>
            <p>
              Built as editable React and CSS iPhone-proportioned mockups using authentic bundled editorial photography
              and safe-area spacing — including privacy acceptance and empty-album states.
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
            <p className="mc-kicker">Signature feature concept · Journey E</p>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', letterSpacing: '-0.035em', margin: '0 0 14px' }}>
              The Reveal turns photo sharing into a shared pause.
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--portfolio-body)' }}>
              Inspired by waiting for a disposable camera to develop, friends can optionally keep uploads hidden until
              the next morning. Everyone discovers the night’s perspectives together — with zero public likes,
              streaks, or coercive engagement mechanics.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
            <IPhoneFrame theme="roll" title="08 · The Reveal (Ready)">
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
        </div>
      </section>

      <MobileNextProject
        label="Continue the exhibition"
        title="Clarity AI Mobile"
        category="AI tools · Evidence-first research"
        href="/mobile/clarity-ai"
      />
    </main>
  );
}

export function MobileHubView() {
  return (
    <main id="main" tabIndex={-1} className="mc-page">
      {/* Exhibition Hero */}
      <section className="mc-hero">
        <div className="mc-shell">
          <p className="mc-kicker">Mobile product design exhibition</p>
          <h1 style={{ fontSize: 'clamp(42px, 5.8vw, 78px)', maxWidth: 860 }}>
            Designed for the way we move.
          </h1>
          <p className="mc-hero-sub">
            Five explorations in mobile interaction, from shared memories and creative tools to research, photography,
            and navigation.
          </p>
          <p className="mc-concept-banner" style={{ maxWidth: 760 }}>
            <strong>ROLL</strong> is an original mobile product concept. <strong>Clarity AI</strong>,{' '}
            <strong>TransitFlow</strong>, <strong>Muse</strong>, and <strong>Exposure</strong> are proposed mobile
            adaptations of working web applications available under <code>/lab/*</code>. All 36 phone screens are
            editable React/CSS prototypes — not shipped native apps.
          </p>
          <nav className="mc-jump-nav" aria-label="Jump to mobile concept">
            <a href="#roll">ROLL (New concept)</a>
            <a href="#clarity-ai">Clarity AI</a>
            <a href="#transitflow">TransitFlow</a>
            <a href="#muse">Muse</a>
            <a href="#exposure">Exposure</a>
          </nav>
        </div>
      </section>

      {/* 1. ROLL — Multi-phone spread */}
      <section className="mc-section" id="roll">
        <div className="mc-shell mc-spotlight">
          <div>
            <p className="mc-kicker">New mobile concept · 12 screens</p>
            <h2 style={{ fontSize: 'clamp(36px, 4.6vw, 58px)', letterSpacing: '-0.04em', margin: '0 0 12px' }}>
              ROLL.
            </h2>
            <p style={{ fontSize: 20, color: 'var(--portfolio-text)', margin: '0 0 12px' }}>
              Every perspective. One shared memory.
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--portfolio-body)', margin: '0 0 24px' }}>
              Private collaborative albums with dinner-table QR invites, privacy-first joining, delayed group reveals,
              and calm editorial recaps — zero public feeds.
            </p>
            <div className="mc-hero-actions">
              <Link className="mc-btn-primary" href="/mobile/roll">
                Explore ROLL concept →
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

      {/* 2. Clarity AI — Strong desktop <-> mobile evidence comparison */}
      <section className="mc-section" id="clarity-ai">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Analytical &amp; precise</p>
            <h2>Clarity AI — Mobile Research Workspace</h2>
            <p>
              Adapts evidence-first research to narrow viewports with full-screen citation sheets, stacked source
              comparison, and strict separation between evidence search and optional AI synthesis.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-primary" href="/mobile/clarity-ai">
                Explore Concept →
              </Link>
              <Link className="mc-btn-secondary" href="/lab/clarity-ai">
                Try web app <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <DesktopMobileCompare
            productName="Clarity AI"
            desktop={productScreenshots['clarity-ai'].desktop}
            mobileTheme="dark"
            mobileTitle="Citation inspector"
            mobileScreen={clarityMobileScreens[3].render}
            rationale="Replaces the sticky desktop split-pane inspector with a full-screen citation sheet and stacked comparison cards so quotes remain effortless to read on a phone."
            webHref="/lab/clarity-ai"
          />
        </div>
      </section>

      {/* 3. TransitFlow — Map-first route explorer */}
      <section className="mc-section" id="transitflow">
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Geographic &amp; navigational</p>
            <h2>TransitFlow — Mobile Trip Planner</h2>
            <p>
              Native bottom-sheet planning paired with a dark Blacksburg map, distinct transfer markers, and honest
              scheduled-only labels derived from the synthetic sample timetable.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-primary" href="/mobile/transitflow">
                Explore Concept →
              </Link>
              <Link className="mc-btn-secondary" href="/lab/transitflow">
                Try web app <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <MobileFlowExplorer
            kicker="6 mobile concept screens"
            heading="TransitFlow touch workflow"
            screens={transitMobileScreens}
          />
        </div>
      </section>

      {/* 4. Muse — Editorial collage */}
      <section className="mc-section" id="muse">
        <div className="mc-shell mc-spotlight">
          <div>
            <p className="mc-kicker">Mobile adaptation · Creative &amp; expressive</p>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', letterSpacing: '-0.035em', margin: '0 0 14px' }}>
              Muse — Mobile Creative Studio
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--portfolio-body)', margin: '0 0 24px' }}>
              Translates Muse’s warm editorial gallery and spatial canvas into calm bottom-sheet saving and focused
              contextual touch controls.
            </p>
            <div className="mc-hero-actions">
              <Link className="mc-btn-primary" href="/mobile/muse">
                Explore Concept →
              </Link>
              <Link className="mc-btn-secondary" href="/lab/muse">
                Try web app <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
            <IPhoneFrame theme="warm" size="compact" title="Discover gallery">
              {museMobileScreens[0].render()}
            </IPhoneFrame>
            <IPhoneFrame theme="warm" title="Touch Studio">
              {museMobileScreens[4].render()}
            </IPhoneFrame>
          </div>
        </div>
      </section>

      {/* 5. Exposure — Large cinematic photography beside compact mobile reviewer */}
      <section className="mc-section" id="exposure" style={{ borderBottom: 0 }}>
        <div className="mc-shell">
          <div className="mc-section-head">
            <p className="mc-kicker">Mobile adaptation · Professional &amp; image-focused</p>
            <h2>Exposure — Mobile Photography Workflow</h2>
            <p>
              Edge-to-edge darkroom culling, vertically stacked frame comparison, local-only client proofing, and
              exact-byte ZIP export adapted for one-handed review.
            </p>
            <div className="mc-hero-actions" style={{ marginTop: 18 }}>
              <Link className="mc-btn-primary" href="/mobile/exposure">
                Explore Concept →
              </Link>
              <Link className="mc-btn-secondary" href="/lab/exposure">
                Try web app <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <div className="mc-exhibit-exposure">
            <div className="mc-exhibit-photo">
              <img
                src="/editorial/street-2.jpg"
                alt="Street photography sample frame featured in Exposure mobile culling concept"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <IPhoneFrame theme="exposure" title="Full-screen reviewer">
                {exposureMobileScreens[1].render()}
              </IPhoneFrame>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
