import '@/app/case-summary.css';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from '@/components/icons';
import { CASE_SUMMARIES, type CaseSummarySlug } from '@/lib/case-summaries';
import { site } from '@/lib/site';

export function CaseStudySummary({ slug }: { slug: CaseSummarySlug }) {
  const data = CASE_SUMMARIES[slug];
  return (
    <section
      className="cs-summary-wrap"
      id="summary"
      aria-labelledby={`cs-summary-${slug}`}
      style={{ '--cs-accent': data.accent } as CSSProperties}
    >
      <div className="cs-summary">
        <div className="cs-summary-head">
          <div>
            <p className="cs-summary-eyebrow">{data.eyebrow}</p>
            <h2 id={`cs-summary-${slug}`}>At a glance</h2>
          </div>
          <div className="cs-summary-actions">
            <Link className="cs-summary-btn cs-summary-btn--primary" href={data.appHref}>
              {data.appLabel} <ArrowUpRight size={14} />
            </Link>
            <a
              className="cs-summary-btn"
              href={site.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Résumé <ArrowUpRight size={14} />
            </a>
            <a className="cs-summary-btn" href={`mailto:${site.email}`}>
              Contact <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <dl className="cs-summary-grid">
          <div className="cs-summary-cell">
            <dt>Problem</dt>
            <dd>{data.problem}</dd>
          </div>
          <div className="cs-summary-cell">
            <dt>My role</dt>
            <dd>{data.role}</dd>
          </div>
          <div className="cs-summary-cell">
            <dt>Tools</dt>
            <dd>{data.tools}</dd>
          </div>
          <div className="cs-summary-cell">
            <dt>What I built</dt>
            <dd>{data.built}</dd>
          </div>
          <div className="cs-summary-cell">
            <dt>One hard decision</dt>
            <dd>{data.hardDecision}</dd>
          </div>
          <div className="cs-summary-cell">
            <dt>Current limits</dt>
            <dd>{data.currentLimits}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
