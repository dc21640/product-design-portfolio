import { renderDarkOgImage } from '@/lib/og-card';

export const runtime = 'edge';
export const alt = 'Mobile Product Concepts — Daven Corrielus';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return renderDarkOgImage({
    eyebrow: 'Mobile Exhibition',
    title: 'Designed for the way we move.',
    subtitle: 'Five mobile product explorations: ROLL, Clarity AI, TransitFlow, Muse, and Exposure.',
    accent: '#e9a16b',
  });
}
