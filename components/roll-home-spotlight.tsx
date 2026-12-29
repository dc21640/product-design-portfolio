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
          kicker="Fifth project · Mobile product concept"
          title="ROLL."
          titleHref="/mobile/roll"
          tagline="Every perspective. One shared memory."
          summary="A private, photo-first mobile concept where friends combine every frame from a weekend trip, concert, or night out into one collaborative album — with optional delayed group reveals and calm editorial recaps."
          status="High-fidelity mobile concept · Interactive walkthrough only"
          dotColor="#e9a16b"
          note="Editable React/CSS concept screens using bundled editorial photography. No live accounts, syncing, or backend storage."
          actions={[
            {
              label: 'View Concept',
              href: '/mobile/roll',
              variant: 'primary',
              icon: 'right',
            },
            {
              label: 'All mobile concepts',
              href: '/mobile',
              variant: 'secondary',
              icon: 'up-right',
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
          caption="ROLL · Blacksburg Autumn"
          href="/mobile/roll"
          ariaLabel="Explore ROLL mobile concept screens"
        />
      }
    />
  );
}
