'use client';

import {
  LayeredDeviceComposition,
  ProjectShowcase,
  ProjectShowcaseCopy,
} from '@/components/project-showcase';
import { rollScreens } from '@/components/roll-screens';

export function RollHomeSpotlight() {
  return (
    <ProjectShowcase
      id="project-roll"
      headingId="roll-spotlight-title"
      copy={
        <ProjectShowcaseCopy
          id="roll-spotlight-title"
          kicker="Fifth project · Mobile concept & local demo"
          title="ROLL."
          titleHref="/projects/roll"
          tagline="Every perspective. One shared memory."
          summary="A private, photo-first mobile concept where friends combine every frame from a weekend trip, concert, or night out into one collaborative album — with optional delayed group reveals and calm editorial recaps."
          status="Browser-local interactive demo · Mobile concept presentation"
          dotColor="#e9a16b"
          note="Create albums, import photos, switch Demo Friends, trigger Reveal, and export recaps locally. No live accounts or cloud sync."
          actions={[
            {
              label: 'View Case Study',
              href: '/projects/roll',
              variant: 'primary',
              icon: 'right',
              ariaLabel: 'View case study: ROLL',
            },
            {
              label: 'Try Demo',
              href: '/lab/roll',
              variant: 'secondary',
              icon: 'up-right',
              ariaLabel: 'Open ROLL interactive demo',
            },
          ]}
          secondaryLink={{
            label: 'Explore mobile concept',
            href: '/mobile/roll',
          }}
        />
      }
      media={
        <LayeredDeviceComposition
          backTheme="roll"
          frontTheme="roll"
          backScreen={rollScreens[7].render()}
          frontScreen={rollScreens[1].render()}
          caption="ROLL · Blacksburg Autumn"
          href="/mobile/roll"
          ariaLabel="Explore ROLL mobile concept screens"
        />
      }
    />
  );
}
