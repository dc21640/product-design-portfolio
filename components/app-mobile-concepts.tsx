'use client';

import type { ConceptScreenDef } from '@/components/mobile-frame';

export const clarityMobileScreens: ConceptScreenDef[] = [
  {
    id: 'home',
    label: 'Home',
    title: 'Research home',
    description: 'Clean single-column question composer with source-scope indicator and honest Evidence Search mode notice.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 14 }}>✳ Clarity</strong>
          <span className="ms-pill">Sources (3)</span>
        </div>
        <div style={{ fontSize: 19, fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 6 }}>
          Find the passage behind the answer.
        </div>
        <div className="ms-card" style={{ borderLeft: '2px solid #b5cabc', display: 'grid', gap: 6 }}>
          <span className="ms-muted">Evidence search only · No AI model</span>
          <div style={{ fontSize: 11 }}>What made verification difficult?</div>
          <div className="ms-btn-full ms-pill-clarity" style={{ marginTop: 4 }}>Search sources ↗</div>
        </div>
        <div className="ms-muted" style={{ marginTop: 2 }}>TRY A SAMPLE QUESTION</div>
        {['How should uncertain claims be labeled?', 'What should source previews preserve?'].map((q) => (
          <div key={q} className="ms-card" style={{ fontSize: 10 }}>{q}</div>
        ))}
        <div className="ms-tabbar">
          <span className="is-on">Research</span>
          <span>Sources</span>
          <span>Saved</span>
        </div>
      </div>
    ),
  },
  {
    id: 'sources',
    label: 'Sources',
    title: 'Source library',
    description: 'Mobile document cards with clear include/exclude scope toggles, word counts, and quick paste/import.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 15 }}>Sources (2/3)</strong>
          <span className="ms-pill ms-pill-clarity">+ Add</span>
        </div>
        {[
          { t: 'Field notes · sample', m: '62 words · Included', on: true },
          { t: 'Research principles', m: '41 words · Included', on: true },
          { t: 'IA draft notes', m: '36 words · Excluded', on: false },
        ].map((s) => (
          <div
            key={s.t}
            className="ms-card ms-row"
            style={
              s.on
                ? undefined
                : { background: 'rgba(255,255,255,0.025)', borderColor: 'rgba(255,255,255,0.06)' }
            }
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>{s.t}</div>
              <div className="ms-muted" style={{ fontSize: 9 }}>{s.m}</div>
            </div>
            <span className="ms-pill" style={{ background: s.on ? 'rgba(181,202,188,0.2)' : undefined }}>
              {s.on ? '✓' : '○'}
            </span>
          </div>
        ))}
        <div className="ms-muted" style={{ marginTop: 'auto', fontSize: 9 }}>
          Local browser storage · TXT, MD, CSV, JSON
        </div>
        <div className="ms-tabbar">
          <span>Research</span>
          <span className="is-on">Sources</span>
          <span>Saved</span>
        </div>
      </div>
    ),
  },
  {
    id: 'results',
    label: 'Results',
    title: 'Evidence results',
    description: 'Verifiable coverage counts replace fake confidence scores, with quoted passages separated cleanly from synthesis.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">‹ Ask</span>
          <span className="ms-pill">Evidence</span>
        </div>
        <div style={{ fontSize: 13, fontWeight: 650 }}>What made verification difficult?</div>
        <div className="ms-card" style={{ fontSize: 9 }}>
          <strong>2 passages</strong> · 2 distinct sources · 0 unmatched
        </div>
        <div className="ms-card" style={{ borderLeft: '2px solid #b5cabc', display: 'grid', gap: 6 }}>
          <strong style={{ fontSize: 10 }}>Field notes · sample</strong>
          <p style={{ margin: 0, fontSize: 10, lineHeight: 1.45, color: '#d5d5d8' }}>
            “A student described switching between three tabs while verifying information for an assignment.”
          </p>
          <span className="ms-pill ms-pill-clarity">[S1] Inspect passage ↗</span>
        </div>
        <div className="ms-row" style={{ marginTop: 'auto' }}>
          <span className="ms-pill" style={{ flex: 1 }}>Save</span>
          <span className="ms-pill" style={{ flex: 1 }}>Export MD</span>
        </div>
      </div>
    ),
  },
  {
    id: 'citation',
    label: 'Citation',
    title: 'Citation inspector',
    description: 'Full-screen mobile sheet keeps the exact supporting sentence highlighted inside its original document context.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">↩ Return</span>
          <span className="ms-muted">1 of 2</span>
        </div>
        <div style={{ fontSize: 14, fontWeight: 650 }}>Field notes · sample</div>
        <span className="ms-muted">Source [S1] · Fictional sample</span>
        <div className="ms-card" style={{ borderLeft: '2px solid #b5cabc' }}>
          <div style={{ fontSize: 9, fontWeight: 600, marginBottom: 4 }}>Matched excerpt</div>
          <p style={{ margin: 0, fontSize: 10.5, lineHeight: 1.55 }}>
            <mark style={{ background: '#3e351f', color: '#f8f0d8', padding: '1px 2px', borderRadius: 2 }}>
              Verification was difficult: a student described switching between three tabs while verifying information.
            </mark>
          </p>
        </div>
        <div className="ms-card" style={{ fontSize: 9.5, opacity: 0.78 }}>
          Full document context available below without losing your question.
        </div>
        <div className="ms-row" style={{ marginTop: 'auto' }}>
          <span className="ms-pill" style={{ flex: 1 }}>← Prev</span>
          <span className="ms-pill" style={{ flex: 1 }}>Next →</span>
        </div>
      </div>
    ),
  },
  {
    id: 'compare',
    label: 'Compare',
    title: 'Source comparison',
    description: 'Stacked comparison cards on narrow screens show matching excerpts side-by-side without squeezing columns.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 13 }}>Compare sources</strong>
          <span className="ms-muted">2 matched</span>
        </div>
        <div className="ms-card" style={{ fontSize: 9 }}>
          <strong style={{ color: '#b5cabc' }}>Shared terms:</strong> microgrids, outage, clinic, storms
        </div>
        <div className="ms-card" style={{ borderTop: '2px solid #b5cabc', display: 'grid', gap: 4 }}>
          <strong style={{ fontSize: 10 }}>[S1] Microgrid Report</strong>
          <span style={{ fontSize: 10, color: '#d5d5d8' }}>“Reduced outage recovery time by 42 percent…”</span>
        </div>
        <div className="ms-card" style={{ borderTop: '2px solid #e9a16b', display: 'grid', gap: 4 }}>
          <strong style={{ fontSize: 10 }}>[S2] Grid Storage Memo</strong>
          <span style={{ fontSize: 10, color: '#d5d5d8' }}>“Reported outage recovery under 42 minutes…”</span>
        </div>
      </div>
    ),
  },
  {
    id: 'saved',
    label: 'Saved',
    title: 'Saved findings',
    description: 'Searchable archive preserving citations, stale-source flags when documents change, and Markdown export.',
    theme: 'dark',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <strong style={{ fontSize: 15 }}>Saved research</strong>
        <div className="ms-card" style={{ padding: '7px 10px', opacity: 0.7 }}>Search saved findings…</div>
        <div className="ms-card" style={{ display: 'grid', gap: 5 }}>
          <span className="ms-muted" style={{ color: '#b5cabc' }}>Evidence search · 2 citations</span>
          <strong style={{ fontSize: 11 }}>Coastal microgrid resilience</strong>
          <div className="ms-row">
            <span className="ms-pill">Open</span>
            <span className="ms-pill">Export MD</span>
          </div>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 4 }}>
          <span className="ms-pill" style={{ background: '#2b2416', color: '#f8f0d8', width: 'fit-content' }}>
            Source edited
          </span>
          <strong style={{ fontSize: 11 }}>Verification hurdles</strong>
        </div>
        <div className="ms-tabbar">
          <span>Research</span>
          <span>Sources</span>
          <span className="is-on">Saved</span>
        </div>
      </div>
    ),
  },
];

