'use client';

import '@/app/design-decisions.css';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { ArrowUpRight } from '@/components/icons';
import { IPhoneFrame } from '@/components/mobile-frame';
import { rollScreens } from '@/components/roll-screens';
import { projectDecisions } from '@/lib/design-decisions-data';
import type { DemoSlug } from '@/lib/demo-guides';

export function DesignDecisions({ slug }: { slug: DemoSlug }) {
  const data = projectDecisions[slug];
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'current' | 'before'>('current');
  const [noteIndex, setNoteIndex] = useState(0);

  const item = data.items[activeIndex] ?? data.items[0];
  const hasBefore = Boolean(item.beforeImage);
  const activeImage = viewMode === 'before' && item.beforeImage ? item.beforeImage : item.currentImage;
  const activeNote = item.annotations[noteIndex] ?? item.annotations[0];
  const style = { '--dd-accent': data.accent } as CSSProperties;

  const selectDecision = (idx: number) => {
    setActiveIndex(idx);
    setViewMode('current');
    setNoteIndex(0);
  };

  return (
    <section
      className="dd-section"
      id="behind-the-interface"
      aria-labelledby={`dd-heading-${slug}`}
      style={style}
    >
      <div className="shell">
        <div className="dd-head">
          <p className="ps-kicker" style={{ margin: 0 }}>
            Design decisions
          </p>
          <h2 id={`dd-heading-${slug}`}>{data.heading}</h2>
          <p>{data.intro}</p>
        </div>

        <div
          className="dd-tablist"
          role="tablist"
          aria-label={`${slug} design decisions`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              selectDecision((activeIndex + 1) % data.items.length);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              selectDecision((activeIndex - 1 + data.items.length) % data.items.length);
            }
          }}
        >
          {data.items.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`dd-tab-${entry.id}`}
              aria-selected={idx === activeIndex}
              aria-controls={`dd-panel-${entry.id}`}
              className="dd-tab"
              onClick={() => selectDecision(idx)}
            >
              {entry.shortLabel}
            </button>
          ))}
        </div>

        <div
          className="dd-panel"
          role="tabpanel"
          id={`dd-panel-${item.id}`}
          aria-labelledby={`dd-tab-${item.id}`}
        >
          <div className="dd-media-col">
            <div className="dd-media-bar">
              <span className="dd-media-caption">
                {activeImage
                  ? activeImage.caption
                  : 'Editable concept screen — no fabricated historical before image.'}
              </span>
              {hasBefore && (
                <div className="dd-toggle-group" role="group" aria-label="Compare interface version">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'current'}
                    onClick={() => setViewMode('current')}
                  >
                    Current
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'before'}
                    onClick={() => setViewMode('before')}
                  >
                    Before
                  </button>
                </div>
              )}
            </div>

            {activeImage ? (
              <div className="dd-frame">
                <img
                  src={activeImage.src}
                  width={activeImage.width}
                  height={activeImage.height}
                  alt={activeImage.alt}
                  loading="lazy"
                />
              </div>
            ) : typeof item.rollScreenIndex === 'number' ? (
              <div className="dd-phone-stage">
                <IPhoneFrame theme="roll" size="compact">
                  {rollScreens[item.rollScreenIndex].render()}
                </IPhoneFrame>
              </div>
            ) : null}

            {item.annotations.length > 0 && (
              <>
                <div className="dd-annotations" role="group" aria-label="Design annotations">
                  {item.annotations.map((note, idx) => (
                    <button
                      key={note.id}
                      type="button"
                      className="dd-note-btn"
                      aria-pressed={idx === noteIndex}
                      onClick={() => setNoteIndex(idx)}
                    >
                      <span className="dd-note-dot" aria-hidden="true" />
                      {note.label}
                    </button>
                  ))}
                </div>
                {activeNote && <p className="dd-note-detail">{activeNote.detail}</p>}
              </>
            )}
          </div>

          <div className="dd-copy-col">
            <h3>{item.title}</h3>
            <dl style={{ display: 'grid', gap: 16, margin: 0 }}>
              <div className="dd-block">
                <dt>Challenge</dt>
                <dd>{item.challenge}</dd>
              </div>
              <div className="dd-block">
                <dt>Solution</dt>
                <dd>{item.solution}</dd>
              </div>
              <div className="dd-block">
                <dt>Why it matters</dt>
                <dd>{item.rationale}</dd>
              </div>
              <div className="dd-block">
                <dt>Tradeoff &amp; boundary</dt>
                <dd>{item.tradeoff}</dd>
              </div>
            </dl>
            <Link className="dd-demo-link" href={item.demoHref}>
              {item.demoLabel} <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
