'use client';

import '@/app/transitflow-launch.css';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from '@/components/icons';
import { CaseStudySummary } from '@/components/case-study-summary';
import { REAL_TRIP } from '@/lib/transit-launch-geometry';

const STATEMENT_WORDS = [
  'Public',
  'transit',
  'shouldn’t',
  'require',
  'decoding',
  'a',
  'PDF',
  'timetable.',
];

const HIGHLIGHTS = [
  {
    id: 'search',
    tag: 'Search',
    caption: 'Find the exact stop by name or ID.',
  },
  {
    id: 'route',
    tag: 'Route',
    caption: 'Every published corridor anchored to Blacksburg.',
  },
  {
    id: 'transfers',
    tag: 'Transfers',
    caption: 'Wait times stay visible before you board.',
  },
  {
    id: 'arrival',
    tag: 'Arrival',
    caption: 'One clear schedule from departure to arrival.',
  },
] as const;

const CLOSER_DETAILS = [
  {
    id: 'stop-ids',
    label: 'Stop ID disambiguation',
    summary: 'Opposite-side stops share names. Every search field resolves by GTFS stop ID.',
    callout: 'From / To · Stop ID search',
    origin: '15% 44%',
    scale: 1.85,
  },
  {
    id: 'schedule-label',
    label: 'Scheduled-only label',
    summary: 'Header states published schedules — never implying live GPS or delay predictions.',
    callout: 'Published schedules · not live',
    origin: '92% 4%',
    scale: 2.05,
  },
  {
    id: 'time-rule',
    label: 'ET departure & arrival rule',
    summary: 'Leave-after and arrive-by queries validate directly in America/New_York.',
    callout: 'Leave after / Arrive by · ET',
    origin: '15% 74%',
    scale: 1.9,
  },
  {
    id: 'map-layer',
    label: 'Published map layer',
    summary: 'Real OpenStreetMap terrain layered with Blacksburg Transit’s 24 published routes.',
    callout: 'OpenStreetMap · 296 stops',
    origin: '52% 52%',
    scale: 1.65,
  },
] as const;

const BEAT_META = [
  { title: 'Choose two stops', note: 'Maroon Bay 2 (8002) → Shoppers Way Ebnd (2226)' },
  { title: 'See Blacksburg in context', note: 'Controls settle beside the published map' },
  { title: 'Follow real GTFS geometry', note: 'TTH route · Jan 27, 2027 published schedule' },
  { title: 'Review the itinerary', note: '86 min total · 60 min same-stop transfer' },
];

