import { renderDarkOgImage } from '@/lib/og-card';

export const runtime = 'edge';
export const alt = 'ROLL — Private collaborative photo albums';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return renderDarkOgImage({
    eyebrow: 'Case Study · ROLL',
    title: 'Every perspective. One shared memory.',
    subtitle: 'Private collaborative photo albums with delayed Reveal and browser-local recap exports.',
    accent: '#e9a16b',
  });
}