export const transitMobileScreens: ConceptScreenDef[] = [
  {
    id: 'map',
    label: 'Map',
    title: 'Map-first home',
    description: 'Dark-mode Blacksburg map with crisp route lines, bottom sheet prompt, and honest scheduled-only notice.',
    theme: 'transit',
    render: () => (
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', background: '#171b22' }}>
        <svg viewBox="0 0 260 320" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
          <rect width="260" height="320" fill="#181c24" />
          <path d="M0 90 L260 120 M60 0 L95 320 M180 0 L150 320 M0 210 L260 180" stroke="#262c38" strokeWidth="2" />
          <path d="M40 240 Q110 150 130 95 T210 60" stroke="#226699" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M220 220 Q150 165 130 95 T75 40" stroke="#b04400" strokeWidth="4.5" fill="none" strokeLinecap="round" opacity="0.85" />
          <circle cx="130" cy="95" r="7" fill="#f2c14e" stroke="#111316" strokeWidth="2" />
          <circle cx="80" cy="195" r="5" fill="#52c4a0" stroke="#fff" strokeWidth="1.5" />
        </svg>
        <div className="ms-pad" style={{ position: 'relative' }}>
          <span className="ms-pill" style={{ background: 'rgba(17,19,22,0.86)' }}>Scheduled only · Blacksburg</span>
        </div>
        <div
          style={{
            position: 'relative',
            marginTop: 'auto',
            padding: 14,
            background: '#191b20',
            borderRadius: '18px 18px 0 0',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            display: 'grid',
            gap: 8,
          }}
        >
          <div style={{ width: 32, height: 3, borderRadius: 9, background: 'rgba(255,255,255,0.2)', margin: '0 auto' }} />
          <strong style={{ fontSize: 15 }}>Where are you heading?</strong>
          <div className="ms-card" style={{ opacity: 0.72 }}>Search starting stop…</div>
          <div className="ms-card" style={{ opacity: 0.72 }}>Search destination stop…</div>
        </div>
      </div>
    ),
  },
  {
    id: 'stops',
    label: 'From / To',
    title: 'From / To picker',
    description: 'Accessible stop search with Stop ID disambiguation, quick swap, and optional Leave after / Arrive by toggle.',
    theme: 'transit',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <strong style={{ fontSize: 15 }}>Plan a trip</strong>
        <div className="ms-card" style={{ borderColor: '#52c4a0' }}>
          <div className="ms-muted" style={{ fontSize: 9 }}>FROM</div>
          <strong style={{ fontSize: 11 }}>Sample origin · ID A</strong>
        </div>
        <div className="ms-card">
          <div className="ms-muted" style={{ fontSize: 9 }}>TO</div>
          <strong style={{ fontSize: 11 }}>Sample north stop · ID D</strong>
        </div>
        <div className="ms-row">
          <span className="ms-pill ms-pill-transit" style={{ flex: 1 }}>Leave after</span>
          <span className="ms-pill" style={{ flex: 1 }}>Arrive by</span>
        </div>
        <div className="ms-card ms-row" style={{ fontSize: 10 }}>
          <span>Nov 12, 2026</span>
          <strong>08:55 ET</strong>
        </div>
        <div className="ms-btn-full ms-pill-transit" style={{ marginTop: 'auto' }}>Find scheduled trips</div>
      </div>
    ),
  },
  {
    id: 'results',
    label: 'Results',
    title: 'Journey results',
    description: 'Color-coded route badges, departure/arrival hierarchy, transfer wait durations, and concept example labeling.',
    theme: 'transit',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 13 }}>2 scheduled options</strong>
          <span className="ms-muted">Earliest</span>
        </div>
        <div className="ms-card" style={{ borderColor: '#52c4a0', background: 'rgba(82,196,160,0.12)', display: 'grid', gap: 6 }}>
          <div className="ms-row">
            <div style={{ display: 'flex', gap: 4 }}>
              <span className="ms-pill" style={{ background: '#226699', color: '#fff' }}>HWA</span>
              <span className="ms-muted">→</span>
              <span className="ms-pill" style={{ background: '#b04400', color: '#fff' }}>HWB</span>
            </div>
            <span style={{ fontSize: 9, color: '#52c4a0', fontWeight: 600 }}>Fastest</span>
          </div>
          <div style={{ fontSize: 18, fontWeight: 650 }}>09:00 → 09:42</div>
          <span className="ms-muted">42 min · 1 transfer (7m wait) · concept</span>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 5 }}>
          <span className="ms-pill" style={{ background: '#226699', color: '#fff', width: 'fit-content' }}>HWA</span>
          <div style={{ fontSize: 16, fontWeight: 650 }}>10:00 → 10:25</div>
          <span className="ms-muted">25 min · Direct · sample timetable</span>
        </div>
      </div>
    ),
  },
  {
    id: 'route',
    label: 'Route Map',
    title: 'Selected route map',
    description: 'Highlights only the active clipped legs with distinct emerald origin, amber transfer, and coral destination markers.',
    theme: 'transit',
    render: () => (
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', background: '#171b22' }}>
        <svg viewBox="0 0 260 320" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
          <rect width="260" height="320" fill="#181c24" />
          <path d="M0 100 L260 100 M0 200 L260 200 M130 0 L130 320" stroke="#242934" strokeWidth="1.5" />
          <line x1="130" y1="220" x2="130" y2="128" stroke="#226699" strokeWidth="7" strokeLinecap="round" />
          <line x1="130" y1="128" x2="130" y2="54" stroke="#b04400" strokeWidth="7" strokeLinecap="round" />
          <circle cx="130" cy="220" r="8" fill="#2ea085" stroke="#fff" strokeWidth="2.5" />
          <circle cx="130" cy="128" r="9" fill="#f2c14e" stroke="#111316" strokeWidth="2.5" />
          <circle cx="130" cy="54" r="8" fill="#d96b62" stroke="#fff" strokeWidth="2.5" />
        </svg>
        <div
          style={{
            position: 'relative',
            marginTop: 'auto',
            padding: 14,
            background: '#191b20',
            borderRadius: '18px 18px 0 0',
            display: 'grid',
            gap: 6,
          }}
        >
          <strong style={{ fontSize: 13 }}>09:00 → 09:42 · 42 min</strong>
          <span className="ms-muted">Transfer at Sample campus stop (7 min wait)</span>
          <div className="ms-row" style={{ marginTop: 4 }}>
            <span className="ms-pill" style={{ flex: 1 }}>Save trip</span>
            <span className="ms-pill" style={{ flex: 1 }}>Copy link</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'transfer',
    label: 'Transfer',
    title: 'Transfer breakdown',
    description: 'Clear step-by-step vertical timeline separating legs, intermediate stops, and same-stop waiting time.',
    theme: 'transit',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <strong style={{ fontSize: 14 }}>Journey details</strong>
        <div className="ms-card" style={{ borderLeft: '3px solid #226699', display: 'grid', gap: 4 }}>
          <strong style={{ fontSize: 11 }}>HWA · Campus connector</strong>
          <span className="ms-muted">Board 09:00 · Sample origin</span>
          <span className="ms-muted">1 stop · Sample midpoint 09:20</span>
          <span className="ms-muted">Alight 09:25 · Sample campus</span>
        </div>
        <div className="ms-card" style={{ background: '#2b2416', borderColor: 'rgba(242,193,78,0.4)', fontSize: 10 }}>
          Transfer at same stop · <strong>7 min wait</strong>
        </div>
        <div className="ms-card" style={{ borderLeft: '3px solid #b04400', display: 'grid', gap: 4 }}>
          <strong style={{ fontSize: 11 }}>HWB · North connector</strong>
          <span className="ms-muted">Board 09:32 · Sample campus</span>
          <span className="ms-muted">Arrive 09:42 · Sample north</span>
        </div>
      </div>
    ),
  },
  {
    id: 'saved',
    label: 'Saved',
    title: 'Saved trips',
    description: 'Local saved journeys with one-tap revalidation against published feed dates.',
    theme: 'transit',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <strong style={{ fontSize: 15 }}>Saved trips</strong>
        <div className="ms-card" style={{ display: 'grid', gap: 5 }}>
          <strong style={{ fontSize: 11 }}>Sample origin → North stop</strong>
          <span className="ms-muted">Nov 12 · Leave after 08:55 ET</span>
          <div className="ms-row">
            <span className="ms-pill ms-pill-transit" style={{ flex: 1 }}>Re-check</span>
            <span className="ms-pill" style={{ flex: 1 }}>Delete</span>
          </div>
        </div>
        <div className="ms-muted" style={{ marginTop: 'auto', fontSize: 9 }}>
          Stored locally · Sample timetable concept
        </div>
      </div>
    ),
  },
];