export function TransitFlowLaunch() {
  const pageRef = useRef<HTMLElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const heroDeviceWrapRef = useRef<HTMLDivElement>(null);
  const heroHintRef = useRef<HTMLSpanElement>(null);
  const heroGlowRef = useRef<HTMLDivElement>(null);

  const statementRef = useRef<HTMLElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const filmTrackRef = useRef<HTMLDivElement>(null);
  const filmMapRef = useRef<HTMLDivElement>(null);
  const filmControlsRef = useRef<HTMLDivElement>(null);
  const filmOriginValRef = useRef<HTMLDivElement>(null);
  const filmDestValRef = useRef<HTMLDivElement>(null);
  const filmLeg1Ref = useRef<SVGPathElement>(null);
  const filmLeg1GlowRef = useRef<SVGPathElement>(null);
  const filmLeg2Ref = useRef<SVGPathElement>(null);
  const filmLeg2GlowRef = useRef<SVGPathElement>(null);
  const filmOriginPinRef = useRef<SVGGElement>(null);
  const filmTransferPinRef = useRef<SVGGElement>(null);
  const filmDestPinRef = useRef<SVGGElement>(null);
  const filmItineraryRef = useRef<HTMLDivElement>(null);
  const filmProgressRef = useRef<HTMLDivElement>(null);

  const reelSectionRef = useRef<HTMLElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reelInView, setReelInView] = useState(false);
  const [beatIndex, setBeatIndex] = useState(0);
  const [closerIdx, setCloserIdx] = useState(0);

  // Intersection observer for Highlights autoplay (respects reduced motion)
  useEffect(() => {
    const section = reelSectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setReelInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.35 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !reelInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 4400);
    return () => window.clearInterval(id);
  }, [paused, reelInView]);

  // GSAP ScrollTrigger choreography (desktop >= 901px, full motion only)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
        // 1. Hero reveal — macro close-up pulling back cleanly to full framed device (zero clipped headline!)
        if (heroTrackRef.current && heroDeviceWrapRef.current && heroCopyRef.current) {
          gsap.set(heroDeviceWrapRef.current, { scale: 1.48, y: 24, rotateX: 6 });
          gsap.set(heroCopyRef.current, { y: 0, opacity: 1 });

          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
            },
          });

          heroTl
            .to(heroDeviceWrapRef.current, { scale: 0.98, y: 0, rotateX: 0, ease: 'power2.out', duration: 0.82 }, 0)
            .to(heroGlowRef.current, { scale: 1.18, opacity: 0.92, ease: 'none', duration: 0.82 }, 0)
            .to(heroHintRef.current, { opacity: 0, ease: 'none', duration: 0.2 }, 0.04)
            .to(heroDeviceWrapRef.current, { scale: 0.96, ease: 'none', duration: 0.18 }, 0.82);
        }

        // 2. Statement word-by-word brighten
        const words = wordRefs.current.filter((w): w is HTMLSpanElement => Boolean(w));
        if (statementRef.current && words.length > 0) {
          gsap.set(words, { opacity: 0.18 });
          gsap.to(words, {
            opacity: 1,
            stagger: 0.12,
            ease: 'none',
            scrollTrigger: {
              trigger: statementRef.current,
              start: 'top 72%',
              end: 'bottom 45%',
              scrub: 0.3,
            },
          });
        }

        // 3. Pinned continuous product film (4 beats, zero cuts, exact reverse scrub)
        if (filmTrackRef.current && filmLeg1Ref.current && filmLeg2Ref.current) {
          const l1Len = filmLeg1Ref.current.getTotalLength();
          const l2Len = filmLeg2Ref.current.getTotalLength();

          gsap.set([filmLeg1Ref.current, filmLeg1GlowRef.current], {
            strokeDasharray: l1Len,
            strokeDashoffset: l1Len,
          });
          gsap.set([filmLeg2Ref.current, filmLeg2GlowRef.current], {
            strokeDasharray: l2Len,
            strokeDashoffset: l2Len,
          });

          gsap.set(filmOriginValRef.current, { opacity: 0.2, y: 8 });
          gsap.set(filmDestValRef.current, { opacity: 0.2, y: 8 });
          gsap.set(filmControlsRef.current, {
            xPercent: -50,
            yPercent: -50,
            x: 0,
            y: 0,
            scale: 1.24,
            opacity: 1,
          });
          gsap.set(filmMapRef.current, { scale: 1.32, yPercent: 0, opacity: 0.18 });
          gsap.set([filmOriginPinRef.current, filmTransferPinRef.current, filmDestPinRef.current], {
            opacity: 0,
            scale: 0.5,
            transformOrigin: 'center center',
          });
          gsap.set(filmItineraryRef.current, { yPercent: 115, opacity: 0 });
          gsap.set(filmProgressRef.current, { scaleX: 0 });

          const filmTl = gsap.timeline({
            scrollTrigger: {
              trigger: filmTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
              onUpdate: (self) => {
                const p = self.progress;
                const nextBeat = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.76 ? 2 : 3;
                setBeatIndex((prev) => (prev === nextBeat ? prev : nextBeat));
              },
            },
          });

          // Continuous progress hairline
          filmTl.to(filmProgressRef.current, { scaleX: 1, ease: 'none', duration: 1 }, 0);

          // Beat 1 (0 -> 0.25): Stops populate in real From/To controls
          filmTl
            .to(filmOriginValRef.current, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.1 }, 0.02)
            .to(filmDestValRef.current, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.1 }, 0.11)
            .to(filmMapRef.current, { opacity: 0.38, scale: 1.22, ease: 'none', duration: 0.23 }, 0.02);

          // Beat 2 (0.25 -> 0.5): Camera pushes out from controls to Blacksburg map
          filmTl
            .to(
              filmControlsRef.current,
              { xPercent: 0, yPercent: -50, x: -528, y: 0, scale: 0.8, ease: 'power2.inOut', duration: 0.24 },
              0.25
            )
            .to(filmMapRef.current, { scale: 1, opacity: 1, ease: 'power2.inOut', duration: 0.24 }, 0.25)
            .to(filmOriginPinRef.current, { opacity: 1, scale: 1, ease: 'back.out(1.6)', duration: 0.08 }, 0.43);

          // Beat 3 (0.5 -> 0.76): Real GTFS route draws leg 1 -> transfer -> leg 2
          filmTl
            .to(
              [filmLeg1Ref.current, filmLeg1GlowRef.current],
              { strokeDashoffset: 0, ease: 'none', duration: 0.14 },
              0.5
            )
            .to(filmTransferPinRef.current, { opacity: 1, scale: 1, ease: 'back.out(1.6)', duration: 0.06 }, 0.63)
            .to(
              [filmLeg2Ref.current, filmLeg2GlowRef.current],
              { strokeDashoffset: 0, ease: 'none', duration: 0.11 },
              0.65
            )
            .to(filmDestPinRef.current, { opacity: 1, scale: 1, ease: 'back.out(1.6)', duration: 0.05 }, 0.74);

          // Beat 4 (0.76 -> 1.0): Map glides smoothly up and reveals the full Itinerary card
          filmTl
            .to(filmControlsRef.current, { opacity: 0, x: -560, ease: 'power2.inOut', duration: 0.16 }, 0.76)
            .to(filmMapRef.current, { yPercent: -17, scale: 0.9, ease: 'power2.inOut', duration: 0.2 }, 0.76)
            .to(filmItineraryRef.current, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 0.2 }, 0.78);
        }
      });
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  const closer = CLOSER_DETAILS[closerIdx];
  const closerImgStyle: CSSProperties = {
    transformOrigin: closer.origin,
    transform: `scale(${closer.scale})`,
  };

  return (
    <main id="main" tabIndex={-1} className="tfl-page" ref={pageRef}>
      {/* Slim sticky project bar */}
      <div className="tfl-bar" role="region" aria-label="TransitFlow launch navigation">
        <div className="tfl-bar-inner">
          <a href="#top" className="tfl-bar-brand">
            <span className="tfl-bar-dot" aria-hidden="true" />
            TransitFlow
          </a>
          <nav className="tfl-bar-links" aria-label="TransitFlow sections">
            <a href="#highlights">Highlights</a>
            <a href="#feature-chapters">Product film</a>
            <a href="#closer-look">Closer look</a>
            <a href="#design-notes">Notes</a>
          </nav>
          <Link href="/lab/transitflow" className="tfl-bar-cta">
            Open app <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* 1. HERO REVEAL */}
      <div className="tfl-hero-track" ref={heroTrackRef}>
        <section className="tfl-hero-sticky" aria-labelledby="tfl-hero-title">
          <div className="tfl-glow tfl-hero-glow" ref={heroGlowRef} aria-hidden="true" />
          <div className="tfl-hero-copy" ref={heroCopyRef}>
            <h1 id="tfl-hero-title">The city. Connected.</h1>
            <p>Scheduled trip planning for Blacksburg.</p>
          </div>
          <div className="tfl-hero-device-wrap" ref={heroDeviceWrapRef}>
            <div className="tfl-device tfl-hero-device">
              <div className="tfl-device-bezel">
                <img
                  src="/launch/transitflow/live-workspace-2x.webp"
                  width={2880}
                  height={1800}
                  alt="TransitFlow dark-mode trip planner and Blacksburg published GTFS map."
                  fetchPriority="high"
                  decoding="async"
                />
                <div className="tfl-device-glint" aria-hidden="true" />
              </div>
            </div>
          </div>
          <span className="tfl-hero-scroll-hint" ref={heroHintRef} aria-hidden="true">
            Scroll to reveal
          </span>
        </section>
      </div>

      {/* 30-SECOND RECRUITER SUMMARY */}
      <CaseStudySummary slug="transitflow" />

      {/* 2. HIGHLIGHTS REEL */}
      <section
        className="tfl-highlights"
        id="highlights"
        ref={reelSectionRef}
        aria-labelledby="tfl-highlights-title"
      >
        <div className="tfl-section-head">
          <div>
            <p className="tfl-eyebrow">Highlights</p>
            <h2 id="tfl-highlights-title">Get the highlights.</h2>
          </div>
        </div>

        <div
          className="tfl-reel-viewport"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setActiveSlide((prev) => (prev + 1) % HIGHLIGHTS.length);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setActiveSlide((prev) => (prev + HIGHLIGHTS.length - 1) % HIGHLIGHTS.length);
            }
          }}
        >
          <div
            className="tfl-reel-track"
            style={{ transform: `translate3d(-${activeSlide * 100}%, 0, 0)` }}
          >
            {/* Slide 1: Search */}
            <article className="tfl-reel-slide" aria-label="Search highlight">
              <div className="tfl-reel-media tfl-reel-media--search">
                <img
                  src="/launch/transitflow/live-workspace-2x.webp"
                  alt="Real TransitFlow From and To stop search interface."
                  loading="lazy"
                />
              </div>
              <div className="tfl-reel-scrim" aria-hidden="true" />
              <div className="tfl-reel-caption">
                <span className="tfl-reel-tag">Search</span>
                <h3>Find the exact stop by name or ID.</h3>
              </div>
              <div className="tfl-reel-overlay-card">
                <div className="tfl-mini-field">
                  <span className="tfl-mini-label">From</span>
                  <div className="tfl-mini-val">
                    <span>Maroon Bay 2</span>
                    <span className="tfl-mini-id">ID 8002</span>
                  </div>
                </div>
                <div className="tfl-mini-field">
                  <span className="tfl-mini-label">To</span>
                  <div className="tfl-mini-val">
                    <span>Shoppers Way Ebnd</span>
                    <span className="tfl-mini-id">ID 2226</span>
                  </div>
                </div>
              </div>
            </article>

            {/* Slide 2: Route */}
            <article className="tfl-reel-slide" aria-label="Route highlight">
              <div className="tfl-reel-media tfl-reel-media--route">
                <img
                  src="/launch/transitflow/live-workspace-2x.webp"
                  alt="Blacksburg Transit published GTFS corridors over OpenStreetMap."
                  loading="lazy"
                />
              </div>
              <div className="tfl-reel-scrim" aria-hidden="true" />
              <div className="tfl-reel-caption">
                <span className="tfl-reel-tag">Route</span>
                <h3>Every published corridor anchored to Blacksburg.</h3>
              </div>
            </article>

            {/* Slide 3: Transfers */}
            <article className="tfl-reel-slide" aria-label="Transfers highlight">
              <div className="tfl-reel-caption">
                <span className="tfl-reel-tag">Transfers</span>
                <h3>Wait times stay visible before you board.</h3>
              </div>
              <div className="tfl-reel-transfer-stage">
                <svg
                  className="tfl-transfer-graphic"
                  viewBox="240 20 240 360"
                  role="img"
                  aria-label="Published Blacksburg Transit TTH route geometry with same-stop transfer."
                >
                  <path
                    d={REAL_TRIP.leg1.path}
                    fill="none"
                    stroke={REAL_TRIP.leg1.strokeDisplay}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={REAL_TRIP.leg2.path}
                    fill="none"
                    stroke={REAL_TRIP.leg2.strokeDisplay}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx={REAL_TRIP.originPt[0]} cy={REAL_TRIP.originPt[1]} r="8" fill="#f7f7f5" stroke={REAL_TRIP.leg1.strokeDisplay} strokeWidth="4" />
                  <circle cx={REAL_TRIP.transferPt[0]} cy={REAL_TRIP.transferPt[1]} r="13" fill="rgba(63,208,173,0.18)" stroke="#3fd0ad" strokeWidth="3" />
                  <circle cx={REAL_TRIP.transferPt[0]} cy={REAL_TRIP.transferPt[1]} r="6" fill="#f7f7f5" />
                  <circle cx={REAL_TRIP.destPt[0]} cy={REAL_TRIP.destPt[1]} r="8" fill="#3fd0ad" stroke="#000" strokeWidth="3" />
                </svg>
                <div className="tfl-transfer-card">
                  <span className="tfl-route-chip">TTH · Leg 1</span>
                  <p style={{ margin: '10px 0 0', fontSize: 16, fontWeight: 600, color: '#f7f7f5' }}>
                    {REAL_TRIP.leg1.from} → {REAL_TRIP.transferStopName}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a1aba8', fontVariantNumeric: 'tabular-nums' }}>
                    {REAL_TRIP.leg1.departure} – {REAL_TRIP.leg1.arrival} ET
                  </p>
                  <div className="tfl-wait-band">
                    <strong>{REAL_TRIP.waitMin} min wait</strong>
                    <span>Same-stop transfer</span>
                  </div>
                  <span className="tfl-route-chip tfl-route-chip--leg2">TTH · Leg 2</span>
                  <p style={{ margin: '10px 0 0', fontSize: 16, fontWeight: 600, color: '#f7f7f5' }}>
                    {REAL_TRIP.transferStopName} → {REAL_TRIP.leg2.to}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a1aba8', fontVariantNumeric: 'tabular-nums' }}>
                    {REAL_TRIP.leg2.departure} – {REAL_TRIP.leg2.arrival} ET · Published {REAL_TRIP.date}
                  </p>
                </div>
              </div>
            </article>

            {/* Slide 4: Arrival */}
            <article className="tfl-reel-slide" aria-label="Arrival highlight">
              <div className="tfl-reel-caption">
                <span className="tfl-reel-tag">Arrival</span>
                <h3>One clear schedule from departure to arrival.</h3>
              </div>
              <div className="tfl-reel-arrival-stage">
                <div className="tfl-arrival-summary">
                  <p className="tfl-eyebrow" style={{ marginBottom: 14 }}>Published schedule · {REAL_TRIP.date}</p>
                  <div className="tfl-arrival-time">
                    {REAL_TRIP.departure}
                    <span>→</span>
                    {REAL_TRIP.arrival}
                  </div>
                  <p className="tfl-arrival-meta">
                    {REAL_TRIP.durationMin} min total · 1 transfer · {REAL_TRIP.leg2.to} (ID {REAL_TRIP.leg2.toId})
                  </p>
                </div>
                <div className="tfl-phone-cutout">
                  <img
                    src="/launch/transitflow/mobile-workspace-2x.webp"
                    alt="TransitFlow mobile web interface showing From and To controls."
                    loading="lazy"
                  />
                </div>
              </div>
            </article>
          </div>
        </div>

        <div className="tfl-reel-controls">
          <div className="tfl-reel-pill" role="group" aria-label="Highlight slides">
            {HIGHLIGHTS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="tfl-dot-btn"
                aria-label={`Show ${item.tag} highlight`}
                aria-current={idx === activeSlide ? 'true' : undefined}
                onClick={() => setActiveSlide(idx)}
              />
            ))}
          </div>

          <div className="tfl-reel-nav">
            <button
              type="button"
              className="tfl-icon-btn"
              aria-label="Previous highlight"
              onClick={() => setActiveSlide((prev) => (prev + HIGHLIGHTS.length - 1) % HIGHLIGHTS.length)}
            >
              ‹
            </button>
            <button
              type="button"
              className="tfl-icon-btn"
              aria-label={paused ? 'Play highlights autoplay' : 'Pause highlights autoplay'}
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? '▶' : '❚❚'}
            </button>
            <button
              type="button"
              className="tfl-icon-btn"
              aria-label="Next highlight"
              onClick={() => setActiveSlide((prev) => (prev + 1) % HIGHLIGHTS.length)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* 3. STATEMENT */}
      <section className="tfl-statement" ref={statementRef} aria-label="Design thesis">
        <p>
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={word}
              ref={(el) => {
                wordRefs.current[idx] = el;
              }}
              className={`tfl-word ${idx >= 6 ? 'tfl-word--accent' : ''}`}
            >
              {word}
            </span>
          ))}
        </p>
      </section>

      {/* 4. PINNED PRODUCT FILM (Desktop continuous sequence, exact reverse scrub) */}
      <div className="tfl-film-track" id="feature-chapters" ref={filmTrackRef}>
        <section className="tfl-film-sticky" aria-label="Interactive TransitFlow product film">
          <div className="tfl-glow tfl-film-glow" aria-hidden="true" />

          <div className="tfl-film-header">
            <div className="tfl-film-beat-label" aria-live="polite">
              <strong>{BEAT_META[beatIndex].title}</strong>
              <span>{BEAT_META[beatIndex].note}</span>
            </div>
            <div className="tfl-film-progress" aria-hidden="true">
              <div className="tfl-film-progress-fill" ref={filmProgressRef} />
            </div>
          </div>

          <div className="tfl-device tfl-film-device">
            <div className="tfl-film-screen">
              {/* Map + Real GTFS SVG Layer */}
              <div className="tfl-film-map-layer" ref={filmMapRef}>
                <img
                  src="/launch/transitflow/live-workspace-2x.webp"
                  alt=""
                  className="tfl-film-map-backdrop"
                  aria-hidden="true"
                />
                <div className="tfl-film-map-grid" aria-hidden="true" />
                <span className="tfl-film-map-tag">
                  Published GTFS geometry · TTH · {REAL_TRIP.date}
                </span>
                <div className="tfl-film-route-wrap">
                  <svg
                    className="tfl-film-route-svg"
                    viewBox="240 20 240 360"
                    role="img"
                    aria-label="Published Blacksburg Transit TTH route from Maroon Bay 2 via LewisGale Hospital Montgomery to Shoppers Way Ebnd."
                  >
                    {/* Soft glow trails */}
                    <path
                      ref={filmLeg1GlowRef}
                      d={REAL_TRIP.leg1.path}
                      fill="none"
                      stroke={REAL_TRIP.leg1.strokeDisplay}
                      strokeOpacity="0.28"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      ref={filmLeg2GlowRef}
                      d={REAL_TRIP.leg2.path}
                      fill="none"
                      stroke={REAL_TRIP.leg2.strokeDisplay}
                      strokeOpacity="0.28"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Primary crisp GTFS route strokes */}
                    <path
                      ref={filmLeg1Ref}
                      d={REAL_TRIP.leg1.path}
                      fill="none"
                      stroke={REAL_TRIP.leg1.strokeDisplay}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      ref={filmLeg2Ref}
                      d={REAL_TRIP.leg2.path}
                      fill="none"
                      stroke={REAL_TRIP.leg2.strokeDisplay}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Origin marker */}
                    <g ref={filmOriginPinRef}>
                      <circle cx={REAL_TRIP.originPt[0]} cy={REAL_TRIP.originPt[1]} r="12" fill="rgba(224,87,127,0.28)" />
                      <circle cx={REAL_TRIP.originPt[0]} cy={REAL_TRIP.originPt[1]} r="6" fill="#f7f7f5" stroke={REAL_TRIP.leg1.strokeDisplay} strokeWidth="3" />
                      <text x={REAL_TRIP.originPt[0] - 18} y={REAL_TRIP.originPt[1] - 14} textAnchor="end" fill="#f7f7f5" fontSize="13" fontWeight="600">
                        {REAL_TRIP.departure} · Maroon Bay 2
                      </text>
                    </g>

                    {/* Transfer marker */}
                    <g ref={filmTransferPinRef}>
                      <circle cx={REAL_TRIP.transferPt[0]} cy={REAL_TRIP.transferPt[1]} r="15" fill="rgba(63,208,173,0.22)" stroke="#3fd0ad" strokeWidth="2.5" />
                      <circle cx={REAL_TRIP.transferPt[0]} cy={REAL_TRIP.transferPt[1]} r="6" fill="#f7f7f5" />
                      <text x={REAL_TRIP.transferPt[0] + 20} y={REAL_TRIP.transferPt[1] + 4} fill="#3fd0ad" fontSize="12.5" fontWeight="600">
                        60 min wait · Transfer
                      </text>
                    </g>

                    {/* Destination marker */}
                    <g ref={filmDestPinRef}>
                      <circle cx={REAL_TRIP.destPt[0]} cy={REAL_TRIP.destPt[1]} r="12" fill="rgba(63,208,173,0.28)" />
                      <circle cx={REAL_TRIP.destPt[0]} cy={REAL_TRIP.destPt[1]} r="6" fill="#3fd0ad" stroke="#000" strokeWidth="2.5" />
                      <text x={REAL_TRIP.destPt[0] - 18} y={REAL_TRIP.destPt[1] + 6} textAnchor="end" fill="#f7f7f5" fontSize="13" fontWeight="600">
                        {REAL_TRIP.arrival} · Shoppers Way
                      </text>
                    </g>
                  </svg>
                </div>
              </div>

              {/* Controls Panel Layer */}
              <div className="tfl-film-controls-layer" ref={filmControlsRef}>
                <div className="tfl-ctrl-eyebrow">
                  <span>transitflow.</span>
                  <span>Scheduled · ET</span>
                </div>
                <p className="tfl-ctrl-title">Where are you heading?</p>
                <div className="tfl-ctrl-field">
                  <span className="tfl-ctrl-field-label">From</span>
                  <div className="tfl-ctrl-value" ref={filmOriginValRef}>
                    <span>{REAL_TRIP.leg1.from}</span>
                    <span className="tfl-ctrl-id">{REAL_TRIP.leg1.fromId}</span>
                  </div>
                </div>
                <div className="tfl-ctrl-field">
                  <span className="tfl-ctrl-field-label">To</span>
                  <div className="tfl-ctrl-value" ref={filmDestValRef}>
                    <span>{REAL_TRIP.leg2.to}</span>
                    <span className="tfl-ctrl-id">{REAL_TRIP.leg2.toId}</span>
                  </div>
                </div>
                <div className="tfl-ctrl-meta">
                  <div>{REAL_TRIP.date}</div>
                  <div>Leave after · {REAL_TRIP.departure}</div>
                </div>
                <div className="tfl-ctrl-submit">Find Routes</div>
              </div>

              {/* Itinerary Sheet Layer */}
              <div className="tfl-film-itinerary-layer" ref={filmItineraryRef}>
                <div className="tfl-itin-head">
                  <div className="tfl-itin-times">
                    {REAL_TRIP.departure}
                    <span>→</span>
                    {REAL_TRIP.arrival}
                  </div>
                  <div className="tfl-itin-stats">
                    {REAL_TRIP.durationMin} min total · 1 transfer · Scheduled ET
                  </div>
                </div>
                <div className="tfl-itin-legs">
                  <div className="tfl-itin-leg">
                    <span className="tfl-route-chip">TTH · Leg 1</span>
                    <strong>{REAL_TRIP.leg1.from}</strong>
                    <small>{REAL_TRIP.leg1.departure} – {REAL_TRIP.leg1.arrival} · {REAL_TRIP.leg1.stops} stops</small>
                  </div>
                  <div className="tfl-itin-wait">
                    <strong>{REAL_TRIP.waitMin} min</strong>
                    <span>{REAL_TRIP.transferStopName}</span>
                  </div>
                  <div className="tfl-itin-leg">
                    <span className="tfl-route-chip tfl-route-chip--leg2">TTH · Leg 2</span>
                    <strong>{REAL_TRIP.leg2.to}</strong>
                    <small>{REAL_TRIP.leg2.departure} – {REAL_TRIP.leg2.arrival} · {REAL_TRIP.leg2.stops} stops</small>
                  </div>
                </div>
              </div>

              <div className="tfl-device-glint" aria-hidden="true" />
            </div>
          </div>
        </section>
      </div>

      {/* Mobile & Reduced-Motion Full-Screen Stills */}
      <section className="tfl-mobile-film" aria-label="TransitFlow product journey">
        <p className="tfl-eyebrow">The flow</p>
        <h2 style={{ margin: 0, fontSize: 'clamp(30px, 7vw, 42px)', letterSpacing: '-0.035em' }}>
          From search to arrival.
        </h2>
        <div className="tfl-mobile-film-list">
          <article className="tfl-mobile-frame">
            <p className="tfl-mobile-frame-step">01 · Choose stops</p>
            <h3>Pick stops by name or GTFS ID.</h3>
            <img src="/launch/transitflow/mobile-workspace-2x.webp" alt="TransitFlow mobile From and To stop search." loading="lazy" />
          </article>
          <article className="tfl-mobile-frame">
            <p className="tfl-mobile-frame-step">02 · Published map</p>
            <h3>See Blacksburg routes in context.</h3>
            <img src="/launch/transitflow/live-workspace-2x.webp" alt="TransitFlow Blacksburg GTFS map view." loading="lazy" />
          </article>
          <article className="tfl-mobile-frame">
            <p className="tfl-mobile-frame-step">03 · Route geometry</p>
            <h3>TTH · {REAL_TRIP.departure} → {REAL_TRIP.arrival}</h3>
            <svg viewBox="240 20 240 360" style={{ width: '100%', maxHeight: 260, background: '#070c0b', borderRadius: 12 }}>
              <path d={REAL_TRIP.leg1.path} fill="none" stroke={REAL_TRIP.leg1.strokeDisplay} strokeWidth="6" strokeLinecap="round" />
              <path d={REAL_TRIP.leg2.path} fill="none" stroke={REAL_TRIP.leg2.strokeDisplay} strokeWidth="6" strokeLinecap="round" />
              <circle cx={REAL_TRIP.originPt[0]} cy={REAL_TRIP.originPt[1]} r="7" fill="#f7f7f5" />
              <circle cx={REAL_TRIP.transferPt[0]} cy={REAL_TRIP.transferPt[1]} r="8" fill="#3fd0ad" />
              <circle cx={REAL_TRIP.destPt[0]} cy={REAL_TRIP.destPt[1]} r="7" fill="#3fd0ad" />
            </svg>
          </article>
          <article className="tfl-mobile-frame">
            <p className="tfl-mobile-frame-step">04 · Itinerary</p>
            <h3>{REAL_TRIP.durationMin} min total · {REAL_TRIP.waitMin} min wait</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: '#a1aba8' }}>
              {REAL_TRIP.leg1.from} ({REAL_TRIP.leg1.departure}) → {REAL_TRIP.transferStopName} ({REAL_TRIP.leg1.arrival}–{REAL_TRIP.leg2.departure}) → {REAL_TRIP.leg2.to} ({REAL_TRIP.leg2.arrival} ET).
            </p>
          </article>
        </div>
      </section>

      {/* 5. CLOSER LOOK */}
      <section className="tfl-closer" id="closer-look" aria-labelledby="tfl-closer-title">
        <div className="tfl-closer-inner">
          <div className="tfl-section-head" style={{ width: '100%' }}>
            <div>
              <p className="tfl-eyebrow">Closer look</p>
              <h2 id="tfl-closer-title">Built for clarity.</h2>
            </div>
          </div>

          <div className="tfl-closer-layout">
            <div
              className="tfl-closer-list"
              role="tablist"
              aria-label="Inspect TransitFlow interface details"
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
                  className="tfl-closer-btn"
                  onClick={() => setCloserIdx(idx)}
                >
                  <strong>{item.label}</strong>
                  <span>{item.summary}</span>
                </button>
              ))}
            </div>

            <div className="tfl-closer-stage" role="tabpanel" aria-live="polite">
              <img
                src="/launch/transitflow/live-workspace-2x.webp"
                alt="Zoomed inspection of the live TransitFlow dark-mode interface."
                className="tfl-closer-img"
                style={closerImgStyle}
                loading="lazy"
              />
              <div className="tfl-closer-caption">
                <span>{closer.summary}</span>
                <small>{closer.callout}</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SUMMARY BENTO GRID */}
      <section className="tfl-bento" aria-labelledby="tfl-bento-title">
        <div className="tfl-bento-inner">
          <div className="tfl-section-head" style={{ width: '100%' }}>
            <div>
              <p className="tfl-eyebrow">At a glance</p>
              <h2 id="tfl-bento-title">Grounded in real transit data.</h2>
            </div>
          </div>

          <div className="tfl-bento-grid">
            <article className="tfl-tile tfl-tile--wide">
              <div className="tfl-tile-value tfl-tile-value--accent">296 stops</div>
              <div>
                <h3>Published Blacksburg Transit GTFS</h3>
                <p>Active feed window 2026-11-16 through 2027-04-30 with stable stop IDs.</p>
              </div>
            </article>

            <article className="tfl-tile">
              <div className="tfl-tile-value">24</div>
              <div>
                <h3>Routes</h3>
                <p>Real road-hugging shapes rendered over OpenStreetMap terrain.</p>
              </div>
            </article>

            <article className="tfl-tile">
              <div className="tfl-tile-value">0 or 1</div>
              <div>
                <h3>Transfer options</h3>
                <p>Direct trips and single same-stop transfers with visible wait times.</p>
              </div>
            </article>

            <article className="tfl-tile">
              <div className="tfl-tile-value">ET</div>
              <div>
                <h3>Service calendar</h3>
                <p>Strict weekday and break validation in America/New_York.</p>
              </div>
            </article>

            <article className="tfl-tile">
              <div className="tfl-tile-value tfl-tile-value--accent">Honest</div>
              <div>
                <h3>Scheduled only</h3>
                <p>Never implies live bus GPS, delay predictions, or fake ETAs.</p>
              </div>
            </article>

            <article className="tfl-tile tfl-tile--wide">
              <div className="tfl-tile-value">Outage fallback</div>
              <div>
                <h3>Explicit sample scenario</h3>
                <p>If Blacksburg’s GTFS feed cannot load, a clearly labeled synthetic demo keeps workflows testable.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 7. HANDOFF */}
      <section className="tfl-handoff" id="experience-the-app" aria-labelledby="tfl-handoff-title">
        <div className="tfl-glow tfl-handoff-glow" aria-hidden="true" />
        <div className="tfl-handoff-inner">
          <div className="tfl-device tfl-handoff-device">
            <div className="tfl-device-bezel">
              <img
                src="/launch/transitflow/live-workspace-2x.webp"
                width={2880}
                height={1800}
                alt="TransitFlow ready to launch in your browser."
                loading="lazy"
              />
              <div className="tfl-device-glint" aria-hidden="true" />
            </div>
          </div>
          <h2 id="tfl-handoff-title">Plan your next trip across Blacksburg.</h2>
          <Link href="/lab/transitflow" className="tfl-handoff-cta">
            Open TransitFlow <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      {/* 8. DESIGN NOTES */}
      <section className="tfl-notes" id="design-notes" aria-labelledby="tfl-notes-title">
        <div className="tfl-notes-inner">
          <p className="tfl-eyebrow">Design notes</p>
          <h2 id="tfl-notes-title" style={{ margin: 0, fontSize: 'clamp(28px, 3vw, 40px)', letterSpacing: '-0.03em' }}>
            Reasoning and boundaries.
          </h2>
          <div className="tfl-notes-grid">
            <div className="tfl-notes-col">
              <h3>Problem</h3>
              <p>
                Bus riders in Blacksburg juggle opposite-side stops with nearly identical names,
                separate route PDFs, and transfer waits that are easy to miss when timetables blur with live tracking.
              </p>
            </div>
            <div className="tfl-notes-col">
              <h3>Key decisions</h3>
              <ul>
                <li>Lead with From/To stop ID search instead of dumping 24 corridors upfront.</li>
                <li>Anchor every selected itinerary directly to published GTFS geometry on the map.</li>
                <li>Label every departure as scheduled in ET with an explicit outage demo fallback.</li>
              </ul>
            </div>
            <div className="tfl-notes-col">
              <h3>Honest limitations</h3>
              <ul>
                <li>No live vehicle GPS, real-time alerts, or arrival delay predictions.</li>
                <li>No walking-distance transfers between separate stops yet.</li>
                <li>Independent build without completed external usability studies.</li>
              </ul>
            </div>
          </div>

          <div className="tfl-notes-meta">
            <span>Role: Product design, IA, frontend &amp; GTFS API · Next.js, TypeScript, Leaflet, OpenStreetMap</span>
            <div className="tfl-notes-links">
              <Link href="/mobile/transitflow">Explore mobile concept</Link>
              <Link href="/projects/clarity-ai">Next: Clarity AI →</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
