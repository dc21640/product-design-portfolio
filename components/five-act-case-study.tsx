'use client';

import '@/app/five-act.css';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@/components/icons';
import { renderFiveActScene, type SceneId } from '@/components/five-act-scenes';
import { fiveActProjects } from '@/lib/five-act-data';
import type { DemoSlug } from '@/lib/demo-guides';

export function FiveActCaseStudy({ slug }: { slug: DemoSlug }) {
  const data = fiveActProjects[slug];
  const [sceneIdx, setSceneIdx] = useState<SceneId>(0);
  const scene = data.scenes[sceneIdx];
  const style = { '--fa-accent': data.accent } as CSSProperties;

  return (
    <main id="main" tabIndex={-1} className="fa-page" style={style}>
      {/* Compact top navigation bar */}
      <div className="shell fa-topbar">
        <Link href="/#work">
          <ArrowLeft size={16} /> All projects
        </Link>
        <a href="#experience-the-app">Jump to demo ↓</a>
      </div>

      {/* ACT I — THE PRODUCT REVEAL */}
      <section className="shell fa-reveal" aria-labelledby={`fa-title-${slug}`}>
        <div className="fa-reveal-head">
          <p className="fa-eyebrow">{data.eyebrow}</p>
          <h1 id={`fa-title-${slug}`}>{data.headline}</h1>
          <p className="fa-reveal-lead">{data.lead}</p>
        </div>

        <div className={`fa-hero-stage ${slug === 'roll' ? 'fa-hero-stage--roll' : ''}`}>
          <img
            src={data.heroImage.src}
            width={data.heroImage.width}
            height={data.heroImage.height}
            alt={data.heroImage.alt}
            fetchPriority="high"
          />
        </div>
        <div className="fa-hero-caption">
          <span>{data.heroImage.caption}</span>
          <a href="#feature-chapters" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 4 }}>
            Explore interactive story ↓
          </a>
        </div>
      </section>

      {/* ACT II — ONE CLEAR PROBLEM */}
      <section className="fa-problem" aria-labelledby={`fa-problem-${slug}`}>
        <div className="shell fa-problem-inner">
          <p className="fa-eyebrow">The problem</p>
          <h2 id={`fa-problem-${slug}`}>{data.problemHeadline}</h2>
          <p>{data.problemCopy}</p>
        </div>
      </section>

      {/* ACT III — THE EXPERIENCE (3 cinematic scenes, preserves #feature-chapters anchor) */}
      <section
        className="fa-experience"
        id="feature-chapters"
        aria-labelledby={`fa-exp-${slug}`}
      >
        <div className="shell">
          <div className="fa-exp-head">
            <div>
              <p className="fa-eyebrow">The experience</p>
              <h2 id={`fa-exp-${slug}`}>Three scenes. One connected flow.</h2>
            </div>
            <div
              className="fa-scene-pills"
              role="tablist"
              aria-label={`${data.title} experience scenes`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setSceneIdx((((sceneIdx + 1) % 3) as SceneId));
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setSceneIdx((((sceneIdx + 2) % 3) as SceneId));
                }
              }}
            >
              {data.scenes.map((s, idx) => (
                <button
                  key={s.pill}
                  type="button"
                  role="tab"
                  aria-selected={idx === sceneIdx}
                  className="fa-scene-pill"
                  onClick={() => setSceneIdx(idx as SceneId)}
                >
                  {s.pill}
                </button>
              ))}
            </div>
          </div>

          <div className="fa-stage-shell" role="tabpanel" aria-live="polite">
            <div className="fa-stage-copy">
              <div>
                <h3>{scene.title}</h3>
                <p>{scene.description}</p>
              </div>
              <div className="fa-stage-nav">
                <button
                  type="button"
                  className="fa-nav-btn"
                  disabled={sceneIdx === 0}
                  onClick={() => setSceneIdx(Math.max(0, sceneIdx - 1) as SceneId)}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="fa-nav-btn"
                  disabled={sceneIdx === 2}
                  onClick={() => setSceneIdx(Math.min(2, sceneIdx + 1) as SceneId)}
                >
                  Next →
                </button>
              </div>
            </div>

            <div className="fa-stage-canvas" key={`${slug}-${sceneIdx}`}>
              {renderFiveActScene(slug, sceneIdx)}
            </div>
          </div>
        </div>
      </section>

      {/* ACT IV — WHY IT WORKS THIS WAY (plus optional collapsible technical & before/after drawer) */}
      <section className="fa-why" id="why-it-works" aria-labelledby={`fa-why-${slug}`}>
        <div className="shell">
          <div className="fa-why-head">
            <p className="fa-eyebrow">Design rationale</p>
            <h2 id={`fa-why-${slug}`}>Why it works this way.</h2>
          </div>

          <div className="fa-why-grid">
            {data.decisions.map((d) => (
              <article key={d.title} className="fa-why-item">
                <h3>{d.title}</h3>
                <p>{d.body}</p>
                <p className="fa-why-tradeoff">Tradeoff: {d.tradeoff}</p>
              </article>
            ))}
          </div>

          <details className="fa-details">
            <summary>
              Project details, boundaries{data.metadata.beforeImage ? ' & historical comparison' : ''}
            </summary>
            <div className="fa-details-body">
              <dl className="fa-meta-grid">
                <div>
                  <dt>My role</dt>
                  <dd>{data.metadata.role}</dd>
                </div>
                <div>
                  <dt>Tools &amp; methods</dt>
                  <dd>{data.metadata.tools}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{data.metadata.timeline}</dd>
                </div>
              </dl>

              {data.metadata.beforeImage && data.metadata.afterImage && (
                <div className="fa-compare-grid">
                  <figure>
                    <img
                      src={data.metadata.beforeImage.src}
                      alt={data.metadata.beforeImage.alt}
                      loading="lazy"
                    />
                    <figcaption>{data.metadata.beforeImage.caption}</figcaption>
                  </figure>
                  <figure>
                    <img
                      src={data.metadata.afterImage.src}
                      alt={data.metadata.afterImage.alt}
                      loading="lazy"
                    />
                    <figcaption>{data.metadata.afterImage.caption}</figcaption>
                  </figure>
                </div>
              )}

              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#b4b4b8', maxWidth: '72ch' }}>
                <strong style={{ color: '#f7f7f5' }}>Honest boundaries &amp; validation:</strong>{' '}
                {data.metadata.boundaries}
              </p>
              {(slug === 'clarity-ai' || slug === 'muse') && (
                <Link
                  href={`/study/${slug}`}
                  style={{ color: data.accent, fontSize: 14, fontWeight: 500, width: 'fit-content' }}
                >
                  Open the usability study kit ↗
                </Link>
              )}
            </div>
          </details>
        </div>
      </section>

      {/* ACT V — EXPERIENCE THE APP */}
      <section className="fa-handoff" id="experience-the-app" aria-labelledby={`fa-handoff-${slug}`}>
        <div className="shell fa-handoff-inner">
          <p className="fa-eyebrow">Experience the app</p>
          <h2 id={`fa-handoff-${slug}`}>{data.handoffHeadline}</h2>
          <p>{data.handoffCopy}</p>
          <Link className="fa-handoff-cta" href={`/lab/${slug}`}>
            <span>{data.handoffCta}</span>
            <ArrowUpRight size={19} />
          </Link>
          <Link className="fa-handoff-sub" href={`/mobile/${slug}`}>
            Explore the Mobile Design →
          </Link>
          <p className="fa-handoff-note">{data.handoffNote}</p>
        </div>
      </section>

      {/* Next project continuation */}
      <div className="shell next-project">
        <p className="kicker">Next project</p>
        <Link href={data.next.href}>
          <span>
            <small>{data.next.category}</small>
            <strong>{data.next.title}</strong>
          </span>
          <ArrowRight size={26} />
        </Link>
      </div>
    </main>
  );
}
