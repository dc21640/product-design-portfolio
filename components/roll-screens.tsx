'use client';

import type { ConceptScreenDef } from '@/components/mobile-frame';

const AVATARS = [
  { init: 'M', bg: '#f2c14e' },
  { init: 'D', bg: '#e9a16b' },
  { init: 'J', bg: '#9fd3c7' },
  { init: 'S', bg: '#d9a5b3' },
];

function AvatarStack({ count = 4 }: { count?: number }) {
  return (
    <span className="ms-avatar-stack" aria-hidden="true">
      {AVATARS.slice(0, count).map((a) => (
        <span key={a.init} style={{ background: a.bg }}>
          {a.init}
        </span>
      ))}
    </span>
  );
}

function RollTabs({ active }: { active: 'albums' | 'reveal' | 'profile' }) {
  return (
    <div className="ms-tabbar">
      <span className={active === 'albums' ? 'is-on' : ''}>Albums</span>
      <span className={active === 'reveal' ? 'is-on' : ''}>Reveal</span>
      <span className={active === 'profile' ? 'is-on' : ''}>You</span>
    </div>
  );
}

export const rollScreens: ConceptScreenDef[] = [
  {
    id: 'welcome',
    label: 'Welcome',
    title: '01 · Welcome',
    description: 'An intimate, photo-first opening with a restrained wordmark, clear purpose statement, and a direct Create Album action.',
    theme: 'roll',
    render: () => (
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <img
          src="/editorial/opt/street-2.webp"
          alt=""
          className="ms-img" loading="lazy" decoding="async"
          style={{ position: 'absolute', inset: 0, filter: 'brightness(0.68)' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, #121110 10%, rgba(18,17,16,0.35) 55%, rgba(18,17,16,0.5) 100%)',
          }}
        />
        <div style={{ position: 'relative', padding: '16px 18px', marginTop: 'auto', display: 'grid', gap: 12 }}>
          <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#e9a16b' }}>
            Private Group Albums
          </div>
          <div style={{ fontSize: 42, fontWeight: 700, letterSpacing: '-0.06em', lineHeight: 0.92 }}>ROLL.</div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45, color: '#efe6d8' }}>
            Every perspective. One shared memory. Collect every friend’s roll from the night in one quiet place.
          </p>
          <div className="ms-btn-full ms-pill-roll">Create Album</div>
          <div style={{ textAlign: 'center', fontSize: 10, opacity: 0.72 }}>Join with an invite link</div>
        </div>
      </div>
    ),
  },
  {
    id: 'home',
    label: 'Home',
    title: '02 · Home',
    description: 'Featured weekend trip dominates the viewport, paired with recent shared rolls, contributor stacks, and quiet bottom navigation.',
    theme: 'roll',
    render: () => (
      <>
        <div className="ms-pad" style={{ display: 'grid', gap: 10, overflow: 'hidden' }}>
          <div className="ms-row">
            <strong style={{ fontSize: 18, letterSpacing: '-0.04em' }}>ROLL.</strong>
            <span className="ms-pill ms-pill-roll">+ New</span>
          </div>
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', height: 196 }}>
            <img src="/editorial/opt/street-5.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to top, rgba(18,17,16,0.94) 0%, rgba(18,17,16,0.68) 44%, transparent 74%)',
              }}
            />
            <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}>
              <div style={{ fontSize: 9, color: '#e9a16b', marginBottom: 2 }}>ACTIVE · 42 PHOTOS</div>
              <div style={{ fontSize: 16, fontWeight: 650, letterSpacing: '-0.02em' }}>Blacksburg Autumn</div>
              <div className="ms-row" style={{ marginTop: 6 }}>
                <AvatarStack />
                <span className="ms-muted">Reveal tonight</span>
              </div>
            </div>
          </div>
          <div className="ms-row" style={{ marginTop: 2 }}>
            <strong style={{ fontSize: 11 }}>Recent rolls</strong>
            <span className="ms-muted">View all</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { img: '/editorial/opt/street-4.webp', name: 'Friday Night', count: '19 photos' },
              { img: '/editorial/opt/street-6.webp', name: 'Sunday Walk', count: '11 photos' },
            ].map((a) => (
              <div key={a.name} className="ms-card" style={{ padding: 6 }}>
                <div style={{ height: 82, borderRadius: 8, overflow: 'hidden', marginBottom: 6 }}>
                  <img src={a.img} alt="" className="ms-img" loading="lazy" decoding="async" />
                </div>
                <div style={{ fontSize: 10, fontWeight: 600 }}>{a.name}</div>
                <div className="ms-muted" style={{ fontSize: 9 }}>{a.count}</div>
              </div>
            ))}
          </div>
        </div>
        <RollTabs active="albums" />
      </>
    ),
  },
  {
    id: 'create',
    label: 'Create Album',
    title: '03 · Create Album',
    description: 'Minimal event setup with title, date, cover selection, and plain-language privacy control before sharing.',
    theme: 'roll',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 11, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">Cancel</span>
          <strong style={{ fontSize: 12 }}>New Album</strong>
          <span style={{ fontSize: 11, color: '#e9a16b', fontWeight: 600 }}>Create</span>
        </div>
        <div style={{ height: 118, borderRadius: 14, overflow: 'hidden', position: 'relative' }}>
          <img src="/editorial/opt/street-1.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
          <span
            className="ms-pill"
            style={{ position: 'absolute', right: 8, bottom: 8, background: 'rgba(18,17,16,0.82)' }}
          >
            Change cover
          </span>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 4 }}>
          <span className="ms-muted">Album title</span>
          <strong style={{ fontSize: 13 }}>Senior Week · Downtown</strong>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 4 }}>
          <span className="ms-muted">Event date</span>
          <span style={{ fontSize: 11 }}>Oct 17 – Oct 19, 2026</span>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 6 }}>
          <div className="ms-row">
            <strong style={{ fontSize: 11 }}>Invite-only privacy</strong>
            <span className="ms-pill ms-pill-roll">On</span>
          </div>
          <span className="ms-muted" style={{ lineHeight: 1.4 }}>
            Only invited friends can view or contribute. No public feeds, discovery, or algorithmic ranking.
          </span>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 4 }}>
          <div className="ms-row">
            <strong style={{ fontSize: 11 }}>The Reveal</strong>
            <span className="ms-muted">Sunday 8 PM</span>
          </div>
          <span className="ms-muted">Hold uploads until everyone’s roll develops together.</span>
        </div>
      </div>
    ),
  },
  {
    id: 'invite',
    label: 'Invite',
    title: '04 · Invite Friends',
    description: 'Concept share sheet featuring an inline QR invitation, member preview, and link access controls (visual concept only).',
    theme: 'roll',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 11, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">Done</span>
          <strong style={{ fontSize: 12 }}>Invite friends</strong>
          <span style={{ width: 24 }} />
        </div>
        <div
          className="ms-card"
          style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', padding: 16 }}
        >
          <div style={{ background: '#f5efe6', padding: 10, borderRadius: 12 }}>
            <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
              <rect width="92" height="92" fill="#f5efe6" />
              <rect x="6" y="6" width="24" height="24" rx="3" fill="#121110" />
              <rect x="11" y="11" width="14" height="14" rx="1.5" fill="#f5efe6" />
              <rect x="15" y="15" width="6" height="6" fill="#121110" />
              <rect x="62" y="6" width="24" height="24" rx="3" fill="#121110" />
              <rect x="67" y="11" width="14" height="14" rx="1.5" fill="#f5efe6" />
              <rect x="71" y="15" width="6" height="6" fill="#121110" />
              <rect x="6" y="62" width="24" height="24" rx="3" fill="#121110" />
              <rect x="11" y="67" width="14" height="14" rx="1.5" fill="#f5efe6" />
              <rect x="15" y="71" width="6" height="6" fill="#121110" />
              <rect x="38" y="10" width="6" height="6" fill="#121110" />
              <rect x="48" y="16" width="6" height="6" fill="#121110" />
              <rect x="38" y="28" width="16" height="6" fill="#121110" />
              <rect x="12" y="42" width="12" height="6" fill="#121110" />
              <rect x="32" y="40" width="8" height="14" fill="#e9a16b" />
              <rect x="46" y="44" width="14" height="8" fill="#121110" />
              <rect x="68" y="40" width="14" height="8" fill="#121110" />
              <rect x="40" y="62" width="10" height="10" fill="#121110" />
              <rect x="58" y="58" width="8" height="18" fill="#121110" />
              <rect x="72" y="68" width="14" height="14" fill="#121110" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Blacksburg Autumn</div>
            <div className="ms-muted">Scan at dinner or send invite link</div>
          </div>
          <div className="ms-btn-full ms-pill-roll">Copy concept link</div>
        </div>
        <div className="ms-card" style={{ display: 'grid', gap: 8 }}>
          <div className="ms-row">
            <strong style={{ fontSize: 10 }}>4 members joined</strong>
            <AvatarStack />
          </div>
          <div className="ms-muted">Mia, Devon, Jae, and Sam can add photos. Link expires in 7 days.</div>
        </div>
      </div>
    ),
  },
  {
    id: 'album',
    label: 'Shared Album',
    title: '05 · Shared Album',
    description: 'Collaborative photo grid with contributor filter chips, album header, member avatars, and quick upload button.',
    theme: 'roll',
    render: () => (
      <>
        <div className="ms-pad" style={{ display: 'grid', gap: 9, overflow: 'hidden' }}>
          <div className="ms-row">
            <span className="ms-muted">‹ Back</span>
            <span className="ms-muted">•••</span>
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 650, letterSpacing: '-0.025em' }}>Blacksburg Autumn</div>
            <div className="ms-row" style={{ marginTop: 4 }}>
              <span className="ms-muted">42 photos · 4 friends</span>
              <AvatarStack />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 5, overflow: 'hidden' }}>
            <span className="ms-pill ms-pill-roll">All</span>
            <span className="ms-pill">Mia</span>
            <span className="ms-pill">Devon</span>
            <span className="ms-pill">Jae</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            {['/editorial/opt/street-1.webp', '/editorial/opt/street-3.webp', '/editorial/opt/street-4.webp', '/editorial/opt/street-5.webp'].map(
              (src) => (
                <div key={src} style={{ height: 104, borderRadius: 8, overflow: 'hidden' }}>
                  <img src={src} alt="" className="ms-img" loading="lazy" decoding="async" />
                </div>
              )
            )}
          </div>
          <div className="ms-btn-full ms-pill-roll">+ Add photos</div>
        </div>
        <RollTabs active="albums" />
      </>
    ),
  },
  {
    id: 'add-photos',
    label: 'Add Photos',
    title: '06 · Add Photos',
    description: 'Native-style selection grid with subtle check rings, selected count preview, and one-tap confirmation into the shared roll.',
    theme: 'roll',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">Cancel</span>
          <strong style={{ fontSize: 12 }}>Select photos</strong>
          <span style={{ fontSize: 11, color: '#e9a16b', fontWeight: 600 }}>Add (3)</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
          {[
            { src: '/editorial/opt/street-1.webp', on: true },
            { src: '/editorial/opt/street-2.webp', on: false },
            { src: '/editorial/opt/street-3.webp', on: true },
            { src: '/editorial/opt/street-4.webp', on: false },
            { src: '/editorial/opt/street-5.webp', on: true },
            { src: '/editorial/opt/street-6.webp', on: false },
            { src: '/demo-media/photo-coffee.jpg', on: false },
            { src: '/demo-media/photo-camera.jpg', on: false },
            { src: '/demo-media/photo-brick.jpg', on: false },
          ].map((item, i) => (
            <div key={item.src} style={{ position: 'relative', aspectRatio: '1', borderRadius: 6, overflow: 'hidden' }}>
              <img src={item.src} alt="" className="ms-img" loading="lazy" decoding="async" style={{ opacity: item.on ? 1 : 0.72 }} />
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  background: item.on ? '#e9a16b' : 'rgba(0,0,0,0.45)',
                  border: item.on ? '0' : '1.5px solid #fff',
                  color: '#121110',
                  fontSize: 9,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.on ? i < 3 ? i === 0 ? '1' : '2' : '3' : ''}
              </span>
            </div>
          ))}
        </div>
        <div className="ms-card" style={{ marginTop: 'auto', display: 'grid', gap: 6 }}>
          <div className="ms-row">
            <strong style={{ fontSize: 11 }}>3 frames selected</strong>
            <span className="ms-muted">Original quality</span>
          </div>
          <div className="ms-btn-full ms-pill-roll">Share to Blacksburg Autumn</div>
        </div>
      </div>
    ),
  },
  {
    id: 'viewer',
    label: 'Photo Viewer',
    title: '07 · Photo Viewer',
    description: 'Full-screen photography first, paired with contributor credit, subtle reaction pill, comment count, and save action.',
    theme: 'roll',
    render: () => (
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', background: '#080807' }}>
        <img src="/editorial/opt/street-4.webp" alt="" className="ms-img" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0 }} />
        <div
          style={{
            position: 'relative',
            padding: '12px 14px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.82), rgba(0,0,0,0.4) 55%, transparent)',
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 600 }}>‹ Album</span>
          <span style={{ fontSize: 10, opacity: 0.85 }}>12 / 42</span>
          <span style={{ fontSize: 10 }}>↓</span>
        </div>
        <div
          style={{
            position: 'relative',
            marginTop: 'auto',
            padding: '14px 14px 12px',
            background: 'linear-gradient(to top, rgba(12,11,10,0.92), transparent)',
            display: 'grid',
            gap: 8,
          }}
        >
          <div className="ms-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  background: '#f2c14e',
                  color: '#16110d',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                M
              </span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600 }}>Mia Chen</div>
                <div className="ms-muted" style={{ fontSize: 9 }}>14 min ago · 35mm look</div>
              </div>
            </div>
            <span className="ms-pill" style={{ background: 'rgba(233,161,107,0.22)', color: '#f5efe6' }}>
              ♥ 7
            </span>
          </div>
          <div className="ms-muted" style={{ fontSize: 10 }}>
            Jae: “Best alley shot of the whole weekend.”
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'reveal',
    label: 'The Reveal',
    title: '08 · The Reveal',
    description: 'An optional shared countdown holds everyone’s frames until morning, turning photo-dumping into a collective moment.',
    theme: 'roll',
    render: () => (
      <div
        className="ms-pad"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          gap: 14,
          background: 'radial-gradient(circle at 50% 35%, rgba(233,161,107,0.22), #121110 70%)',
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: 20,
            overflow: 'hidden',
            boxShadow: '0 16px 36px rgba(0,0,0,0.55)',
            transform: 'rotate(-4deg)',
            border: '2px solid rgba(255,255,255,0.2)',
          }}
        >
          <img src="/editorial/opt/street-5.webp" alt="" className="ms-img" loading="lazy" decoding="async" style={{ filter: 'blur(7px) brightness(0.75)' }} />
        </div>
        <div style={{ fontSize: 9, letterSpacing: '0.18em', color: '#e9a16b', textTransform: 'uppercase' }}>
          Roll developed
        </div>
        <div style={{ fontSize: 22, fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
          18 photos from 4 friends are ready.
        </div>
        <p className="ms-muted" style={{ margin: 0, maxWidth: 190, lineHeight: 1.5 }}>
          Everyone’s frames unlock together — no likes count, no algorithm.
        </p>
        <div className="ms-btn-full ms-pill-roll" style={{ maxWidth: 190 }}>
          Open the Reveal
        </div>
      </div>
    ),
  },
  {
    id: 'recap',
    label: 'Recap',
    title: '09 · Album Recap',
    description: 'Editorial keepsake layout weaving the group’s standout frames into a single calm visual story.',
    theme: 'roll',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 10, flex: 1, background: '#181512' }}>
        <div style={{ textAlign: 'center', paddingTop: 4 }}>
          <div style={{ fontSize: 9, letterSpacing: '0.16em', color: '#e9a16b' }}>WEEKEND RECAP</div>
          <div style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.03em', marginTop: 2 }}>
            Blacksburg Autumn
          </div>
          <div className="ms-muted">Oct 17–19 · 42 frames · 4 perspectives</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.75fr', gap: 6, height: 150 }}>
          <div style={{ borderRadius: 10, overflow: 'hidden' }}>
            <img src="/editorial/opt/street-2.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ borderRadius: 8, overflow: 'hidden' }}>
              <img src="/editorial/opt/street-1.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
            <div style={{ borderRadius: 8, overflow: 'hidden' }}>
              <img src="/editorial/opt/street-6.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
        <div className="ms-card" style={{ fontSize: 10, lineHeight: 1.45, color: '#efe6d8' }}>
          “Late ramen, rain on Main Street, and one last walk past the quad before everyone headed home.”
        </div>
        <div className="ms-row">
          <AvatarStack />
          <span className="ms-pill">Save story poster</span>
        </div>
      </div>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    title: '10 · Album Settings',
    description: 'Privacy-first controls for membership, permissions, contribution downloads, and leaving cleanly.',
    theme: 'roll',
    render: () => (
      <div className="ms-pad" style={{ display: 'grid', gap: 9, flex: 1 }}>
        <div className="ms-row">
          <span className="ms-muted">‹ Album</span>
          <strong style={{ fontSize: 12 }}>Album settings</strong>
          <span style={{ width: 24 }} />
        </div>
        {[
          { k: 'Privacy', v: 'Invite-only · encrypted concept' },
          { k: 'Members', v: '4 contributors · manage access' },
          { k: 'Who can invite', v: 'Organizer only' },
          { k: 'Download originals', v: 'Allowed for members' },
          { k: 'The Reveal timer', v: 'Completed · visible to all' },
        ].map((row) => (
          <div key={row.k} className="ms-card ms-row">
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>{row.k}</div>
              <div className="ms-muted" style={{ fontSize: 9 }}>{row.v}</div>
            </div>
            <span className="ms-muted">›</span>
          </div>
        ))}
        <div
          className="ms-card"
          style={{
            marginTop: 'auto',
            textAlign: 'center',
            color: '#f0958d',
            borderColor: 'rgba(240,149,141,0.35)',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          Leave album
        </div>
      </div>
    ),
  },
  {
    id: 'invite-accept',
    label: 'Accept Invite',
    title: '11 · Accept Invitation',
    description: 'Clear privacy expectations and contributor count shown before someone agrees to join a private roll.',
    theme: 'roll',
    hotspotHint: 'Tap phone to preview the empty album state.',
    render: () => (
      <div
        className="ms-pad"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <div style={{ height: 116, borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.14)' }}>
          <img src="/editorial/opt/street-5.webp" alt="" className="ms-img" loading="lazy" decoding="async" />
        </div>
        <div style={{ fontSize: 9, letterSpacing: '0.16em', color: '#e9a16b', textTransform: 'uppercase' }}>
          Private invitation
        </div>
        <div style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
          Sam invited you to Blacksburg Autumn.
        </div>
        <div className="ms-card" style={{ textAlign: 'left', display: 'grid', gap: 4, fontSize: 10 }}>
          <strong style={{ fontSize: 10 }}>What to expect</strong>
          <span className="ms-muted">Invite-only album · 4 friends joined.</span>
          <span className="ms-muted">No public feed, ads, or follower graph.</span>
        </div>
        <div className="ms-btn-full ms-pill-roll">Join shared album</div>
        <span className="ms-muted" style={{ fontSize: 9 }}>Decline invitation</span>
      </div>
    ),
  },
  {
    id: 'empty-album',
    label: 'Empty Album',
    title: '12 · Empty Album',
    description: 'Calm starting state guiding the first photo upload or dinner-table QR invite without overwhelming chrome.',
    theme: 'roll',
    render: () => (
      <>
        <div
          className="ms-pad"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              border: '1.5px dashed rgba(233,161,107,0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              color: '#e9a16b',
            }}
          >
            +
          </div>
          <div style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.025em' }}>Your roll starts here.</div>
          <p className="ms-muted" style={{ maxWidth: 196, margin: 0, lineHeight: 1.5 }}>
            Add your first few shots or share the invite code so friends can drop in their perspective.
          </p>
          <div className="ms-btn-full ms-pill-roll" style={{ maxWidth: 190 }}>
            Add first photos
          </div>
          <span className="ms-pill" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)' }}>
            Show QR invite
          </span>
        </div>
        <RollTabs active="albums" />
      </>
    ),
  },
];
