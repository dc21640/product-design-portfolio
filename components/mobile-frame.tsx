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
  hotspotHint?: string;
  render: () => ReactNode;
};

export function MobileFlowExplorer({
  kicker,
  heading,
  screens,
  prototypeNote = 'Interactive visual prototype · local demo state only',
}: {
  kicker: string;
  heading: string;
  screens: ConceptScreenDef[];
  prototypeNote?: string;
}) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const current = screens[index] ?? screens[0];

  function go(nextIdx: number) {
    const clamped = Math.max(0, Math.min(screens.length - 1, nextIdx));
    if (clamped === index) return;
    setDir(clamped > index ? 'next' : 'prev');
    setIndex(clamped);
  }

  return (
    <div
      className="mc-explorer"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(index + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(index - 1);
        }
      }}
    >
      <div className="mc-explorer-info">
        <div>
          <p className="mc-kicker">{kicker}</p>
          <h3 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', margin: '0 0 8px' }}>{heading}</h3>
          <p className="mc-proto-note">{prototypeNote}</p>
        </div>
        <div className="mc-step-pills" role="group" aria-label={`${heading} screens`}>
          {screens.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={i === index} onClick={() => go(i)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="mc-explorer-copy" aria-live="polite">
          <h3>{current.title}</h3>
          <p>{current.description}</p>
          {current.hotspotHint && <small className="mc-hotspot-cue">{current.hotspotHint}</small>}
        </div>
        <div className="mc-explorer-nav">
          <button type="button" disabled={index === 0} onClick={() => go(index - 1)}>
            ← Previous
          </button>
          <button type="button" disabled={index === screens.length - 1} onClick={() => go(index + 1)}>
            Next →
          </button>
          <button type="button" className="mc-btn-restart" disabled={index === 0} onClick={() => go(0)}>
            Restart
          </button>
          <span>
            Screen {index + 1} of {screens.length}
          </span>
        </div>
      </div>

      <div className="mc-screen-stage">
        <button
          type="button"
          className="mc-tap-stage"
          onClick={() => go(index < screens.length - 1 ? index + 1 : 0)}
          aria-label={
            index < screens.length - 1
              ? `Advance prototype to ${screens[index + 1].title}`
              : `Restart prototype at ${screens[0].title}`
          }
        >
          <div className={`mc-screen-anim is-${dir}`} key={current.id}>
            <IPhoneFrame theme={current.theme} size="large" title={current.title} time={current.time}>
              {current.render()}
            </IPhoneFrame>
          </div>
          <span className="mc-tap-pill">
            {index < screens.length - 1 ? `Tap phone → ${screens[index + 1].label}` : 'Tap phone → Restart flow'}
          </span>
        </button>
      </div>
    </div>
  );
}
