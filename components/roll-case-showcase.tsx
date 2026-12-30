'use client';

import { LayeredDeviceComposition } from '@/components/project-showcase';
import { rollScreens } from '@/components/roll-screens';

export function RollCaseShowcase() {
  return (
    <LayeredDeviceComposition
      backTheme="roll"
      frontTheme="roll"
      backScreen={rollScreens[7].render()}
      frontScreen={rollScreens[1].render()}
      caption="ROLL · Blacksburg Autumn & The Reveal concept screens"
      href="/mobile/roll"
      ariaLabel="Explore ROLL full 12-screen mobile concept presentation"
    />
  );
}
