import { renderDarkOgImage } from '@/lib/og-card';

export const runtime = 'edge';
export const alt = 'Daven Corrielus — Product Design & Design Engineering';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return renderDarkOgImage({
    eyebrow: 'Product Design & Design Engineering',
    title: 'Complex workflows. Clear experiences.',
    subtitle: 'Interactive web applications, mobile concepts, and launch case studies featuring ROLL and Muse.',
    accent: '#b5cabc',
  });
}
