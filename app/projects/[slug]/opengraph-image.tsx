import { renderDarkOgImage } from '@/lib/og-card';
import { getProject } from '@/lib/site';

export const runtime = 'edge';
export const alt = 'Case Study — Daven Corrielus';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const ACCENTS: Record<string, string> = {
  'clarity-ai': '#9cc4dc',
  transitflow: '#f0b27a',
  muse: '#e2a77e',
  exposure: '#d8a27a',
};

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  return renderDarkOgImage({
    eyebrow: project ? `Case Study · ${project.title}` : 'Case Study',
    title: project?.headline ?? 'Product Design Case Study',
    subtitle: project?.summary ?? 'Interactive product exploration by Daven Corrielus.',
    accent: ACCENTS[slug] ?? '#b5cabc',
  });
}
