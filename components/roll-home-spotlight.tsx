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
          kicker="Fifth project · Interactive local demo available"
          title="ROLL."
          titleHref="/projects/roll"
          tagline="Every perspective. One shared memory."
          summary="A private, photo-first mobile concept where friends combine every frame from a weekend trip, concert, or night out into one collaborative album — with optional delayed group reveals and calm editorial recaps."
          status="Mobile concept · Browser-local interactive demo inside case study"
          dotColor="#e9a16b"
          note="Create albums, import photos, switch Demo Friends, trigger Reveal, and export recaps locally. No live accounts or cloud sync."
          actions={[
            {
              label: 'Explore Project',
              href: '/projects/roll',
              variant: 'primary',
              icon: 'up-right',
              ariaLabel: 'Explore project: ROLL',
            },
          ]}
        />
      }
      media={
        <LayeredDeviceComposition
          backTheme="roll"
          frontTheme="roll"
          backScreen={rollScreens[7].render()}
          frontScreen={rollScreens[1].render()}
          caption="ROLL · Blacksburg Autumn & The Reveal"
          href="/projects/roll"
          ariaLabel="Open ROLL case study"
        />
      }
    />
  );
}
