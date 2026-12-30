'use client';

import '@/app/feature-chapters.css';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight } from '@/components/icons';
import { IPhoneFrame } from '@/components/mobile-frame';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';
import { rollScreens } from '@/components/roll-screens';
import { productChapters, type FeatureChapter } from '@/lib/feature-chapters-data';
import type { DemoSlug } from '@/lib/demo-guides';

const screenLookup: Record<DemoSlug, typeof clarityMobileScreens> = {
  'clarity-ai': clarityMobileScreens,
  transitflow: transitMobileScreens,
  muse: museMobileScreens,
  exposure: exposureMobileScreens,
  roll: rollScreens,
};

function ClarityCitationWidget() {
  const [cite, setCite] = useState<'s1' | 's2'>('s1');
  return (
    <div className="fc-widget">
      <p className="fc-widget-title">Interactive closer look · Citation inspector</p>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#e6e6e8' }}>
        Retrieved evidence notes highlight switching tabs
        <button
          type="button"
          className="fc-cite-btn"
          aria-pressed={cite === 's1'}
          onClick={() => setCite('s1')}
        >
          [S1]
        </button>
        and unclear trust signals
        <button
          type="button"
          className="fc-cite-btn"
          aria-pressed={cite === 's2'}
          onClick={() => setCite('s2')}
        >
          [S2]
        </button>
        as friction points in the fictional sample notes.
      </p>
      <div className="fc-passage-box" aria-live="polite">
        <strong style={{ display: 'block', fontSize: 11, marginBottom: 6, color: '#8fb4d6' }}>
          {cite === 's1' ? 'Source [S1] · Field notes (fictional sample)' : 'Source [S2] · Reading diary (fictional sample)'}
        </strong>
        {cite === 's1' ? (
          <>
            “<mark>Verification was difficult: a student described switching between three tabs while verifying information for an assignment.</mark>”
          </>
        ) : (
          <>
            “<mark>Without seeing the quoted sentence beside the summary, the participant paused to double-check whether the claim matched the note.</mark>”
          </>
        )}
      </div>
    </div>
  );
}

function TransitRouteWidget() {
  const [replayKey, setReplayKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="fc-widget">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <p className="fc-widget-title">Interactive schematic · Scheduled trip</p>
        <button type="button" className="fc-mini-btn" onClick={() => setReplayKey((k) => k + 1)}>
          Replay route
        </button>
      </div>
      <svg key={replayKey} viewBox="0 0 360 170" className="fc-route-svg" aria-label="Simplified two-leg schematic: HWA then HWB">
        <path d="M0 50 H360 M0 120 H360 M110 0 V170 M240 0 V170" stroke="#222836" strokeWidth="1.2" />
        <path
          d="M42 128 Q112 120 178 82"
          stroke="#226699"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          className="fc-route-leg"
        />
        <path
          d="M178 82 Q242 52 318 44"
          stroke="#b04400"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          className="fc-route-leg"
          style={{ animationDelay: '320ms' }}
        />
        <circle cx="42" cy="128" r="7" fill="#2ea085" stroke="#fff" strokeWidth="2" />
        <circle cx="178" cy="82" r="8" fill="#f2c14e" stroke="#111316" strokeWidth="2" />
        <circle cx="318" cy="44" r="7" fill="#d96b62" stroke="#fff" strokeWidth="2" />
        <text x="42" y="152" fill="#d0d0d2" fontSize="11" textAnchor="middle">Origin</text>
        <text x="178" y="108" fill="#f2c14e" fontSize="11" textAnchor="middle">Transfer (7m)</text>
        <text x="318" y="28" fill="#d0d0d2" fontSize="11" textAnchor="middle">North stop</text>
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, color: '#e2e2e4' }}>
          <strong>09:00 → 09:42</strong> · Sample timetable
        </span>
        <button
          type="button"
          className={`fc-mini-btn ${expanded ? 'is-on' : ''}`}
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? 'Hide details' : 'Expand details'}
        </button>
      </div>
      {expanded && (
        <div className="fc-passage-box" style={{ display: 'grid', gap: 4 }}>
          <span>HWA · Board 09:00 → Alight 09:25</span>
          <span style={{ color: '#f2c14e' }}>Same-stop wait · 7 minutes</span>
          <span>HWB · Board 09:32 → Arrive 09:42</span>
        </div>
      )}
    </div>
  );
}

