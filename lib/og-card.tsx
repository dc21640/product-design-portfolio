import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Daven Corrielus — Product Design & Design Engineering';

export function renderDarkOgImage({
  eyebrow,
  title,
  subtitle,
  accent = '#b5cabc',
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  accent?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 84px',
          backgroundColor: '#090a0c',
          backgroundImage: `radial-gradient(circle at 85% 20%, ${accent}33 0%, transparent 55%), radial-gradient(circle at 15% 88%, ${accent}1f 0%, transparent 52%)`,
          color: '#f7f7f5',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, letterSpacing: '-0.04em' }}>
            dc<span style={{ color: accent }}>.</span>
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: accent,
            }}
          >
            {eyebrow}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              fontSize: title.length > 26 ? 68 : 88,
              fontWeight: 700,
              letterSpacing: '-0.045em',
              lineHeight: 1.02,
              maxWidth: 980,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: '#b4b5ba',
              maxWidth: 860,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 20, color: '#8f9198' }}>
          <span>Daven Corrielus · Virginia Tech</span>
          <span>Summer 2027 Internships</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
