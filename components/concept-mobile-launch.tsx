'use client';

import '@/app/mobile-launch.css';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from '@/components/icons';
import { LaunchPhoneFrame } from '@/components/launch-phone-frame';
import type { ConceptScreenDef, ScreenTheme } from '@/components/mobile-frame';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';

export type AdaptationSlug = 'clarity-ai' | 'transitflow' | 'muse' | 'exposure';

type Beat = { title: string; note: string };
type CloserItem = { id: string; label: string; summary: string; screenIdx: number; origin: string; scale: number };

type LaunchCfg = {
  slug: AdaptationSlug;
  name: string;
  tagline: string;
  conceptBadge: string;
  theme: ScreenTheme;
  accent: string;
  accentGlow: string;
  onAccent: string;
  heroScreenIdx: number;
  beats: [Beat, Beat, Beat, Beat];
  mobileSeqIndices: [number, number, number];
  closerTitle: string;
  closerItems: [CloserItem, CloserItem, CloserItem];
  whyTitle: string;
  whyStatement: string;
  honestNote: string;
  webHref: string;
  webLabel: string;
  caseHref: string;
  nextHref: string;
  nextLabel: string;
  screens: ConceptScreenDef[];
};

const CONFIGS: Record<AdaptationSlug, LaunchCfg> = {
  'clarity-ai': {
    slug: 'clarity-ai',
    name: 'Clarity AI',
    tagline: 'Inline citations lifted cleanly for one hand.',
    conceptBadge: 'Mobile adaptation concept · web app runs at /lab/clarity-ai',
    theme: 'dark',
    accent: '#7ab8f5',
    accentGlow: 'rgba(122, 184, 245, 0.34)',
    onAccent: '#061220',
    heroScreenIdx: 0,
    beats: [
      { title: 'Start with evidence results', note: 'Quoted passages stay separate from AI synthesis' },
      { title: 'Highlight lifts off the answer', note: 'The matched [S1] sentence separates visually' },
      { title: 'Expands to full-screen citation', note: 'Read the exact sentence inside its source context' },
      { title: 'Return without losing your place', note: 'Navigate across citations with one thumb' },
    ],
    mobileSeqIndices: [2, 3, 5],
    closerTitle: 'Built to verify on the move.',
    closerItems: [
      {
        id: 'mode',
        label: 'Honest mode label',
        summary: 'States plainly when results come from deterministic evidence search rather than a model.',
        screenIdx: 0,
        origin: '50% 42%',
        scale: 1.4,
      },
      {
        id: 'excerpt',
        label: 'Highlighted [S1] passage',
        summary: 'Keeps the supporting sentence lit in context inside a full-screen citation sheet.',
        screenIdx: 3,
        origin: '50% 44%',
        scale: 1.46,
      },
      {
        id: 'compare',
        label: 'Stacked source compare',
        summary: 'Aligns matching excerpts vertically so phone readers never pan sideways.',
        screenIdx: 4,
        origin: '50% 48%',
        scale: 1.4,
      },
    ],
    whyTitle: 'Why it changes on mobile',
    whyStatement:
      'On a phone, three-column split panes collapse into sequential focus—lifting the exact sentence you want to check straight into full screen.',
    honestNote:
      'Proposed native mobile adaptation — not a shipped iOS or Android app. The working web app with local evidence search runs at /lab/clarity-ai.',
    webHref: '/lab/clarity-ai',
    webLabel: 'Open Clarity AI web app',
    caseHref: '/projects/clarity-ai',
    nextHref: '/mobile/transitflow',
    nextLabel: 'Next: TransitFlow →',
    screens: clarityMobileScreens,
  },

  transitflow: {
    slug: 'transitflow',
    name: 'TransitFlow',
    tagline: 'Bottom-sheet trips across Blacksburg.',
    conceptBadge: 'Concept mockups (synthetic sample timetable) · published GTFS at /lab/transitflow',
    theme: 'transit',
    accent: '#52c4a0',
    accentGlow: 'rgba(82, 196, 160, 0.34)',
    onAccent: '#061511',
    heroScreenIdx: 0,
    beats: [
      { title: 'Start map-first', note: 'Dark Blacksburg schematic stays visible behind the controls' },
      { title: 'The bottom sheet rises', note: 'From/To controls glide smoothly to thumb height' },
      { title: 'The route draws across the map', note: 'Clipped legs connect emerald origin, amber transfer, coral arrival' },
      { title: 'Inspect the transfer wait', note: 'Every connection shows its exact scheduled wait time' },
    ],
    mobileSeqIndices: [0, 3, 4],
    closerTitle: 'Designed for walking to the stop.',
    closerItems: [
      {
        id: 'sheet',
        label: 'Thumb-reachable sheet',
        summary: 'Keeps From/To and scheduled departure options right at the bottom of the screen.',
        screenIdx: 0,
        origin: '50% 82%',
        scale: 1.44,
      },
      {
        id: 'results',
        label: 'Clear transfer wait pill',
        summary: 'Highlights route codes, total minutes, and exact same-stop wait time before boarding.',
        screenIdx: 2,
        origin: '50% 38%',
        scale: 1.44,
      },
      {
        id: 'timeline',
        label: 'Step-by-step legs',
        summary: 'Separates boarding, intermediate stops, same-stop wait, and arrival cleanly.',
        screenIdx: 4,
        origin: '50% 48%',
        scale: 1.4,
      },
    ],
    whyTitle: 'Why it changes on mobile',
    whyStatement:
      'You check a bus while walking—so the map stays anchored upfront while routes and transfer times slide up under one thumb.',
    honestNote:
      'These mobile screens are illustrative concept mockups showing the synthetic sample timetable (Sample origin → Sample north stop). The working web app at /lab/transitflow uses Blacksburg Transit’s real published GTFS schedules (no public live GPS feed).',
    webHref: '/lab/transitflow',
    webLabel: 'Open TransitFlow web app',
    caseHref: '/projects/transitflow',
    nextHref: '/mobile/muse',
    nextLabel: 'Next: Muse →',
    screens: transitMobileScreens,
  },

  muse: {
    slug: 'muse',
    name: 'Muse',
    tagline: 'Calm discovery to touch-first moodboards.',
    conceptBadge: 'Mobile adaptation concept · web studio runs at /lab/muse',
    theme: 'warm',
    accent: '#d9a47a',
    accentGlow: 'rgba(217, 164, 122, 0.34)',
    onAccent: '#1c1006',
    heroScreenIdx: 0,
    beats: [
      { title: 'Browse uncropped references', note: 'Warm paper gallery keeps photography intact' },
      { title: 'Images leave the gallery', note: 'Selected posters and shots float free of the grid' },
      { title: 'Settle into a studio board', note: 'References arrange cleanly onto Quiet structures' },
      { title: 'Ready to export anywhere', note: 'PNG composition and JSON backup stay one tap away' },
    ],
    mobileSeqIndices: [0, 4, 5],
    closerTitle: 'Tactile chrome that stays quiet.',
    closerItems: [
      {
        id: 'discover',
        label: 'Clean discovery grid',
        summary: 'Filters sit cleanly at the top so photography and posters dominate every scroll.',
        screenIdx: 0,
        origin: '50% 44%',
        scale: 1.4,
      },
      {
        id: 'studio',
        label: 'Contextual bottom bar',
        summary: 'Note, Resize, and Undo appear only when needed — never permanent desktop sidebars.',
        screenIdx: 4,
        origin: '50% 82%',
        scale: 1.42,
      },
      {
        id: 'export',
        label: 'Two-option export sheet',
        summary: 'Export crisp PNG or editable JSON locally with zero cloud upload clutter.',
        screenIdx: 5,
        origin: '50% 72%',
        scale: 1.42,
      },
    ],
    whyTitle: 'Why it changes on mobile',
    whyStatement:
      'Inspiration strikes away from a desk—replacing desktop sidebars with tactile bottom sheets keeps photography front and center.',
    honestNote:
      'Proposed native mobile concept — not a shipped iOS or Android app. The interactive web studio with local autosave and PNG/JSON export runs at /lab/muse.',
    webHref: '/lab/muse',
    webLabel: 'Open Muse web studio',
    caseHref: '/projects/muse',
    nextHref: '/mobile/exposure',
    nextLabel: 'Next: Exposure →',
    screens: museMobileScreens,
  },

  exposure: {
    slug: 'exposure',
    name: 'Exposure',
    tagline: 'Edge-to-edge darkroom culling and proofing.',
    conceptBadge: 'Mobile adaptation concept · web app runs at /lab/exposure',
    theme: 'exposure',
    accent: '#e8c594',
    accentGlow: 'rgba(232, 197, 148, 0.34)',
    onAccent: '#1c1506',
    heroScreenIdx: 0,
    beats: [
      { title: 'Swipe through the contact sheet', note: 'Move quickly across uncropped street frames' },
      { title: 'Pause on the standout shot', note: 'Full-frame focus highlights composition and light' },
      { title: 'Pick the keeper', note: 'One thumb marks the frame selected without clutter' },
      { title: 'Fills the screen edge-to-edge', note: 'Pure darkroom view ready for proofing and ZIP export' },
    ],
    mobileSeqIndices: [0, 1, 5],
    closerTitle: 'Every frame, uncropped.',
    closerItems: [
      {
        id: 'grid',
        label: 'Quiet dark contact sheet',
        summary: 'Favorites and approved filters sit calmly above edge-preserving thumbnails.',
        screenIdx: 0,
        origin: '50% 38%',
        scale: 1.4,
      },
      {
        id: 'review',
        label: 'Thumb Pick & Reject pills',
        summary: 'Replaces keyboard shortcuts with clear, reachable rating and selection buttons.',
        screenIdx: 1,
        origin: '50% 82%',
        scale: 1.44,
      },
      {
        id: 'proofing',
        label: 'Local client proofing',
        summary: 'Keeps client approval simulation clearly separate from internal star ratings.',
        screenIdx: 3,
        origin: '50% 72%',
        scale: 1.42,
      },
    ],
    whyTitle: 'Why it changes on mobile',
    whyStatement:
      'Reviewing between shoots trades keyboard culling for edge-to-edge swiping, stacked A/B frames, and one-thumb picks.',
    honestNote:
      'Proposed native mobile concept — not a shipped iOS or Android app. The working web app with real IndexedDB import, proofing simulation, and exact-byte ZIP export runs at /lab/exposure.',
    webHref: '/lab/exposure',
    webLabel: 'Open Exposure web app',
    caseHref: '/projects/exposure',
    nextHref: '/mobile',
    nextLabel: 'All 5 mobile concepts →',
    screens: exposureMobileScreens,
  },
};

