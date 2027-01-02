'use client';

import '@/app/demo-launcher.css';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { demoGuides, type DemoSlug } from '@/lib/demo-guides';

type Mode = 'launcher' | 'sample' | 'collapsed';

function storageKey(slug: DemoSlug) {
  return `portfolio-guide-state-${slug}-v1`;
}

export function DemoLauncher({ slug }: { slug: DemoSlug }) {
  const guide = demoGuides[slug];
  const [mode, setMode] = useState<Mode>('launcher');
  const [stepIdx, setStepIdx] = useState(0);

  // Restore saved guide dismissal preference without touching app data.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey(slug));
      if (saved === 'collapsed') setMode('collapsed');
      else if (saved === 'sample') setMode('sample');
    } catch {
      // Ignore unavailable storage
    }
  }, [slug]);

  const persistMode = (next: Mode) => {
    setMode(next);
    try {
      window.localStorage.setItem(storageKey(slug), next);
    } catch {
      // Ignore unavailable storage
    }
  };

  const scrollToWorkspace = () => {
    const el = document.getElementById('app-workspace');
    if (el) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      el.focus({ preventScroll: true });
    }
  };

  const launchSample = () => {
    persistMode('sample');
    setStepIdx(0);
    window.dispatchEvent(new CustomEvent('portfolio:try-sample', { detail: { slug } }));
    scrollToWorkspace();
  };

  const activeStep = guide.steps[stepIdx] ?? guide.steps[0];
  const style = { '--dl-accent': guide.accent } as CSSProperties;

  return (
    <nav className="dl-wrap" aria-label="Portfolio navigation and demo guide" style={style}>
      <div className="dl-inner">
        <div className="dl-top">
          <div className="dl-brand">
            <strong>{guide.title}</strong>
            <span className="dl-headline">{guide.headline}</span>
          </div>
          <div className="dl-nav">
            <Link href="/#work">← Portfolio</Link>
            <Link href={guide.caseStudyHref}>Case study</Link>
            <Link href={guide.mobileHref}>Mobile concept</Link>
            {mode !== 'sample' && (
              <button
                type="button"
                className="dl-nav-btn"
                onClick={() => persistMode('sample')}
              >
                Guide
              </button>
            )}
          </div>
        </div>

        {mode === 'launcher' && (
          <div className="dl-launcher" role="region" aria-label={`${guide.title} demo launcher`}>
            <div className="dl-launcher-copy">
              <p>{guide.summary}</p>
              <span className="dl-launcher-tip">
                <span className="dl-dot" aria-hidden="true" />
                {guide.contextualTip}
              </span>
            </div>
            <div className="dl-actions">
              <button
                type="button"
                className="dl-btn dl-btn--primary"
                onClick={launchSample}
              >
                {guide.sampleLabel}
              </button>
              <button
                type="button"
                className="dl-btn dl-btn--quiet"
                onClick={() => persistMode('collapsed')}
                aria-label={`Skip ${guide.title} guide`}
              >
                Skip guide
              </button>
            </div>
          </div>
        )}

        {mode === 'sample' && (
          <div className="dl-steps-panel" role="region" aria-label={`${guide.title} guided walkthrough`}>
            <div className="dl-steps-row" role="group" aria-label="Walkthrough steps">
              {guide.steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className="dl-step-pill"
                  aria-pressed={i === stepIdx}
                  onClick={() => setStepIdx(i)}
                >
                  <span>{i + 1}.</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
            <div className="dl-step-detail">
              <p>
                <strong>Step {stepIdx + 1}:</strong> {activeStep.tip}
              </p>
              <div className="dl-step-actions">
                <button
                  type="button"
                  className="dl-btn"
                  style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
                  onClick={launchSample}
                >
                  Load sample
                </button>
                {stepIdx < guide.steps.length - 1 ? (
                  <button
                    type="button"
                    className="dl-btn"
                    style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
                    onClick={() => setStepIdx(stepIdx + 1)}
                  >
                    Next step →
                  </button>
                ) : (
                  <button
                    type="button"
                    className="dl-btn"
                    style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
                    onClick={() => setStepIdx(0)}
                  >
                    Restart
                  </button>
                )}
                <button
                  type="button"
                  className="dl-btn dl-btn--quiet"
                  style={{ minHeight: 32, fontSize: 12 }}
                  onClick={() => persistMode('collapsed')}
                >
                  Hide guide
                </button>
              </div>
            </div>
            <p className="dl-note">{guide.dataNote}</p>
          </div>
        )}
      </div>
    </nav>
  );
}
