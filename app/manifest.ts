import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TransitFlow — Blacksburg Transit',
    short_name: 'TransitFlow',
    description: 'Scheduled Blacksburg Transit trip planner with offline saved trips and accessible directions.',
    start_url: '/lab/transitflow',
    display: 'standalone',
    background_color: '#111214',
    theme_color: '#111214',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
