'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from '@/components/icons';
import { IPhoneFrame, type ScreenTheme } from '@/components/mobile-frame';
import type { ScreenshotAsset } from '@/lib/product-screenshots';

export type PresentationSlide = {
  kicker: string;
  title: string;
  body: string;
  note?: string;
  visual: () => ReactNode;
};

export function PresentationModeButton({
  label = 'Launch presentation',
  deckTitle,
  slides,
}: {
  label?: string;
  deckTitle: string;
  slides: PresentationSlide[];
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      triggerRef.current?.focus();
    };
  }, [open, slides.length]);

  const current = slides[index] ?? slides[0];
  const progress = ((index + 1) / Math.max(1, slides.length)) * 100;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="mc-btn-secondary"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
      >
        {label} ({slides.length} slides)
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dialogRef}
            className="mc-pres-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${deckTitle} presentation`}
            tabIndex={-1}
          >
            <header className="mc-pres-head">
              <div>
                <strong>{deckTitle}</strong>
                <span>
                  Slide {index + 1} of {slides.length}
                </span>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Exit presentation">
                Exit (Esc)
              </button>
            </header>
            <div className="mc-pres-progress" aria-hidden="true">
              <div style={{ width: `${progress}%` }} />
            </div>

            <div className="mc-pres-body" key={index}>
              <div className="mc-pres-copy">
                <p className="mc-kicker">{current.kicker}</p>
                <h2>{current.title}</h2>
                <p>{current.body}</p>
                {current.note && <small className="mc-pres-note">{current.note}</small>}
              </div>
              <div className="mc-pres-visual">{current.visual()}</div>
            </div>

            <footer className="mc-pres-foot">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                ← Previous
              </button>
              <span className="mc-pres-keys">Use ← → arrow keys · Esc to exit</span>
              <button
                type="button"
                className="mc-pres-next"
                disabled={index === slides.length - 1}
                onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
              >
                Next →
              </button>
            </footer>
          </div>,
          document.body
        )}
    </>
  );
}

export function DesktopMobileCompare({
  productName,
  desktop,
  mobileTheme,
  mobileTitle,
  mobileScreen,
  rationale,
  desktopLabel = 'Current web application',
  mobileLabel = 'Proposed mobile concept',
  webHref,
}: {
  productName: string;
  desktop: ScreenshotAsset;
  mobileTheme: ScreenTheme;
  mobileTitle: string;
  mobileScreen: () => ReactNode;
  rationale: string;
  desktopLabel?: string;
  mobileLabel?: string;
  webHref?: string;
}) {
  return (
    <div className="mc-compare">
      <div className="mc-compare-grid">
        <figure className="mc-compare-desktop">
          <div className="mc-compare-tag">
            <span>{desktopLabel}</span>
            {webHref && (
              <Link href={webHref}>
                Open web app <ArrowUpRight size={14} />
              </Link>
            )}
          </div>
          <div className="mc-compare-frame">
            <img src={desktop.src} alt={desktop.alt} width={desktop.width} height={desktop.height} />
          </div>
        </figure>
        <div className="mc-compare-mobile">
          <div className="mc-compare-tag">
            <span>{mobileLabel}</span>
          </div>
          <IPhoneFrame theme={mobileTheme} title={mobileTitle}>
            {mobileScreen()}
          </IPhoneFrame>
        </div>
      </div>
      <p className="mc-compare-rationale">
        <strong>Why {productName} changes on mobile:</strong> {rationale}
      </p>
    </div>
  );
}

export function MobileNextProject({
  label,
  title,
  category,
  href,
  secondaryHref = '/mobile',
  secondaryLabel = 'All mobile concepts',
}: {
  label?: string;
  title: string;
  category: string;
  href: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="mc-next-project">
      <div className="mc-shell mc-next-inner">
        <div>
          <p className="mc-kicker">{label || 'Next mobile exploration'}</p>
          <Link href={href} className="mc-next-link">
            <span>
              <small>{category}</small>
              <strong>{title}</strong>
            </span>
            <ArrowRight size={28} />
          </Link>
        </div>
        <Link href={secondaryHref} className="mc-btn-secondary">
          {secondaryLabel}
        </Link>
      </div>
    </section>
  );
}
