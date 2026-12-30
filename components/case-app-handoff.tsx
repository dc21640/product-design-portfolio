'use client';

import '@/app/case-handoff.css';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from '@/components/icons';
import { IPhoneFrame } from '@/components/mobile-frame';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';
import { rollScreens } from '@/components/roll-screens';
import type { DemoSlug } from '@/lib/demo-guides';

const handoffConfig: Record<
  DemoSlug,
  {
    accent: string;
    ctaLabel: string;
    body: string;
    note: string;
    mobileLabel: string;
    screen: (typeof clarityMobileScreens)[number];
  }
> = {
  'clarity-ai': {
    accent: '#8fb4d6',
    ctaLabel: 'Explore Clarity AI',
    body: 'Open the working research workspace, search the sample notes, and inspect any supporting citation directly beside the result.',
    note: 'Browser-local sources and saved answers. Evidence search runs without a paid AI API key.',
    mobileLabel: 'Explore the Mobile Design',
    screen: clarityMobileScreens[2],
  },
  transitflow: {
    accent: '#4ca68f',
    ctaLabel: 'Plan a Journey',
    body: 'Compare scheduled direct and one-transfer Blacksburg routes on an interactive street map grounded in published GTFS data.',
    note: 'Published schedules only — never live vehicle positions or real-time delay alerts.',
    mobileLabel: 'Explore the Mobile Design',
    screen: transitMobileScreens[0],
  },
  muse: {
    accent: '#c99f7c',
    ctaLabel: 'Create with Muse',
    body: 'Collect references from the gallery, arrange images and notes inside Studio, and export a finished PNG or editable JSON backup.',
    note: 'All boards and personal uploads remain locally inside your browser.',
    mobileLabel: 'Explore the Mobile Design',
    screen: museMobileScreens[4],
  },
  exposure: {
    accent: '#e0c18d',
    ctaLabel: 'Review with Exposure',
    body: 'Open the full-frame contact sheet, rate and pick favorites with keyboard shortcuts, try local proofing, and export original files as a ZIP.',
    note: 'Original uploads stay in IndexedDB inside this browser; proofing is a local simulation.',
    mobileLabel: 'Explore the Mobile Design',
    screen: exposureMobileScreens[1],
  },
  roll: {
    accent: '#e9a16b',
    ctaLabel: 'Open ROLL',
    body: 'Create a private local album, import real JPEG/PNG/WebP photos, switch Demo Friends, unlock Friday Night Reveal, and export an editorial recap PNG.',
    note: 'Browser-local demo only — no live multiuser accounts, invitations, or cloud sync.',
    mobileLabel: 'Explore the Mobile Design',
    screen: rollScreens[1],
  },
};

export function CaseAppHandoff({ slug }: { slug: DemoSlug }) {
  const cfg = handoffConfig[slug];
  const style = { '--ho-accent': cfg.accent } as CSSProperties;

  return (
    <section
      className="handoff-section"
      id="experience-the-app"
      aria-labelledby={`handoff-title-${slug}`}
      style={style}
    >
      <div className="shell">
        <div className="handoff-card">
          <div className="handoff-copy">
            <p className="handoff-kicker">Experience the app</p>
            <h2 id={`handoff-title-${slug}`}>Now it’s your turn.</h2>
            <p>{cfg.body}</p>
            <Link className="handoff-cta" href={`/lab/${slug}`}>
              <span>{cfg.ctaLabel}</span>
              <ArrowUpRight size={19} />
            </Link>
            <Link className="handoff-mobile-link" href={`/mobile/${slug}`}>
              {cfg.mobileLabel} <ArrowUpRight size={14} />
            </Link>
            <p className="handoff-note">{cfg.note}</p>
          </div>
          <div className="handoff-visual">
            <Link href={`/lab/${slug}`} aria-label={`${cfg.ctaLabel} live demo`}>
              <IPhoneFrame theme={cfg.screen.theme} size="compact" time={cfg.screen.time}>
                {cfg.screen.render()}
              </IPhoneFrame>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
