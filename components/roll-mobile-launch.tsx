'use client';

import '@/app/mobile-launch.css';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from '@/components/icons';
import { LaunchPhoneFrame } from '@/components/launch-phone-frame';
import { rollScreens } from '@/components/roll-screens';

const SEQ_BEATS = [
  { title: 'Scan the QR invite', note: 'Friends join privately at the table — no public feeds' },
  { title: 'Photos fly into one album', note: 'Every perspective lands together in Blacksburg Autumn' },
  { title: 'The Reveal develops', note: 'Optional shared pause before unlocking the night' },
  { title: 'One calm recap', note: '42 scattered frames woven into a keepsake story' },
];

const FLYING_PHOTOS = [
  { src: '/editorial/street-1.jpg', who: 'Mia', fromX: -320, fromY: -190, rot: -16 },
  { src: '/editorial/street-2.jpg', who: 'Devon', fromX: 320, fromY: -170, rot: 14 },
  { src: '/editorial/street-4.jpg', who: 'Jae', fromX: -340, fromY: 160, rot: -11 },
  { src: '/editorial/street-5.jpg', who: 'Sam', fromX: 340, fromY: 175, rot: 13 },
];

const CLOSER_DETAILS = [
  {
    id: 'qr',
    label: 'Dinner-table QR & privacy',
    summary: 'Scan to join an invite-only roll with expiring link access and zero follower graphs.',
    screenIdx: 3,
    origin: '50% 34%',
    scale: 1.44,
  },
  {
    id: 'contributors',
    label: 'Filter by friend',
    summary: 'Switch between All, Mia, Devon, and Jae to experience the same weekend through each eye.',
    screenIdx: 4,
    origin: '50% 36%',
    scale: 1.42,
  },
  {
    id: 'reveal',
    label: 'The Reveal pause',
    summary: 'Hold uploads together without streaks or push pressure, then open everyone’s frames at once.',
    screenIdx: 7,
    origin: '50% 42%',
    scale: 1.38,
  },
] as const;