function MuseCollectWidget() {
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState('Warm daylight + quiet geometric shadow.');
  return (
    <div className="fc-widget">
      <p className="fc-widget-title">Interactive closer look · Save to board</p>
      <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 12, alignItems: 'center' }}>
        <div style={{ borderRadius: 10, overflow: 'hidden', aspectRatio: '4/5' }}>
          <img
            src="/demo-media/poster-04.jpg"
            alt="Imperfect systems geometric poster sample"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <strong style={{ fontSize: 14 }}>Imperfect systems</strong>
          <span style={{ fontSize: 12, color: '#b4b4b8' }}>Board: Quiet structures</span>
          <button
            type="button"
            className={`fc-mini-btn ${saved ? 'is-on' : ''}`}
            aria-pressed={saved}
            onClick={() => setSaved((s) => !s)}
          >
            {saved ? '✓ Saved to Quiet structures' : '+ Save to board'}
          </button>
        </div>
      </div>
      <label style={{ display: 'grid', gap: 5, fontSize: 12, color: '#b4b4b8' }}>
        Sample direction note
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.18)',
            background: '#111214',
            color: '#f7f7f5',
            font: 'inherit',
            fontSize: 13,
          }}
        />
      </label>
    </div>
  );
}

function ExposureRateWidget() {
  const [rating, setRating] = useState(4);
  const [picked, setPicked] = useState(true);
  return (
    <div className="fc-widget">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="fc-widget-title">Interactive closer look · Culling</p>
        <span style={{ fontSize: 12, color: '#e0c18d' }}>{picked ? '1 select ready' : '0 selects'}</span>
      </div>
      <div style={{ borderRadius: 10, overflow: 'hidden', background: '#090a0b' }}>
        <img
          src="/editorial/street-2.jpg"
          alt="Asakusa at dusk sample photograph"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div role="group" aria-label="Rate demonstration photo" style={{ display: 'flex', gap: 4 }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="fc-mini-btn"
              style={{ minWidth: 34, padding: '4px 8px', color: star <= rating ? '#e0c18d' : '#777' }}
              aria-label={`Rate ${star} stars`}
              aria-pressed={star === rating}
              onClick={() => setRating(star)}
            >
              {star <= rating ? '★' : '☆'}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`fc-mini-btn ${picked ? 'is-on' : ''}`}
          aria-pressed={picked}
          onClick={() => setPicked((p) => !p)}
        >
          {picked ? '♥ Picked' : '♡ Pick frame'}
        </button>
      </div>
    </div>
  );
}

const rollSamplePhotos = [
  { src: '/editorial/street-5.jpg', by: 'Daven' },
  { src: '/editorial/street-2.jpg', by: 'Maya' },
  { src: '/editorial/street-1.jpg', by: 'Jordan' },
  { src: '/editorial/street-6.jpg', by: 'Sam' },
];