export const museMobileScreens: ConceptScreenDef[] = [
  {
    id: 'discover',
    label: 'Discover',
    title: 'Discover gallery',
    description: 'Warm paper photography grid with clean category chips and subtle Save+ actions.',
    theme: 'warm',
    render: () => (
      <>
        <div className="ms-pad" style={{ display: 'grid', gap: 8, overflow: 'hidden' }}>
          <div className="ms-row">
            <strong style={{ fontSize: 16 }}>muse.</strong>
            <span className="ms-pill ms-pill-muse">+ Upload</span>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <span className="ms-pill ms-pill-muse">All</span>
            <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29' }}>Photo</span>
            <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29' }}>Type</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div style={{ height: 154, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/editorial/opt/street-1.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <div style={{ height: 154, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/demo-media/poster-02.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <div style={{ height: 150, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/demo-media/poster-04.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <div style={{ height: 150, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/demo-media/photo-coffee.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
        <div className="ms-tabbar ms-tabbar-warm">
          <span className="is-on">Discover</span>
          <span>Boards</span>
          <span>Studio</span>
        </div>
      </>
    ),
  },
  {
    id: 'detail',
    label: 'Detail',
    title: 'Image detail',
    description: 'Large calm preview with tags, attribution credit, and prominent Save to board button.',
    theme: 'warm',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <span className="ms-muted">‹ Discover</span>
        <div style={{ height: 196, borderRadius: 12, overflow: 'hidden' }}>
          <img src="/editorial/opt/street-1.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
        </div>
        <strong style={{ fontSize: 15 }}>Afternoon light</strong>
        <span className="ms-muted">Photography · warm, street, shadows</span>
        <div className="ms-btn-full ms-pill-muse" style={{ marginTop: 'auto' }}>Save to board +</div>
      </div>
    ),
  },
  {
    id: 'save',
    label: 'Save',
    title: 'Save to board',
    description: 'Bottom-sheet picker letting users choose an existing board or spin up a new one cleanly.',
    theme: 'warm',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 8, flex: 1, justifyContent: 'end' }}>
        <div className="ms-card-warm" style={{ display: 'grid', gap: 8, boxShadow: '0 -8px 28px rgba(0,0,0,0.08)' }}>
          <strong style={{ fontSize: 13 }}>Save to a board</strong>
          <div className="ms-row" style={{ padding: '6px 0', borderBottom: '1px solid #eee3d5' }}>
            <span style={{ fontSize: 11 }}>Quiet structures</span>
            <span className="ms-pill ms-pill-muse">Save</span>
          </div>
          <div className="ms-row" style={{ padding: '6px 0' }}>
            <span style={{ fontSize: 11 }}>Textures &amp; print</span>
            <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29' }}>Save</span>
          </div>
          <div className="ms-btn-full" style={{ border: '1px solid #c9b9a6', fontSize: 10 }}>
            + Create a new board
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'boards',
    label: 'Boards',
    title: 'Board library',
    description: 'Tactile thumbnail stacks with item counts and quick Open/Create actions.',
    theme: 'warm',
    render: () => (
      <>
        <div className="ms-pad" style={{ display: 'grid', gap: 9 }}>
          <div className="ms-row">
            <strong style={{ fontSize: 16 }}>Boards</strong>
            <span className="ms-pill ms-pill-muse">+ New</span>
          </div>
          <div className="ms-card-warm" style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, height: 84, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/demo-media/photo-brick.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
              <img src="/demo-media/poster-04.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <strong style={{ fontSize: 12 }}>Quiet structures</strong>
            <span className="ms-muted">4 images · 1 note</span>
          </div>
          <div className="ms-card-warm" style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, height: 74, borderRadius: 8, overflow: 'hidden' }}>
              <img src="/demo-media/photo-grass.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
              <img src="/demo-media/poster-02.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <strong style={{ fontSize: 12 }}>Field textures</strong>
            <span className="ms-muted">3 images · 0 notes</span>
          </div>
        </div>
        <div className="ms-tabbar ms-tabbar-warm">
          <span>Discover</span>
          <span className="is-on">Boards</span>
          <span>Studio</span>
        </div>
      </>
    ),
  },
  {
    id: 'studio',
    label: 'Studio',
    title: 'Touch Studio',
    description: 'Focused mobile canvas with subtle dot grid, corner resize handles, and contextual bottom toolbar.',
    theme: 'warm',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 8, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 12 }}>Quiet structures</strong>
          <span className="ms-pill ms-pill-muse">Export</span>
        </div>
        <div
          style={{
            position: 'relative',
            flex: 1,
            borderRadius: 12,
            background: '#f2ece2',
            border: '1px solid #dfd3c3',
            padding: 10,
          }}
        >
          <div
            style={{
              width: 100,
              height: 102,
              borderRadius: 6,
              overflow: 'hidden',
              border: '2px solid #8f5c3c',
              boxShadow: '0 8px 18px rgba(0,0,0,0.12)',
            }}
          >
            <img src="/demo-media/poster-04.jpg" alt="" className="ms-img" loading="lazy" decoding="async" />
          </div>
          <div
            style={{
              position: 'absolute',
              right: 10,
              bottom: 12,
              width: 116,
              padding: 8,
              borderRadius: 6,
              background: '#f6ecc4',
              fontSize: 9,
              lineHeight: 1.4,
              color: '#3a3019',
              boxShadow: '0 6px 14px rgba(0,0,0,0.1)',
            }}
          >
            Warm daylight + strong geometric shadow.
          </div>
        </div>
        <div className="ms-row" style={{ gap: 4 }}>
          <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29', flex: 1 }}>Note</span>
          <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29', flex: 1 }}>Resize</span>
          <span className="ms-pill" style={{ background: '#eee3d5', color: '#352f29', flex: 1 }}>Undo</span>
        </div>
      </div>
    ),
  },
  {
    id: 'export',
    label: 'Export',
    title: 'Export sheet',
    description: 'Simple two-option sheet offering crisp PNG output or editable JSON board backup.',
    theme: 'warm',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1, justifyContent: 'end' }}>
        <div className="ms-card-warm" style={{ display: 'grid', gap: 10 }}>
          <strong style={{ fontSize: 14 }}>Export board</strong>
          <div className="ms-btn-full ms-pill-muse">Export image (PNG)</div>
          <div className="ms-btn-full" style={{ border: '1px solid #c9b9a6', fontSize: 10 }}>
            Export editable data (JSON)
          </div>
          <span className="ms-muted" style={{ fontSize: 9 }}>
            Saved locally inside this browser. No cloud upload.
          </span>
        </div>
      </div>
    ),
  },
];

