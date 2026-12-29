'use client';

import { useEffect, useRef } from 'react';
import type { Evidence, ResearchSource } from '@/lib/clarity-engine';
import { findPassageRange } from '@/lib/clarity-passages';

type Props = {
  focusRequest: number;
  id: string;
  evidence: Evidence;
  source?: ResearchSource;
  fictional: boolean;
  staleRevision?: boolean;
  question: string;
  mode: 'evidence' | 'ai';
  index: number;
  total: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
};

export function CitationInspector({
  focusRequest,
  id,
  evidence,
  source,
  fictional,
  staleRevision,
  question,
  mode,
  index,
  total,
  onClose,
  onNavigate,
}: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const range = source ? findPassageRange(source.body, evidence.quote) : null;

  useEffect(() => {
    const panel = panelRef.current;
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView({
      block: window.matchMedia('(max-width: 900px)').matches ? 'start' : 'nearest',
      behavior: 'instant',
    });
  }, [focusRequest]);

  // Inline region (not a modal): readers can stay anchored to the response.
  return (
    <aside id={id} ref={panelRef} tabIndex={-1} className="cp-citation-inspector" aria-labelledby={`${id}-title`}>
      <header className="cp-inspector-heading">
        <p className="cp-eyebrow">Inspect evidence</p>
        <button type="button" onClick={onClose}>
          Return to citation <span aria-hidden="true">↩</span>
        </button>
      </header>
      <h3 id={`${id}-title`}>{source?.title ?? evidence.title}</h3>
      <p className="cp-inspector-source">
        Source [{evidence.sourceId}] ·{' '}
        {fictional
          ? 'Fictional sample document — not actual research.'
          : source
            ? staleRevision
              ? 'Your document (edited after retrieval)'
              : 'Your document'
            : 'Saved source excerpt (source removed)'}
      </p>
      <div className="cp-inspector-context">
        <strong>Question you’re checking</strong>
        <p>{question}</p>
        <p>
          {mode === 'evidence'
            ? 'Evidence search only — no AI model was used for this response.'
            : 'AI-generated synthesis. Check its claims against the source text.'}
        </p>
      </div>
      {total > 1 && (
        <nav className="cp-passage-navigation" aria-label="Evidence passages">
          <button
            type="button"
            aria-disabled={index === 0}
            onClick={() => {
              if (index > 0) onNavigate(index - 1);
            }}
          >
            Previous passage
          </button>
          <span role="status">
            Passage {index + 1} of {total}
          </span>
          <button
            type="button"
            aria-disabled={index === total - 1}
            onClick={() => {
              if (index < total - 1) onNavigate(index + 1);
            }}
          >
            Next passage
          </button>
        </nav>
      )}
      <section className="cp-matched-excerpt" aria-labelledby={`${id}-passage`}>
        <h4 id={`${id}-passage`}>Supporting passage</h4>
        <blockquote>
          <mark>{evidence.quote}</mark>
        </blockquote>
      </section>
      {source && range ? (
        <details className="cp-full-source" key={`${evidence.sourceId}-${index}`}>
          <summary>Read full source text</summary>
          <p>
            {source.body.slice(0, range.start)}
            <mark>{source.body.slice(range.start, range.end)}</mark>
            {source.body.slice(range.end)}
          </p>
        </details>
      ) : (
        <p className="cp-inspector-unavailable" role="status">
          {source
            ? 'This passage could not be located in the current document. The retrieved excerpt is preserved above.'
            : 'The original document is no longer in this library. The excerpt saved with the response is preserved above.'}
        </p>
      )}
      <button className="cp-inspector-return" type="button" onClick={onClose}>
        Return to citation <span aria-hidden="true">↩</span>
      </button>
    </aside>
  );
}