export function ConceptMobileLaunch({ slug }: { slug: AdaptationSlug }) {
  const cfg = CONFIGS[slug];
  const pageRef = useRef<HTMLElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const heroPhoneWrapRef = useRef<HTMLDivElement>(null);
  const heroGlowRef = useRef<HTMLDivElement>(null);

  const seqTrackRef = useRef<HTMLDivElement>(null);
  const seqProgressRef = useRef<HTMLDivElement>(null);
  const protoRef = useRef<HTMLDivElement>(null);

  // Clarity refs
  const clBaseRef = useRef<HTMLDivElement>(null);
  const clLiftRef = useRef<HTMLDivElement>(null);
  const clFullRef = useRef<HTMLDivElement>(null);

  // TransitFlow refs
  const tfSheetRef = useRef<HTMLDivElement>(null);
  const tfLeg1Ref = useRef<SVGPathElement>(null);
  const tfLeg2Ref = useRef<SVGPathElement>(null);
  const tfPinsRef = useRef<SVGGElement>(null);

  // Muse refs
  const muGalleryRef = useRef<HTMLDivElement>(null);
  const muStudioRef = useRef<HTMLDivElement>(null);
  const muTileRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Exposure refs
  const exStripRef = useRef<HTMLDivElement>(null);
  const exPickRef = useRef<HTMLDivElement>(null);
  const exFillRef = useRef<HTMLDivElement>(null);

  const [beatIndex, setBeatIndex] = useState(0);
  const [closerIdx, setCloserIdx] = useState(0);
  const [protoIdx, setProtoIdx] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
        // 1. Hero rise + turn to face visitor
        if (heroTrackRef.current && heroPhoneWrapRef.current) {
          gsap.set(heroPhoneWrapRef.current, { y: 110, rotateY: slug === 'muse' || slug === 'transitflow' ? 24 : -24, rotateX: 12, scale: 0.9 });
          gsap.timeline({
            scrollTrigger: { trigger: heroTrackRef.current, start: 'top 118px', end: 'bottom bottom', scrub: 0.35 },
          })
            .to(heroPhoneWrapRef.current, { y: 0, rotateY: 0, rotateX: 0, scale: 0.96, ease: 'power2.out', duration: 0.85 }, 0)
            .to(heroGlowRef.current, { scale: 1.16, opacity: 0.95, ease: 'none', duration: 0.85 }, 0);
        }

        // 2. Signature pinned continuous sequence
        if (seqTrackRef.current) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: seqTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
              onUpdate: (self) => {
                const p = self.progress;
                const next = p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.8 ? 2 : 3;
                setBeatIndex((prev) => (prev === next ? prev : next));
              },
            },
          });
          gsap.set(seqProgressRef.current, { scaleX: 0 });
          tl.to(seqProgressRef.current, { scaleX: 1, ease: 'none', duration: 1 }, 0);

          if (slug === 'clarity-ai' && clBaseRef.current && clLiftRef.current && clFullRef.current) {
            gsap.set(clBaseRef.current, { opacity: 1, scale: 1 });
            gsap.set(clLiftRef.current, { opacity: 0, y: 0, scale: 0.96 });
            gsap.set(clFullRef.current, { opacity: 0, scale: 0.95 });
            tl.to(clLiftRef.current, { opacity: 1, y: -42, scale: 1.06, ease: 'power2.out', duration: 0.24 }, 0.2)
              .to(clBaseRef.current, { opacity: 0.18, scale: 0.94, ease: 'power2.inOut', duration: 0.22 }, 0.34)
              .to(clLiftRef.current, { opacity: 0, scale: 1.14, y: -80, ease: 'power2.inOut', duration: 0.16 }, 0.54)
              .to(clFullRef.current, { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.2 }, 0.56);
          }

          if (slug === 'transitflow' && tfSheetRef.current && tfLeg1Ref.current && tfLeg2Ref.current) {
            const l1 = tfLeg1Ref.current.getTotalLength();
            const l2 = tfLeg2Ref.current.getTotalLength();
            gsap.set(tfSheetRef.current, { yPercent: 68, opacity: 0.92 });
            gsap.set(tfLeg1Ref.current, { strokeDasharray: l1, strokeDashoffset: l1 });
            gsap.set(tfLeg2Ref.current, { strokeDasharray: l2, strokeDashoffset: l2 });
            gsap.set(tfPinsRef.current, { opacity: 0, scale: 0.7, transformOrigin: 'center center' });
            tl.to(tfSheetRef.current, { yPercent: 0, opacity: 1, ease: 'power2.out', duration: 0.28 }, 0.14)
              .to(tfLeg1Ref.current, { strokeDashoffset: 0, ease: 'none', duration: 0.24 }, 0.36)
              .to(tfLeg2Ref.current, { strokeDashoffset: 0, ease: 'none', duration: 0.2 }, 0.58)
              .to(tfPinsRef.current, { opacity: 1, scale: 1, ease: 'back.out(1.6)', duration: 0.14 }, 0.76);
          }

          if (slug === 'muse' && muGalleryRef.current && muStudioRef.current) {
            gsap.set(muGalleryRef.current, { opacity: 1, scale: 1 });
            gsap.set(muStudioRef.current, { opacity: 0, scale: 0.96 });
            const starts = [
              { x: -250, y: -150, rot: -10 },
              { x: 240, y: -120, rot: 9 },
              { x: -210, y: 140, rot: 8 },
            ];
            muTileRefs.current.forEach((el, i) => {
              if (!el) return;
              gsap.set(el, { x: starts[i].x, y: starts[i].y, rotation: starts[i].rot, opacity: 0, scale: 0.86 });
              tl.to(el, { opacity: 1, scale: 1, duration: 0.1, ease: 'power2.out' }, 0.18 + i * 0.04)
                .to(el, { x: 0, y: 0, rotation: 0, scale: 0.34, opacity: 0, duration: 0.28, ease: 'power2.inOut' }, 0.28 + i * 0.04);
            });
            tl.to(muGalleryRef.current, { opacity: 0, scale: 0.94, ease: 'power2.inOut', duration: 0.18 }, 0.42)
              .to(muStudioRef.current, { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.22 }, 0.48);
          }

          if (slug === 'exposure' && exStripRef.current && exPickRef.current && exFillRef.current) {
            gsap.set(exStripRef.current, { x: 18 });
            gsap.set(exPickRef.current, { opacity: 0, scale: 0.8, y: 12 });
            gsap.set(exFillRef.current, { opacity: 0, scale: 0.82 });
            tl.to(exStripRef.current, { x: -248, ease: 'none', duration: 0.48 }, 0.04)
              .to(exPickRef.current, { opacity: 1, scale: 1, y: 0, ease: 'back.out(1.6)', duration: 0.12 }, 0.5)
              .to(exFillRef.current, { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.24 }, 0.64)
              .to(exPickRef.current, { opacity: 0.95, duration: 0.12 }, 0.8);
          }
        }
      });
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [slug]);

  const themeVars = {
    '--ml-accent': cfg.accent,
    '--ml-accent-glow': cfg.accentGlow,
    '--ml-on-accent': cfg.onAccent,
  } as CSSProperties;

  const closer = cfg.closerItems[closerIdx];
  const activeProto = cfg.screens[protoIdx] ?? cfg.screens[0];

  function jumpToPrototype(idx: number) {
    setProtoIdx(idx);
    protoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <main id="main" tabIndex={-1} className="ml-page" style={themeVars} ref={pageRef}>
      {/* Slim sticky bar */}
      <div className="ml-bar" role="region" aria-label={`${cfg.name} mobile concept navigation`}>
        <div className="ml-bar-inner">
          <Link href="/mobile" className="ml-bar-brand">
            <span className="ml-bar-dot" aria-hidden="true" />
            {cfg.name}
          </Link>
          <nav className="ml-bar-links" aria-label={`${cfg.name} sections`}>
            <a href="#sequence">Sequence</a>
            <a href="#closer-look">Closer look</a>
            <a href="#all-screens">All 6 screens</a>
            <a href="#why-mobile">Why mobile</a>
          </nav>
          <Link href={cfg.webHref} className="ml-bar-cta">
            Try web app <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* 1. HERO: Phone rises and turns */}
      <div className="ml-hero-track" ref={heroTrackRef}>
        <section className="ml-hero-sticky" aria-labelledby={`ml-title-${slug}`}>
          <div className="ml-glow ml-hero-glow" ref={heroGlowRef} aria-hidden="true" />
          <div className="ml-hero-copy">
            <p className="ml-eyebrow">Mobile product concept</p>
            <h1 id={`ml-title-${slug}`} style={{ fontSize: 'clamp(48px, 7.6vw, 112px)' }}>
              {cfg.name}
            </h1>
            <p className="ml-hero-lead">{cfg.tagline}</p>
            <span className="ml-hero-concept">{cfg.conceptBadge}</span>
          </div>

          <div className="ml-hero-phone-wrap" ref={heroPhoneWrapRef}>
            <LaunchPhoneFrame
              theme={cfg.theme}
              className="ml-hero-phone"
              ariaLabel={`${cfg.name} mobile concept hero screen`}
            >
              {cfg.screens[cfg.heroScreenIdx].render()}
            </LaunchPhoneFrame>
          </div>
          <span className="ml-scroll-cue" aria-hidden="true">Scroll to turn &amp; explore ↓</span>
        </section>
      </div>

      {/* 2. PINNED SIGNATURE SEQUENCE */}
      <div className="ml-seq-track" id="sequence" ref={seqTrackRef}>
        <section className="ml-seq-sticky" aria-label={`${cfg.name} signature mobile sequence`}>
          <div className="ml-glow ml-seq-glow" aria-hidden="true" />
          <div className="ml-seq-head">
            <div className="ml-seq-beat" aria-live="polite">
              <strong>{cfg.beats[beatIndex].title}</strong>
              <span>{cfg.beats[beatIndex].note}</span>
            </div>
            <div className="ml-seq-progress" aria-hidden="true">
              <div className="ml-seq-progress-fill" ref={seqProgressRef} />
            </div>
          </div>

          <div className="ml-seq-stage">
            {slug === 'muse' &&
              [
                { src: '/demo-media/poster-02.jpg', label: 'Poster' },
                { src: '/demo-media/poster-04.jpg', label: 'Matter' },
                { src: '/editorial/street-1.jpg', label: 'Light' },
              ].map((tile, idx) => (
                <div
                  key={tile.label}
                  className="ml-muse-tile"
                  aria-hidden="true"
                  ref={(el) => {
                    muTileRefs.current[idx] = el;
                  }}
                >
                  <img src={tile.src} alt="" />
                </div>
              ))}

            <LaunchPhoneFrame
              theme={cfg.theme}
              className="ml-seq-phone"
              ariaLabel={`${cfg.name} sequence: ${cfg.beats[beatIndex].title}`}
            >
              {slug === 'clarity-ai' && (
                <>
                  <div className="ml-layer" ref={clBaseRef}>
                    {clarityMobileScreens[2].render()}
                  </div>
                  <div className="ml-lift-card" ref={clLiftRef} aria-hidden="true">
                    <mark style={{ background: '#3e351f', color: '#f8f0d8', padding: '1px 3px', borderRadius: 2 }}>
                      “Verification was difficult: a student described switching between three tabs while verifying information.”
                    </mark>
                    <div style={{ marginTop: 6, fontSize: 9, color: '#7ab8f5', fontWeight: 600 }}>[S1] Lifting into citation view…</div>
                  </div>
                  <div className="ml-layer" ref={clFullRef}>
                    {clarityMobileScreens[3].render()}
                  </div>
                </>
              )}

              {slug === 'transitflow' && (
                <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', background: '#171b22' }}>
                  <svg viewBox="0 0 260 440" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
                    <rect width="260" height="440" fill="#171b22" />
                    <path d="M0 110 L260 135 M65 0 L95 440 M185 0 L150 440 M0 270 L260 235" stroke="#262c38" strokeWidth="2" />
                    <path ref={tfLeg1Ref} d="M62 290 Q120 220 132 162" stroke="#226699" strokeWidth="7" fill="none" strokeLinecap="round" />
                    <path ref={tfLeg2Ref} d="M132 162 Q155 110 198 76" stroke="#b04400" strokeWidth="7" fill="none" strokeLinecap="round" />
                    <g ref={tfPinsRef}>
                      <circle cx="62" cy="290" r="8" fill="#2ea085" stroke="#fff" strokeWidth="2.5" />
                      <circle cx="132" cy="162" r="9" fill="#f2c14e" stroke="#111316" strokeWidth="2.5" />
                      <circle cx="198" cy="76" r="8" fill="#d96b62" stroke="#fff" strokeWidth="2.5" />
                    </g>
                  </svg>
                  <div style={{ position: 'relative', padding: '12px 14px' }}>
                    <span className="ms-pill" style={{ background: 'rgba(17,19,22,0.88)' }}>
                      Sample concept · not live
                    </span>
                  </div>
                  <div className="ml-sheet-rise" ref={tfSheetRef}>
                    <div className="ml-sheet-handle" />
                    <strong style={{ fontSize: 13 }}>Sample origin → North stop</strong>
                    <div style={{ fontSize: 17, fontWeight: 700, color: '#f7f7f5' }}>09:00 → 09:42</div>
                    <span style={{ fontSize: 10, color: '#a6a6ab' }}>HWA → HWB · 7 min transfer wait · sample</span>
                  </div>
                </div>
              )}

              {slug === 'muse' && (
                <>
                  <div className="ml-layer" ref={muGalleryRef}>
                    {museMobileScreens[0].render()}
                  </div>
                  <div className="ml-layer" ref={muStudioRef}>
                    {museMobileScreens[4].render()}
                  </div>
                </>
              )}

              {slug === 'exposure' && (
                <div style={{ position: 'relative', flex: 1, background: '#090a0b', overflow: 'hidden' }}>
                  <div className="ml-exp-strip" ref={exStripRef}>
                    {['street-1.jpg', 'street-2.jpg', 'street-5.jpg'].map((img) => (
                      <div key={img} className="ml-exp-frame">
                        <img src={`/editorial/${img}`} alt="" />
                      </div>
                    ))}
                  </div>
                  <div className="ml-exp-hero-zoom" ref={exFillRef}>
                    <img src="/editorial/street-2.jpg" alt="" />
                  </div>
                  <div className="ml-exp-pick-badge" ref={exPickRef}>
                    ♥ PICKED · 5★
                  </div>
                </div>
              )}
            </LaunchPhoneFrame>
          </div>
        </section>
      </div>

      {/* Mobile & Reduced-Motion Static Sequence */}
      <section className="ml-mobile-seq" aria-label={`${cfg.name} concept sequence`}>
        <p className="ml-eyebrow">The sequence</p>
        <h2 className="ml-section-title" style={{ fontSize: 'clamp(30px, 7vw, 44px)' }}>
          {cfg.name} in motion.
        </h2>
        <div className="ml-mobile-seq-list">
          {cfg.mobileSeqIndices.map((sIdx, i) => (
            <article key={cfg.screens[sIdx].id} className="ml-mobile-seq-card">
              <p className="ml-eyebrow" style={{ margin: 0 }}>{cfg.beats[i].title}</p>
              <LaunchPhoneFrame theme={cfg.theme} ariaLabel={cfg.screens[sIdx].title}>
                {cfg.screens[sIdx].render()}
              </LaunchPhoneFrame>
            </article>
          ))}
        </div>
      </section>

      {/* 3. CLOSER LOOK */}
      <section className="ml-closer" id="closer-look" aria-labelledby={`ml-closer-${slug}`}>
        <div className="ml-closer-inner">
          <div>
            <p className="ml-eyebrow">Closer look</p>
            <h2 id={`ml-closer-${slug}`} className="ml-section-title">
              {cfg.closerTitle}
            </h2>
            <div
              className="ml-closer-list"
              role="tablist"
              aria-label={`Inspect ${cfg.name} mobile details`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + 1) % cfg.closerItems.length);
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + cfg.closerItems.length - 1) % cfg.closerItems.length);
                }
              }}
            >
              {cfg.closerItems.map((item, idx) => (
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
            <LaunchPhoneFrame theme={cfg.theme} className="ml-hero-phone" ariaLabel={closer.label}>
              <div
                className="ml-closer-zoom"
                style={{ transformOrigin: closer.origin, transform: `scale(${closer.scale})` }}
              >
                {cfg.screens[closer.screenIdx].render()}
              </div>
            </LaunchPhoneFrame>
          </div>
        </div>
      </section>

      {/* 4. SWIPEABLE ALL-SCREENS GALLERY + TAPPABLE PROTOTYPE */}
      <section className="ml-gallery" id="all-screens" aria-labelledby={`ml-gallery-${slug}`}>
        <div className="ml-gallery-head">
          <div>
            <p className="ml-eyebrow">All 6 concept screens</p>
            <h2 id={`ml-gallery-${slug}`} className="ml-section-title">
              Swipe every screen.
            </h2>
          </div>
        </div>

        <div className="ml-rail" aria-label={`Swipeable gallery of ${cfg.screens.length} ${cfg.name} mobile screens`}>
          {cfg.screens.map((screen, idx) => (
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

        <div
          className="ml-proto-box"
          ref={protoRef}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setProtoIdx((i) => Math.min(cfg.screens.length - 1, i + 1));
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
              {cfg.screens.map((s, i) => (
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
                disabled={protoIdx === cfg.screens.length - 1}
                onClick={() => setProtoIdx((i) => i + 1)}
              >
                Next →
              </button>
              <span style={{ fontSize: 13, color: 'var(--ml-muted)', marginLeft: 4 }}>
                {protoIdx + 1} of {cfg.screens.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="ml-tap-phone"
            onClick={() => setProtoIdx((i) => (i + 1) % cfg.screens.length)}
            aria-label={`Tap phone to advance to ${cfg.screens[(protoIdx + 1) % cfg.screens.length].title}`}
          >
            <LaunchPhoneFrame theme={activeProto.theme} className="ml-hero-phone" ariaLabel={activeProto.title}>
              {activeProto.render()}
            </LaunchPhoneFrame>
            <span>Tap phone → {cfg.screens[(protoIdx + 1) % cfg.screens.length].label}</span>
          </button>
        </div>
      </section>

      {/* 5. WHY IT CHANGES ON MOBILE + WEB APP LINK */}
      <section className="ml-closing" id="why-mobile" aria-labelledby={`ml-why-${slug}`}>
        <div className="ml-closing-inner">
          <p className="ml-eyebrow" id={`ml-why-${slug}`}>
            {cfg.whyTitle}
          </p>
          <blockquote>{cfg.whyStatement}</blockquote>
          <p className="ml-closing-note">{cfg.honestNote}</p>
          <div className="ml-closing-actions">
            <Link href={cfg.webHref} className="ml-btn-primary">
              {cfg.webLabel} <ArrowUpRight size={17} />
            </Link>
            <Link href={cfg.caseHref} className="ml-btn-secondary">
              Read case study
            </Link>
            <Link href={cfg.nextHref} className="ml-btn-secondary">
              {cfg.nextLabel}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