function RollContributorsWidget() {
  const [filter, setFilter] = useState<'All' | 'Daven' | 'Maya' | 'Jordan' | 'Sam'>('All');
  const shown = filter === 'All' ? rollSamplePhotos : rollSamplePhotos.filter((p) => p.by === filter);
  return (
    <div className="fc-widget">
      <p className="fc-widget-title">Interactive closer look · Demo Friends</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(['All', 'Daven', 'Maya', 'Jordan', 'Sam'] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={`fc-mini-btn ${filter === name ? 'is-on' : ''}`}
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="fc-photo-grid-sm">
        {shown.map((p) => (
          <div key={p.src} className="fc-photo-cell">
            <img src={p.src} alt={`${p.by} sample frame`} />
            <span className="fc-photo-badge">{p.by}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RollRevealWidget() {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div className="fc-widget">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <p className="fc-widget-title">Interactive closer look · The Reveal</p>
        <button
          type="button"
          className={`fc-mini-btn ${unlocked ? '' : 'is-on'}`}
          onClick={() => setUnlocked((u) => !u)}
        >
          {unlocked ? 'Replay Reveal' : 'Trigger Reveal'}
        </button>
      </div>
      <div className="fc-photo-grid-sm">
        {rollSamplePhotos.map((p) => (
          <div key={p.src} className={`fc-photo-cell ${unlocked ? '' : 'is-locked'}`}>
            <img src={p.src} alt={unlocked ? `${p.by} revealed sample frame` : 'Hidden until Reveal'} />
            <span className="fc-photo-badge">{unlocked ? p.by : 'Hidden'}</span>
          </div>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 12, color: '#b4b4b8' }}>
        {unlocked
          ? 'Unlocked locally — all four Demo Friends frames are now visible.'
          : 'Simulated delayed-reveal state. Click Trigger Reveal to unlock locally.'}
      </p>
    </div>
  );
}

function renderChapterVisual(slug: DemoSlug, chapter: FeatureChapter) {
  if (chapter.screenKind === 'interactive') {
    switch (chapter.interactiveWidget) {
      case 'clarity-citation':
        return <ClarityCitationWidget />;
      case 'transit-route':
        return <TransitRouteWidget />;
      case 'muse-collect':
        return <MuseCollectWidget />;
      case 'exposure-rate':
        return <ExposureRateWidget />;
      case 'roll-contributors':
        return <RollContributorsWidget />;
      case 'roll-reveal':
        return <RollRevealWidget />;
      default:
        break;
    }
  }
  const screens = screenLookup[slug];
  const screen = screens[chapter.screenIndex ?? 0] ?? screens[0];
  return (
    <IPhoneFrame theme={screen.theme} size="default" title={screen.title} time={screen.time}>
      {screen.render()}
    </IPhoneFrame>
  );
}

export function FeatureChapters({ slug }: { slug: DemoSlug }) {
  const config = productChapters[slug];
  const [activeIdx, setActiveIdx] = useState(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [playing, setPlaying] = useState(false);

  const current = config.chapters[activeIdx] ?? config.chapters[0];
  const style = { '--fc-accent': config.accent } as CSSProperties;

  // Auto-advance tour when playing (never under prefers-reduced-motion)
  useEffect(() => {
    if (!tourOpen || !playing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlaying(false);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((idx) => (idx + 1) % config.chapters.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [tourOpen, playing, config.chapters.length]);

  // Keyboard controls for tour modal
  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTourOpen(false);
        setPlaying(false);
      } else if (e.key === 'ArrowRight') {
        setPlaying(false);
        setActiveIdx((idx) => (idx + 1) % config.chapters.length);
      } else if (e.key === 'ArrowLeft') {
        setPlaying(false);
        setActiveIdx((idx) => (idx - 1 + config.chapters.length) % config.chapters.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen, config.chapters.length]);

  return (
    <section
      className="fc-section"
      id="feature-chapters"
      aria-labelledby={`fc-title-${slug}`}
      style={style}
    >
      <div className="shell">
        <div className="fc-top">
          <div className="fc-head">
            <p className="ps-kicker" style={{ margin: 0 }}>
              Product chapters
            </p>
            <h2 id={`fc-title-${slug}`}>{config.heading}</h2>
            <p>{config.intro}</p>
          </div>
          <button
            type="button"
            className="fc-highlights-btn"
            onClick={() => {
              setActiveIdx(0);
              setTourOpen(true);
              setPlaying(false);
            }}
          >
            Explore the highlights →
          </button>
        </div>

        <div className="fc-grid">
          <div>
            <div className="fc-list" role="tablist" aria-label={`${config.productName} feature chapters`}>
              {config.chapters.map((chapter, idx) => (
                <button
                  key={chapter.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIdx}
                  className={`fc-card ${idx === activeIdx ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <span className="fc-card-kicker">{chapter.kicker}</span>
                  <strong>{chapter.title}</strong>
                  <p>{chapter.description}</p>
                </button>
              ))}
            </div>
            <div className="fc-footer-row">
              <Link className="fc-cta" href={config.ctaHref}>
                {config.ctaLabel} <ArrowUpRight size={17} />
              </Link>
              <p className="fc-note">{config.honestNote}</p>
            </div>
          </div>

          <div className="fc-stage-col">
            <div className="fc-stage" aria-live="polite">
              <div className="fc-stage-anim" key={current.id}>
                {renderChapterVisual(slug, current)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {tourOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fc-tour-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${config.productName} highlights tour`}
            style={style}
          >
            <div>
              <header className="fc-tour-top">
                <strong style={{ fontSize: 15 }}>
                  {config.productName} · Highlights ({activeIdx + 1} / {config.chapters.length})
                </strong>
                <button
                  type="button"
                  className="fc-mini-btn"
                  onClick={() => {
                    setTourOpen(false);
                    setPlaying(false);
                  }}
                >
                  Exit (Esc)
                </button>
              </header>
              <div className="fc-tour-progress">
                <i style={{ width: `${((activeIdx + 1) / config.chapters.length) * 100}%` }} />
              </div>
            </div>

            <div className="fc-tour-body">
              <div>
                <p className="fc-card-kicker" style={{ margin: 0 }}>
                  {current.kicker}
                </p>
                <h3>{current.title}</h3>
                <p>{current.description}</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div className="fc-stage-anim" key={`tour-${current.id}`}>
                  {renderChapterVisual(slug, current)}
                </div>
              </div>
            </div>

            <footer className="fc-tour-controls">
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="fc-mini-btn"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx((idx) => (idx - 1 + config.chapters.length) % config.chapters.length);
                  }}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className={`fc-mini-btn ${playing ? 'is-on' : ''}`}
                  onClick={() => setPlaying((p) => !p)}
                >
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  className="fc-mini-btn"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx((idx) => (idx + 1) % config.chapters.length);
                  }}
                >
                  Next →
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="fc-mini-btn"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx(0);
                  }}
                >
                  Restart
                </button>
                <Link className="fc-cta" style={{ minHeight: 36, padding: '6px 16px', fontSize: 12 }} href={config.ctaHref}>
                  {config.ctaLabel} ↗
                </Link>
              </div>
            </footer>
          </div>,
          document.body
        )}
    </section>
  );
}
