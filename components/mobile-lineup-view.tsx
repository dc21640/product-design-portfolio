'use client';

import '@/app/mobile-launch.css';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from '@/components/icons';
import { LaunchPhoneFrame } from '@/components/launch-phone-frame';
import { rollScreens } from '@/components/roll-screens';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';

const REVEALS = [
  {
    slug: 'clarity-ai',
    name: 'Clarity AI',
    line: 'Inline citations lifted cleanly for one hand.',
    meta: 'Mobile adaptation concept · Web app at /lab/clarity-ai',
    accent: '#7ab8f5',
    glow: 'rgba(122, 184, 245, 0.28)',
    onAccent: '#061220',
    theme: 'dark' as const,
    screen: clarityMobileScreens[3],
    href: '/mobile/clarity-ai',
    flip: true,
  },
  {
    slug: 'transitflow',
    name: 'TransitFlow',
    line: 'Bottom-sheet trips across Blacksburg.',
    meta: 'Concept mockups (synthetic sample timetable) · Published GTFS at /lab/transitflow',
    accent: '#52c4a0',
    glow: 'rgba(82, 196, 160, 0.28)',
    onAccent: '#061511',
    theme: 'transit' as const,
    screen: transitMobileScreens[0],
    href: '/mobile/transitflow',
    flip: false,
  },
  {
    slug: 'muse',
    name: 'Muse',
    line: 'Calm discovery to touch-first moodboards.',
    meta: 'Mobile adaptation concept · Web studio at /lab/muse',
    accent: '#d9a47a',
    glow: 'rgba(217, 164, 122, 0.28)',
    onAccent: '#1c1006',
    theme: 'warm' as const,
    screen: museMobileScreens[4],
    href: '/mobile/muse',
    flip: true,
  },
  {
    slug: 'exposure',
    name: 'Exposure',
    line: 'Edge-to-edge darkroom culling and proofing.',
    meta: 'Mobile adaptation concept · Web app at /lab/exposure',
    accent: '#e8c594',
    glow: 'rgba(232, 197, 148, 0.28)',
    onAccent: '#1c1506',
    theme: 'exposure' as const,
    screen: exposureMobileScreens[1],
    href: '/mobile/exposure',
    flip: false,
  },
];

const ALL_FIVE = [
  { name: 'ROLL.', sub: 'Shared albums', href: '/mobile/roll', theme: 'roll' as const, screen: rollScreens[1] },
  { name: 'Clarity AI', sub: 'Evidence search', href: '/mobile/clarity-ai', theme: 'dark' as const, screen: clarityMobileScreens[3] },
  { name: 'TransitFlow', sub: 'Blacksburg trips', href: '/mobile/transitflow', theme: 'transit' as const, screen: transitMobileScreens[0] },
  { name: 'Muse', sub: 'Visual studio', href: '/mobile/muse', theme: 'warm' as const, screen: museMobileScreens[0] },
  { name: 'Exposure', sub: 'Photo review', href: '/mobile/exposure', theme: 'exposure' as const, screen: exposureMobileScreens[1] },
];

export function MobileLineupView() {
  return (
    <main id="main" tabIndex={-1} className="ml-lineup-page">
      {/* 1. Headline ROLL unveiling */}
      <section className="ml-lineup-hero" aria-labelledby="ml-lineup-title">
        <div className="ml-glow" style={{ width: 660, height: 660, top: '50%', right: -40, transform: 'translateY(-50%)' }} aria-hidden="true" />
        <div className="ml-hero-copy">
          <p className="ml-eyebrow">Mobile product concepts</p>
          <h1 id="ml-lineup-title">ROLL.</h1>
          <p className="ml-hero-lead">Every perspective. One shared memory.</p>
          <span className="ml-lineup-meta">
            Independent mobile concept · plus four native adaptations below
          </span>
          <Link href="/mobile/roll" className="ml-lineup-explore">
            Explore <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="ml-hero-phone-wrap">
          <LaunchPhoneFrame theme="roll" className="ml-hero-phone" ariaLabel="ROLL Welcome concept screen">
            {rollScreens[0].render()}
          </LaunchPhoneFrame>
        </div>
      </section>

      {/* 2. One full-screen reveal per remaining concept */}
      {REVEALS.map((item) => {
        const style = {
          '--ml-accent': item.accent,
          '--ml-accent-glow': item.glow,
          '--ml-on-accent': item.onAccent,
        } as CSSProperties;
        return (
          <section
            key={item.slug}
            id={item.slug}
            className={`ml-lineup-reveal ${item.flip ? 'is-flipped' : ''}`}
            style={style}
            aria-labelledby={`lineup-${item.slug}`}
          >
            <div
              className="ml-glow"
              style={{
                width: 620,
                height: 620,
                top: '50%',
                ...(item.flip ? { left: -60 } : { right: -60 }),
                transform: 'translateY(-50%)',
              }}
              aria-hidden="true"
            />
            <div className="ml-lineup-reveal-inner">
              <div className="ml-lineup-reveal-copy">
                <p className="ml-eyebrow">Mobile concept</p>
                <h2 id={`lineup-${item.slug}`}>{item.name}</h2>
                <p>{item.line}</p>
                <span className="ml-lineup-meta">{item.meta}</span>
                <Link href={item.href} className="ml-lineup-explore">
                  Explore <ArrowUpRight size={16} />
                </Link>
              </div>
              <div className="ml-lineup-reveal-device">
                <LaunchPhoneFrame
                  theme={item.theme}
                  className="ml-hero-phone"
                  ariaLabel={`${item.name} mobile concept preview`}
                >
                  {item.screen.render()}
                </LaunchPhoneFrame>
              </div>
            </div>
          </section>
        );
      })}

      {/* 3. All five phones side by side */}
      <section className="ml-lineup-five" aria-labelledby="ml-five-title">
        <div className="ml-lineup-five-head">
          <p className="ml-eyebrow">The lineup</p>
          <h2 id="ml-five-title" className="ml-section-title">
            Five concepts. One studio.
          </h2>
          <p className="ml-closing-note">
            Every screen above is a high-fidelity mobile concept. Working web versions of all five products live under{' '}
            <code>/lab/*</code>.
          </p>
        </div>

        <div className="ml-lineup-five-row">
          {ALL_FIVE.map((p) => (
            <Link key={p.href} href={p.href} className="ml-five-slot">
              <LaunchPhoneFrame theme={p.theme} ariaLabel={`${p.name} mobile concept`}>
                {p.screen.render()}
              </LaunchPhoneFrame>
              <strong>{p.name}</strong>
              <small>{p.sub}</small>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
