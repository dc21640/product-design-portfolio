'use client';

import { useState } from 'react';
import type { DemoSlug } from '@/lib/demo-guides';

export type SceneId = 0 | 1 | 2;

export type SceneMeta = {
  pill: string;
  title: string;
  description: string;
};

/* ── TRANSITFLOW: Three crisp flagship scenes ── */
const TRANSIT_STOPS = [
  { id: '1426', name: '1200 North Main Nbnd' },
  { id: '1101', name: 'Newman Library' },
  { id: '1417', name: '1200 North Main Sbnd' },
  { id: '1504', name: 'Burruss Hall' },
];

export function TransitFlowScenes({ index }: { index: SceneId }) {
  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [expanded, setExpanded] = useState(true);

  if (index === 0) {
    return (
      <div className="fa-ui-panel">
        <div className="fa-badge">
          <i aria-hidden="true" />
          Interactive demonstration · Published stop ID format (sample state)
        </div>
        <div className="fa-stop-grid">
          <div className="fa-field">
            <label htmlFor="tf-scene-from">From</label>
            <select
              id="tf-scene-from"
              value={fromIdx}
              onChange={(e) => setFromIdx(Number(e.target.value))}
            >
              {TRANSIT_STOPS.map((s, i) => (
                <option key={s.id} value={i}>
                  {s.name} (ID {s.id})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="fa-swap-btn"
            aria-label="Swap origin and destination"
            onClick={() => {
              setFromIdx(toIdx);
              setToIdx(fromIdx);
            }}
          >
            ⇅
          </button>
          <div className="fa-field">
            <label htmlFor="tf-scene-to">To</label>
            <select
              id="tf-scene-to"
              value={toIdx}
              onChange={(e) => setToIdx(Number(e.target.value))}
            >
              {TRANSIT_STOPS.map((s, i) => (
                <option key={s.id} value={i}>
                  {s.name} (ID {s.id})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="fa-summary-strip">
          <span>
            Ready to search <strong>{TRANSIT_STOPS[fromIdx].name}</strong> →{' '}
            <strong>{TRANSIT_STOPS[toIdx].name}</strong>
          </span>
          <span style={{ fontSize: 12, color: '#4ca68f', fontWeight: 600 }}>
            America/New_York · Scheduled only
          </span>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div>
        <div className="fa-img-toolbar">
          <span className="fa-badge">
            <i aria-hidden="true" />
            Real Blacksburg published GTFS map · Not live tracking
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="fa-toggle-btn"
              aria-pressed={zoomed}
              onClick={() => setZoomed(true)}
            >
              Focused corridor
            </button>
            <button
              type="button"
              className="fa-toggle-btn"
              aria-pressed={!zoomed}
              onClick={() => setZoomed(false)}
            >
              Full network
            </button>
          </div>
        </div>
        <div className={`fa-large-img-wrap ${zoomed ? 'is-zoomed' : ''}`}>
          <img
            src="/product-previews/transitflow-stops-desktop.webp"
            width={2880}
            height={1746}
            alt="TransitFlow Blacksburg published GTFS map with stop pins and From/To route picker."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fa-ui-panel">
      <div className="fa-img-toolbar" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="fa-route-pill" style={{ background: '#226699' }}>HWA</span>
          <span aria-hidden="true" style={{ color: '#888' }}>→</span>
          <span className="fa-route-pill" style={{ background: '#b04400' }}>HWB</span>
          <strong style={{ fontSize: 18 }}>09:00 → 09:42 · 42 min</strong>
        </div>
        <button
          type="button"
          className="fa-toggle-btn"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? 'Hide stops' : 'Expand stops'}
        </button>
      </div>
      <div className="fa-timeline">
        <div className="fa-leg-card">
          <div className="fa-leg-row">
            <strong>Board HWA · 09:00</strong>
            <span>Sample origin stop</span>
          </div>
          {expanded && <span>1 intermediate stop · Sample midpoint 09:20 · Alight 09:25</span>}
        </div>
        <div className="fa-leg-card is-transfer">
          <div className="fa-leg-row">
            <strong style={{ color: '#f2c14e' }}>Same-stop transfer · 7 min wait</strong>
            <span>Sample campus hub</span>
          </div>
          <span>Exact stop ID match required — never guessed walking routes.</span>
        </div>
        <div className="fa-leg-card is-leg2">
          <div className="fa-leg-row">
            <strong>Arrive HWB · 09:42</strong>
            <span>Board 09:32 · Sample north stop</span>
          </div>
        </div>
      </div>
      <span style={{ fontSize: 12, color: '#a6a6aa' }}>
        Sample two-leg schedule illustrating itinerary structure — not valid for actual travel.
      </span>
    </div>
  );
}

/* ── CLARITY AI: Three crisp scenes ── */
export function ClarityScenes({ index }: { index: SceneId }) {
  const [included, setIncluded] = useState({ s1: true, s2: true, s3: false });
  const [cite, setCite] = useState<'s1' | 's2'>('s1');

  if (index === 0) {
    const count = Object.values(included).filter(Boolean).length;
    return (
      <div className="fa-ui-panel">
        <div className="fa-img-toolbar" style={{ marginBottom: 0 }}>
          <span className="fa-badge"><i aria-hidden="true" />Active scope: {count} of 3 fictional sources</span>
        </div>
        {(
          [
            { id: 's1', title: 'Interview field notes · sample', meta: 'Text · Included in retrieval' },
            { id: 's2', title: 'Reading diary · sample', meta: 'Text · Included in retrieval' },
            { id: 's3', title: 'Early draft outline · sample', meta: 'Text · Optional context' },
          ] as const
        ).map((src) => (
          <button
            key={src.id}
            type="button"
            className="fa-leg-card"
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              borderLeftColor: included[src.id] ? '#8fb4d6' : 'rgba(255,255,255,0.2)',
              opacity: 1,
              color: 'inherit',
            }}
            aria-pressed={included[src.id]}
            onClick={() => setIncluded((prev) => ({ ...prev, [src.id]: !prev[src.id] }))}
          >
            <div className="fa-leg-row">
              <strong>{src.title}</strong>
              <span style={{ color: included[src.id] ? '#8fb4d6' : '#b4b4b8', fontWeight: 600 }}>
                {included[src.id] ? 'Included' : 'Excluded'}
              </span>
            </div>
            <span>{src.meta}</span>
          </button>
        ))}
      </div>
    );
  }

  if (index === 1) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="fa-large-img-wrap">
          <img
            src="/product-previews/clarity-ai-dark-desktop.webp"
            width={2560}
            height={1648}
            alt="Clarity AI dark evidence workspace with highlighted source passage."
          />
        </div>
        <div className="fa-ui-panel" style={{ maxWidth: '100%', padding: 20 }}>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#e6e6e8' }}>
            Inspect inline markers directly: tab switching
            <button type="button" className="fa-cite-inline" aria-pressed={cite === 's1'} onClick={() => setCite('s1')}>[S1]</button>
            and trust signals
            <button type="button" className="fa-cite-inline" aria-pressed={cite === 's2'} onClick={() => setCite('s2')}>[S2]</button>
          </p>
          <div className="fa-excerpt" aria-live="polite">
            {cite === 's1'
              ? <>“<mark>Verification was difficult: a student described switching between three tabs while verifying information for an assignment.</mark>”</>
              : <>“<mark>Without seeing the quoted sentence beside the summary, the participant paused to double-check whether the claim matched the note.</mark>”</>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fa-ui-panel" style={{ maxWidth: 920 }}>
      <div className="fa-compare-grid">
        <div className="fa-excerpt">
          <strong style={{ display: 'block', marginBottom: 6, color: '#8fb4d6' }}>[S1] Field notes (fictional)</strong>
          “Switching between three tabs made verifying one claim feel slow.”
        </div>
        <div className="fa-excerpt">
          <strong style={{ display: 'block', marginBottom: 6, color: '#8fb4d6' }}>[S2] Reading diary (fictional)</strong>
          “Seeing the exact sentence beside the answer prevented guesswork.”
        </div>
      </div>
      <span style={{ fontSize: 13, color: '#a6a6aa' }}>
        Evidence-search mode returns direct passages with zero fabricated confidence scores.
      </span>
    </div>
  );
}

/* ── MUSE: Three crisp scenes ── */
const MUSE_ITEMS = [
  { src: '/editorial/street-1.jpg', title: 'Afternoon light' },
  { src: '/demo-media/poster-02.jpg', title: 'After light' },
  { src: '/demo-media/poster-04.jpg', title: 'Imperfect systems' },
  { src: '/demo-media/photo-coffee.jpg', title: 'The morning ritual' },
];

export function MuseScenes({ index }: { index: SceneId }) {
  const [selected, setSelected] = useState(2);
  const [saved, setSaved] = useState(false);

  if (index === 0) {
    return (
      <div className="fa-gallery-4">
        {MUSE_ITEMS.map((item, i) => (
          <button
            key={item.src}
            type="button"
            className={`fa-gallery-tile is-contain ${selected === i ? 'is-picked' : ''}`}
            onClick={() => setSelected(i)}
            aria-pressed={selected === i}
          >
            <img src={item.src} alt={item.title} />
            <span className="fa-gallery-label">{item.title}</span>
          </button>
        ))}
      </div>
    );
  }

  if (index === 1) {
    const item = MUSE_ITEMS[selected];
    return (
      <div className="fa-ui-panel">
        <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 20, alignItems: 'center' }}>
          <img src={item.src} alt={item.title} style={{ width: '100%', borderRadius: 12, display: 'block' }} />
          <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
            <strong style={{ fontSize: 22 }}>{item.title}</strong>
            <span style={{ color: '#b4b4b8', fontSize: 14 }}>Destination board: Quiet structures</span>
            <button
              type="button"
              className={`fa-toggle-btn ${saved ? 'is-on' : ''}`}
              aria-pressed={saved}
              onClick={() => setSaved((s) => !s)}
            >
              {saved ? '✓ Saved to Quiet structures' : '+ Save to board'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fa-large-img-wrap">
      <img
        src="/product-previews/muse-desktop.webp"
        width={1414}
        height={1058}
        alt="Muse Studio canvas arranging images and a warm note on a dotted board."
      />
    </div>
  );
}

/* ── EXPOSURE: Three crisp scenes ── */
export function ExposureScenes({ index }: { index: SceneId }) {
  const [rating, setRating] = useState(4);
  const [picked, setPicked] = useState(true);

  if (index === 0) {
    return (
      <div className="fa-large-img-wrap">
        <img
          src="/product-previews/exposure-desktop.webp"
          width={2880}
          height={2032}
          alt="Exposure dark contact sheet with six full-frame street photographs."
        />
      </div>
    );
  }

  if (index === 1) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="fa-large-img-wrap" style={{ background: '#090a0b' }}>
          <img src="/editorial/street-2.jpg" alt="Asakusa at dusk full-frame photograph" />
        </div>
        <div className="fa-summary-strip">
          <div role="group" aria-label="Rate photograph" style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                className="fa-toggle-btn"
                style={{ minWidth: 40, padding: '4px 10px', color: s <= rating ? '#e0c18d' : '#777' }}
                aria-label={`Rate ${s} stars`}
                aria-pressed={s === rating}
                onClick={() => setRating(s)}
              >
                {s <= rating ? '★' : '☆'}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`fa-toggle-btn ${picked ? 'is-on' : ''}`}
            aria-pressed={picked}
            onClick={() => setPicked((p) => !p)}
          >
            {picked ? '♥ Picked · 1 select' : '♡ Pick frame · 0 selects'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fa-ui-panel" style={{ maxWidth: 860 }}>
      <div className="fa-compare-grid">
        <div className="fa-leg-card" style={{ borderLeftColor: '#e0c18d' }}>
          <strong>Photographer selection</strong>
          <span>Ratings (1–5) and Pick/Reject decisions remain internal during culling.</span>
        </div>
        <div className="fa-leg-card" style={{ borderLeftColor: '#9fd3c7' }}>
          <strong>Client proofing (local simulation)</strong>
          <span>Approve or request revisions separately without overwriting original ratings.</span>
        </div>
      </div>
      <span style={{ fontSize: 13, color: '#a6a6aa' }}>
        Original uploaded bytes export untouched via browser-side ZIP with CSV manifest.
      </span>
    </div>
  );
}

/* ── ROLL: Three crisp scenes ── */
const ROLL_FRAMES = [
  { src: '/editorial/street-5.jpg', by: 'Daven' },
  { src: '/editorial/street-2.jpg', by: 'Maya' },
  { src: '/editorial/street-1.jpg', by: 'Jordan' },
  { src: '/editorial/street-6.jpg', by: 'Sam' },
];

export function RollScenes({ index }: { index: SceneId }) {
  const [friend, setFriend] = useState<'All' | 'Daven' | 'Maya' | 'Jordan' | 'Sam'>('All');
  const [revealed, setRevealed] = useState(false);

  if (index === 0) {
    return (
      <div className="fa-large-img-wrap">
        <img
          src="/editorial/street-5.jpg"
          alt="Blacksburg Autumn shared weekend album cover."
          style={{ aspectRatio: '16 / 9', maxHeight: 540, objectFit: 'cover', objectPosition: '50% 72%' }}
        />
      </div>
    );
  }

  if (index === 1) {
    const visible = friend === 'All' ? ROLL_FRAMES : ROLL_FRAMES.filter((f) => f.by === friend);
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="fa-img-toolbar" style={{ marginBottom: 0 }}>
          <span className="fa-badge"><i aria-hidden="true" />Demo Friends contributor filter</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(['All', 'Daven', 'Maya', 'Jordan', 'Sam'] as const).map((name) => (
              <button
                key={name}
                type="button"
                className={`fa-toggle-btn ${friend === name ? 'is-on' : ''}`}
                aria-pressed={friend === name}
                onClick={() => setFriend(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="fa-gallery-4">
          {visible.map((f) => (
            <div key={f.src} className="fa-gallery-tile" style={{ cursor: 'default' }}>
              <img src={f.src} alt={`${f.by} sample frame`} />
              <span className="fa-gallery-label">{f.by}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="fa-img-toolbar" style={{ marginBottom: 0 }}>
        <span className="fa-badge">
          <i aria-hidden="true" />
          {revealed ? 'Unlocked locally — all 4 sample frames revealed' : 'Hidden until Reveal is triggered'}
        </span>
        <button
          type="button"
          className={`fa-toggle-btn ${revealed ? '' : 'is-on'}`}
          onClick={() => setRevealed((r) => !r)}
        >
          {revealed ? 'Replay Reveal' : 'Trigger Reveal'}
        </button>
      </div>
      <div className="fa-gallery-4">
        {ROLL_FRAMES.map((f) => (
          <div key={f.src} className={`fa-gallery-tile ${revealed ? '' : 'is-locked'}`} style={{ cursor: 'default' }}>
            <img src={f.src} alt={revealed ? `${f.by} revealed frame` : 'Hidden until Reveal'} />
            <span className="fa-gallery-label">{revealed ? f.by : 'Hidden'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function renderFiveActScene(slug: DemoSlug, index: SceneId) {
  switch (slug) {
    case 'transitflow':
      return <TransitFlowScenes index={index} />;
    case 'clarity-ai':
      return <ClarityScenes index={index} />;
    case 'muse':
      return <MuseScenes index={index} />;
    case 'exposure':
      return <ExposureScenes index={index} />;
    case 'roll':
      return <RollScenes index={index} />;
  }
}