export const exposureMobileScreens: ConceptScreenDef[] = [
  {
    id: 'library',
    label: 'Library',
    title: 'Photo library',
    description: 'Minimal near-black contact sheet with favorites filter and direct Import CTA.',
    theme: 'exposure',
    render: () => (
      <>
        <div className="ms-pad" style={{ display: 'grid', gap: 8, overflow: 'hidden' }}>
          <div className="ms-row">
            <strong style={{ fontSize: 14 }}>exposure.</strong>
            <span className="ms-pill ms-pill-exposure">Import</span>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <span className="ms-pill ms-pill-exposure">All (6)</span>
            <span className="ms-pill">Favorites</span>
            <span className="ms-pill">Approved</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            {[
              '/editorial/opt/street-1.webp',
              '/editorial/opt/street-2.webp',
              '/editorial/opt/street-3.webp',
              '/editorial/opt/street-4.webp',
              '/editorial/opt/street-5.webp',
              '/editorial/opt/street-6.webp',
            ].map((src, i) => (
              <div key={src} style={{ position: 'relative', height: 96, borderRadius: 6, overflow: 'hidden' }}>
                <img src={src} alt="" className="ms-img" loading="lazy" decoding="async" />
                <span style={{ position: 'absolute', bottom: 4, right: 5, fontSize: 10, color: i < 2 ? '#e8c594' : '#fff' }}>
                  {i < 2 ? '♥' : '♡'}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="ms-tabbar">
          <span className="is-on">Library</span>
          <span>Proofing</span>
          <span>Delivery</span>
        </div>
      </>
    ),
  },
  {
    id: 'review',
    label: 'Review',
    title: 'Full-screen reviewer',
    description: 'Edge-to-edge darkroom viewer keeping the frame uncropped with swipe culling controls.',
    theme: 'exposure',
    render: () => (
      <div className="ms-pad" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, background: '#090a0b' }}>
        <div className="ms-row">
          <span className="ms-muted">‹ Library</span>
          <span className="ms-muted">2 / 6</span>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
          <img src="/editorial/opt/street-2.webp" alt="" style={{ width: '100%', height: 'auto', borderRadius: 4 }} />
        </div>
        <div style={{ textAlign: 'center', fontSize: 13, letterSpacing: 4, color: '#e8c594' }}>★★★★☆</div>
        <div className="ms-row">
          <span className="ms-pill ms-pill-exposure" style={{ flex: 1 }}>♥ Picked</span>
          <span className="ms-pill" style={{ flex: 1 }}>× Reject</span>
        </div>
      </div>
    ),
  },
  {
    id: 'compare',
    label: 'Compare',
    title: 'Side-by-side compare',
    description: 'Vertical stacked mobile comparison so photographers pick the strongest frame without squinting.',
    theme: 'exposure',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 8, flex: 1 }}>
        <div className="ms-row">
          <strong style={{ fontSize: 12 }}>Compare frames</strong>
          <span className="ms-muted">Done</span>
        </div>
        <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '2px solid #e8c594', position: 'relative' }}>
          <img src="/editorial/opt/street-1.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
          <span className="ms-pill ms-pill-exposure" style={{ position: 'absolute', bottom: 6, right: 6 }}>
            Keep A
          </span>
        </div>
        <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.16)', position: 'relative' }}>
          <img src="/editorial/opt/street-3.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
          <span className="ms-pill" style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.65)' }}>
            Keep B
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 'proofing',
    label: 'Proofing',
    title: 'Client proofing preview',
    description: 'Clearly labeled browser-local simulation separating client approval decisions from photographer ratings.',
    theme: 'exposure',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 8, flex: 1 }}>
        <span className="ms-pill" style={{ width: 'fit-content', background: '#2b2416', color: '#f8f0d8' }}>
          Client preview · Local only
        </span>
        <div style={{ height: 185, borderRadius: 8, overflow: 'hidden' }}>
          <img src="/editorial/opt/street-5.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
        </div>
        <strong style={{ fontSize: 12 }}>street_005.jpg</strong>
        <div className="ms-row">
          <span className="ms-pill ms-pill-exposure" style={{ flex: 1 }}>Approve</span>
          <span className="ms-pill" style={{ flex: 1 }}>Request edit</span>
        </div>
        <div className="ms-card" style={{ fontSize: 9.5, opacity: 0.72 }}>Optional note: warm the shadows slightly.</div>
      </div>
    ),
  },
  {
    id: 'summary',
    label: 'Summary',
    title: 'Selection summary',
    description: 'Clear status breakdown separating photographer picks, client approvals, and pending items.',
    theme: 'exposure',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <strong style={{ fontSize: 15 }}>Delivery ready</strong>
        {[
          { k: 'Photographer picks', v: '4 frames' },
          { k: 'Client approved', v: '3 frames' },
          { k: 'Revisions requested', v: '1 frame' },
        ].map((row) => (
          <div key={row.k} className="ms-card ms-row">
            <span style={{ fontSize: 11 }}>{row.k}</span>
            <strong style={{ fontSize: 11, color: '#e8c594' }}>{row.v}</strong>
          </div>
        ))}
        <div className="ms-btn-full ms-pill-exposure" style={{ marginTop: 'auto' }}>Proceed to Export</div>
      </div>
    ),
  },
  {
    id: 'export',
    label: 'Export',
    title: 'Export originals',
    description: 'Honest byte-preserving ZIP and CSV manifest export with zero fake server delivery claims.',
    theme: 'exposure',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1, justifyContent: 'center' }}>
        <div className="ms-card" style={{ display: 'grid', gap: 8, textAlign: 'center', padding: 16 }}>
          <strong style={{ fontSize: 15 }}>3 original files</strong>
          <span className="ms-muted">Selected &amp; non-rejected · exact bytes</span>
          <div className="ms-btn-full ms-pill-exposure">Download ZIP originals</div>
          <div className="ms-btn-full" style={{ border: '1px solid rgba(255,255,255,0.2)', fontSize: 10 }}>
            Download CSV manifest
          </div>
        </div>
        <span className="ms-muted" style={{ textAlign: 'center', fontSize: 9 }}>
          Generated locally · no cloud delivery or email sent
        </span>
      </div>
    ),
  },
];
