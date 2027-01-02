import { renderDarkOgImage } from '@/lib/og-card';

export const runtime = 'edge';
export const alt = 'About Daven Corrielus — Product Design & Engineering';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return renderDarkOgImage({
    eyebrow: 'About',
    title: 'Systems thinking. Photographer’s eye.',
    subtitle: 'Industrial Engineering (CS minor) at Virginia Tech · Seeking Summer 2027 internships.',
    accent: '#b5cabc',
  });
}
