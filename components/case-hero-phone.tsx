'use client';

import Link from 'next/link';
import { IPhoneFrame } from '@/components/mobile-frame';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';
import type { Project } from '@/lib/site';

const heroPhoneMap: Record<Project['slug'], { screen: (typeof clarityMobileScreens)[number]; caption: string }> = {
  'clarity-ai': {
    screen: clarityMobileScreens[2],
    caption: 'Proposed mobile concept · Evidence results',
  },
  transitflow: {
    screen: transitMobileScreens[0],
    caption: 'Proposed mobile concept · Map-first home',
  },
  muse: {
    screen: museMobileScreens[0],
    caption: 'Proposed mobile concept · Discover gallery',
  },
  exposure: {
    screen: exposureMobileScreens[1],
    caption: 'Proposed mobile concept · Full-screen reviewer',
  },
};

export function CaseHeroPhone({ slug }: { slug: Project['slug'] }) {
  const entry = heroPhoneMap[slug];
  return (
    <div className="case-media-phone">
      <Link
        href={`/mobile/${slug}`}
        style={{ textDecoration: 'none', color: 'inherit' }}
        aria-label={`Explore ${slug} mobile concept presentation`}
      >
        <IPhoneFrame theme={entry.screen.theme} size="compact">
          {entry.screen.render()}
        </IPhoneFrame>
      </Link>
      <p className="case-media-phone-label">
        {entry.caption} · <Link href={`/mobile/${slug}`}>View full mobile deck →</Link>
      </p>
    </div>
  );
}