export function RollMobileLaunch() {
  const pageRef = useRef<HTMLElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const heroPhoneWrapRef = useRef<HTMLDivElement>(null);
  const heroGlowRef = useRef<HTMLDivElement>(null);

  const seqTrackRef = useRef<HTMLDivElement>(null);
  const seqProgressRef = useRef<HTMLDivElement>(null);
  const inviteLayerRef = useRef<HTMLDivElement>(null);
  const albumLayerRef = useRef<HTMLDivElement>(null);
  const revealLayerRef = useRef<HTMLDivElement>(null);
  const revealVeilRef = useRef<HTMLDivElement>(null);
  const recapLayerRef = useRef<HTMLDivElement>(null);
  const flyRefs = useRef<Array<HTMLDivElement | null>>([]);
  const protoRef = useRef<HTMLDivElement>(null);

  const [beatIndex, setBeatIndex] = useState(0);
  const [closerIdx, setCloserIdx] = useState(0);
  const [protoIdx, setProtoIdx] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
        // 1. Hero: phone rises and turns to face the visitor
        if (heroTrackRef.current && heroPhoneWrapRef.current) {
          gsap.set(heroPhoneWrapRef.current, {
            y: 120,
            rotateY: -26,
            rotateX: 12,
            scale: 0.9,
          });
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
            },
          });
          heroTl
            .to(
              heroPhoneWrapRef.current,
              { y: 0, rotateY: 0, rotateX: 0, scale: 0.96, ease: 'power2.out', duration: 0.85 },
              0
            )
            .to(heroGlowRef.current, { scale: 1.18, opacity: 0.95, ease: 'none', duration: 0.85 }, 0);
        }

        // 2. Signature pinned continuous sequence: QR -> flying photos -> Album -> Reveal -> Recap
        if (seqTrackRef.current && inviteLayerRef.current && albumLayerRef.current && revealLayerRef.current && recapLayerRef.current) {
          gsap.set(seqProgressRef.current, { scaleX: 0 });
          gsap.set(inviteLayerRef.current, { opacity: 1, scale: 1 });
          gsap.set(albumLayerRef.current, { opacity: 0, scale: 0.95 });
          gsap.set(revealLayerRef.current, { opacity: 0, scale: 0.96 });
          gsap.set(revealVeilRef.current, { clipPath: 'inset(0% 0% 0% 0%)' });
          gsap.set(recapLayerRef.current, { opacity: 0, yPercent: 10 });

          flyRefs.current.forEach((el, i) => {
            if (!el) return;
            const f = FLYING_PHOTOS[i];
            gsap.set(el, {
              x: f.fromX,
              y: f.fromY,
              rotation: f.rot,
              scale: 0.82,
              opacity: 0,
            });
          });

          const seqTl = gsap.timeline({
            scrollTrigger: {
              trigger: seqTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
              onUpdate: (self) => {
                const p = self.progress;
                const next = p < 0.25 ? 0 : p < 0.56 ? 1 : p < 0.82 ? 2 : 3;
                setBeatIndex((prev) => (prev === next ? prev : next));
              },
            },
          });

          seqTl.to(seqProgressRef.current, { scaleX: 1, ease: 'none', duration: 1 }, 0);

          // Beat 1 -> 2: Flying photos appear & converge right into the QR/Album center
          flyRefs.current.forEach((el, i) => {
            if (!el) return;
            const startAt = 0.2 + i * 0.03;
            seqTl
              .to(el, { opacity: 1, scale: 1, duration: 0.08, ease: 'power2.out' }, startAt)
              .to(
                el,
                { x: 0, y: 0, rotation: 0, scale: 0.32, opacity: 0, duration: 0.22, ease: 'power2.inOut' },
                startAt + 0.06
              );
          });

          seqTl
            .to(inviteLayerRef.current, { opacity: 0, scale: 0.94, duration: 0.14, ease: 'power2.inOut' }, 0.36)
            .to(albumLayerRef.current, { opacity: 1, scale: 1, duration: 0.16, ease: 'power2.out' }, 0.4);

          // Beat 2 -> 3: Album yields to The Reveal, developing curtain lifts off smoothly
          seqTl
            .to(albumLayerRef.current, { opacity: 0, scale: 0.95, duration: 0.1, ease: 'power2.inOut' }, 0.56)
            .to(revealLayerRef.current, { opacity: 1, scale: 1, duration: 0.12, ease: 'power2.out' }, 0.58)
            .to(
              revealVeilRef.current,
              { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.18, ease: 'power2.inOut' },
              0.62
            );

          // Beat 3 -> 4: Reveal transitions smoothly into Album Recap
          seqTl
            .to(revealLayerRef.current, { opacity: 0, scale: 0.96, duration: 0.12, ease: 'power2.inOut' }, 0.84)
            .to(recapLayerRef.current, { opacity: 1, yPercent: 0, duration: 0.14, ease: 'power3.out' }, 0.86);
        }
      });
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  const closer = CLOSER_DETAILS[closerIdx];
  const activeProto = rollScreens[protoIdx] ?? rollScreens[0];

  function jumpToPrototype(idx: number) {
    setProtoIdx(idx);
    protoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <main id="main" tabIndex={-1} className="ml-page" ref={pageRef}>
      {/* Slim sticky bar */}
      <div className="ml-bar" role="region" aria-label="ROLL mobile concept navigation">
        <div className="ml-bar-inner">
          <Link href="/mobile" className="ml-bar-brand">
            <span className="ml-bar-dot" aria-hidden="true" />
            ROLL.
          </Link>
          <nav className="ml-bar-links" aria-label="ROLL sections">
            <a href="#sequence">Sequence</a>
            <a href="#closer-look">Closer look</a>
            <a href="#all-screens">All 12 screens</a>
            <a href="#why-mobile">Why mobile</a>
          </nav>
          <Link href="/lab/roll" className="ml-bar-cta">
            Try local demo <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* 1. HERO: Phone rises and turns to face you */}
      <div className="ml-hero-track" ref={heroTrackRef}>
        <section className="ml-hero-sticky" aria-labelledby="roll-launch-title">
          <div className="ml-glow ml-hero-glow" ref={heroGlowRef} aria-hidden="true" />
          <div className="ml-hero-copy">
            <p className="ml-eyebrow">Mobile product concept</p>
            <h1 id="roll-launch-title">ROLL.</h1>
            <p className="ml-hero-lead">Every perspective. One shared memory.</p>
            <span className="ml-hero-concept">
              High-fidelity concept · not a live multiuser mobile app
            </span>
          </div>

          <div className="ml-hero-phone-wrap" ref={heroPhoneWrapRef}>
            <LaunchPhoneFrame theme="roll" className="ml-hero-phone" ariaLabel="ROLL Welcome concept screen">
              {rollScreens[0].render()}
            </LaunchPhoneFrame>
          </div>
          <span className="ml-scroll-cue" aria-hidden="true">Scroll to turn &amp; explore ↓</span>
        </section>
      </div>

      {/* 2. PINNED SIGNATURE SEQUENCE (QR -> flying photos -> Album -> Reveal -> Recap) */}
      <div className="ml-seq-track" id="sequence" ref={seqTrackRef}>
        <section className="ml-seq-sticky" aria-label="ROLL QR invite to Reveal sequence">
          <div className="ml-glow ml-seq-glow" aria-hidden="true" />

          <div className="ml-seq-head">
            <div className="ml-seq-beat" aria-live="polite">
              <strong>{SEQ_BEATS[beatIndex].title}</strong>
              <span>{SEQ_BEATS[beatIndex].note}</span>
            </div>
            <div className="ml-seq-progress" aria-hidden="true">
              <div className="ml-seq-progress-fill" ref={seqProgressRef} />
            </div>
          </div>

          <div className="ml-seq-stage">
            {/* Flying friend photos converging into the centered phone */}
            {FLYING_PHOTOS.map((photo, idx) => (
              <div
                key={photo.who}
                className="ml-fly-card"
                aria-hidden="true"
                ref={(el) => {
                  flyRefs.current[idx] = el;
                }}
              >
                <img src={photo.src} alt="" />
                <span>{photo.who}</span>
              </div>
            ))}

            <LaunchPhoneFrame
              theme="roll"
              className="ml-seq-phone"
              ariaLabel={`ROLL sequence: ${SEQ_BEATS[beatIndex].title}`}
            >
              <div className="ml-layer" ref={inviteLayerRef}>
                {rollScreens[3].render()}
              </div>
              <div className="ml-layer" ref={albumLayerRef}>
                {rollScreens[4].render()}
              </div>
              <div className="ml-layer" ref={revealLayerRef}>
                {rollScreens[7].render()}
                <div className="ml-develop-veil" ref={revealVeilRef} aria-hidden="true">
                  Developing…
                </div>
              </div>
              <div className="ml-layer" ref={recapLayerRef}>
                {rollScreens[8].render()}
              </div>
            </LaunchPhoneFrame>
          </div>
        </section>
      </div>

      {/* Mobile & Reduced-Motion Static Sequence */}
      <section className="ml-mobile-seq" aria-label="ROLL concept sequence">
        <p className="ml-eyebrow">The sequence</p>
        <h2 className="ml-section-title" style={{ fontSize: 'clamp(30px, 7vw, 44px)' }}>
          Scan. Contribute. Reveal.
        </h2>
        <div className="ml-mobile-seq-list">
          {[3, 4, 7, 8].map((screenIdx, i) => (
            <article key={rollScreens[screenIdx].id} className="ml-mobile-seq-card">
              <p className="ml-eyebrow" style={{ margin: 0 }}>
                {SEQ_BEATS[i].title}
              </p>
              <LaunchPhoneFrame theme="roll" ariaLabel={rollScreens[screenIdx].title}>
                {rollScreens[screenIdx].render()}
              </LaunchPhoneFrame>
            </article>
          ))}
        </div>
      </section>

      {/* 3. CLOSER LOOK */}
      <section className="ml-closer" id="closer-look" aria-labelledby="roll-closer-title">
        <div className="ml-closer-inner">
          <div>
            <p className="ml-eyebrow">Closer look</p>
            <h2 id="roll-closer-title" className="ml-section-title">
              Private by design.
            </h2>
            <div
              className="ml-closer-list"
              role="tablist"
              aria-label="Inspect ROLL mobile details"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + 1) % CLOSER_DETAILS.length);
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + CLOSER_DETAILS.length - 1) % CLOSER_DETAILS.length);
                }
              }}
            >
              {CLOSER_DETAILS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === closerIdx}
                  className="ml-closer-btn"
                  onClick={() => setCloserIdx(idx)}
                >
                  <strong>{item.label}</strong>
                  <span>{item.summary}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ml-closer-zoom-wrap" role="tabpanel" aria-live="polite">
            <LaunchPhoneFrame
              theme="roll"
              className="ml-hero-phone"
              ariaLabel={closer.label}
            >
              <div
                className="ml-closer-zoom"
                style={{ transformOrigin: closer.origin, transform: `scale(${closer.scale})` }}
              >
                {rollScreens[closer.screenIdx].render()}
              </div>
            </LaunchPhoneFrame>
          </div>
        </div>
      </section>

      {/* 4. ALL 12 SCREENS — SWIPEABLE GALLERY + TAPPABLE PROTOTYPE */}
      <section className="ml-gallery" id="all-screens" aria-labelledby="roll-gallery-title">
        <div className="ml-gallery-head">
          <div>
            <p className="ml-eyebrow">All 12 concept screens</p>
            <h2 id="roll-gallery-title" className="ml-section-title">
              Swipe every screen.
            </h2>
          </div>
        </div>

        <div className="ml-rail" aria-label="Swipeable gallery of 12 ROLL mobile screens">
          {rollScreens.map((screen, idx) => (
            <button
              key={screen.id}
              type="button"
              className="ml-rail-item"
              aria-pressed={idx === protoIdx}
              onClick={() => jumpToPrototype(idx)}
            >
              <LaunchPhoneFrame theme={screen.theme} ariaLabel={screen.title}>
                {screen.render()}
              </LaunchPhoneFrame>
              <strong>{screen.title}</strong>
              <span>{screen.label}</span>
            </button>
          ))}
        </div>

        {/* Interactive tappable prototype */}
        <div
          className="ml-proto-box"
          ref={protoRef}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setProtoIdx((i) => Math.min(rollScreens.length - 1, i + 1));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setProtoIdx((i) => Math.max(0, i - 1));
            }
          }}
        >
          <div>
            <p className="ml-eyebrow">Interactive prototype</p>
            <h3 style={{ margin: 0, fontSize: 30, fontWeight: 650, letterSpacing: '-0.03em' }}>
              {activeProto.title}
            </h3>
            <p style={{ margin: '12px 0 0', fontSize: 15.5, lineHeight: 1.6, color: 'var(--ml-muted)' }}>
              {activeProto.description}
            </p>
            <div className="ml-proto-pills" role="group" aria-label="Select prototype screen">
              {rollScreens.map((s, i) => (
                <button key={s.id} type="button" aria-pressed={i === protoIdx} onClick={() => setProtoIdx(i)}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="ml-proto-nav">
              <button type="button" disabled={protoIdx === 0} onClick={() => setProtoIdx((i) => i - 1)}>
                ← Previous
              </button>
              <button
                type="button"
                disabled={protoIdx === rollScreens.length - 1}
                onClick={() => setProtoIdx((i) => i + 1)}
              >
                Next →
              </button>
              <span style={{ fontSize: 13, color: 'var(--ml-muted)', marginLeft: 4 }}>
                {protoIdx + 1} of {rollScreens.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="ml-tap-phone"
            onClick={() => setProtoIdx((i) => (i + 1) % rollScreens.length)}
            aria-label={`Tap phone to advance to ${rollScreens[(protoIdx + 1) % rollScreens.length].title}`}
          >
            <LaunchPhoneFrame theme={activeProto.theme} className="ml-hero-phone" ariaLabel={activeProto.title}>
              {activeProto.render()}
            </LaunchPhoneFrame>
            <span>Tap phone → {rollScreens[(protoIdx + 1) % rollScreens.length].label}</span>
          </button>
        </div>
      </section>

      {/* 5. WHY IT CHANGES ON MOBILE + WEB APP LINK */}
      <section className="ml-closing" id="why-mobile" aria-labelledby="roll-why-title">
        <div className="ml-closing-inner">
          <p className="ml-eyebrow" id="roll-why-title">
            Why it changes on mobile
          </p>
          <blockquote>
            On a phone, memory keeping happens in the moment—one thumb to scan, one tap to share, one reveal together.
          </blockquote>
          <p className="ml-closing-note">
            ROLL is a high-fidelity mobile design concept — no live accounts, cloud photo storage, or cross-device sync
            exist. You can try the browser-local album demo at <code>/lab/roll</code>.
          </p>
          <div className="ml-closing-actions">
            <Link href="/lab/roll" className="ml-btn-primary">
              Try ROLL local demo <ArrowUpRight size={17} />
            </Link>
            <Link href="/projects/roll" className="ml-btn-secondary">
              Read case study
            </Link>
            <Link href="/mobile" className="ml-btn-secondary">
              ← All mobile concepts
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
