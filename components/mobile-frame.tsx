'use client';

import { useState, type ReactNode } from 'react';

export type ScreenTheme = 'dark' | 'warm' | 'roll' | 'transit' | 'exposure';

export function IPhoneFrame({
  theme = 'dark',
  size = 'default',
  title,
  caption,
  time = '9:41',
  children,
}: {
  theme?: ScreenTheme;
  size?: 'compact' | 'default' | 'large';
  title?: string;
  caption?: string;
  time?: string;
  children: ReactNode;
}) {
  const lightBar = theme === 'warm';
  return (
    <figure className="mc-device-wrap" style={{ margin: 0 }}>
      <div
        className={`mc-device ${size === 'large' ? 'is-large' : size === 'compact' ? 'is-compact' : ''}`}
        role="img"
        aria-label={title ? `${title} mobile concept screen` : 'Mobile concept screen'}
      >
        <div className={`mc-screen theme-${theme}`}>
          <div className="mc-island" aria-hidden="true" />
          <div className="mc-statusbar" style={{ color: lightBar ? '#2f2822' : '#f7f7f5' }} aria-hidden="true">
            <span>{time}</span>
            <span className="mc-status-icons">
              <span>5G</span>
              <span>92%</span>
            </span>
          </div>
          <div className="mc-screen-body">{children}</div>
          <div className="mc-home-indicator" style={{ color: lightBar ? '#2f2822' : '#f7f7f5' }} aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
      {(title || caption) && (
        <figcaption className="mc-device-caption">
          {title && <strong>{title}</strong>}
          {caption && <span>{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export type ConceptScreenDef = {
  id: string;
  label: string;
  title: string;
  description: string;
  theme: ScreenTheme;
  time?: string;
  render: () => ReactNode;
};

export function MobileFlowExplorer({
  kicker,
  heading,
  screens,
}: {
  kicker: string;
  heading: string;
  screens: ConceptScreenDef[];
}) {
  const [index, setIndex] = useState(0);
  const current = screens[index] ?? screens[0];

  return (
    <div className="mc-explorer">
      <div className="mc-explorer-info">
        <div>
          <p className="mc-kicker">{kicker}</p>
          <h3 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', margin: '0 0 12px' }}>{heading}</h3>
        </div>
        <div className="mc-step-pills" role="group" aria-label={`${heading} screens`}>
          {screens.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="mc-explorer-copy" aria-live="polite">
          <h3>{current.title}</h3>
          <p>{current.description}</p>
        </div>
        <div className="mc-explorer-nav">
          <button type="button" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
            ← Previous
          </button>
          <button
            type="button"
            disabled={index === screens.length - 1}
            onClick={() => setIndex((i) => Math.min(screens.length - 1, i + 1))}
          >
            Next →
          </button>
          <span>
            Screen {index + 1} of {screens.length}
          </span>
        </div>
      </div>
      <div className="mc-screen-stage">
        <IPhoneFrame theme={current.theme} size="large" title={current.title} time={current.time}>
          {current.render()}
        </IPhoneFrame>
      </div>
    </div>
  );
}
