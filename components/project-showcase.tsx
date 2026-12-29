'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from '@/components/icons';
import { IPhoneFrame, type ScreenTheme } from '@/components/mobile-frame';

export type ShowcaseAction = {
  label: string;
  href: string;
  variant: 'primary' | 'secondary';
  icon?: 'right' | 'up-right';
  ariaLabel?: string;
};

export function ProjectShowcaseActions({
  actions,
  secondaryLink,
}: {
  actions: ShowcaseAction[];
  secondaryLink?: { label: string; href: string };
}) {
  return (
    <>
      <div className="ps-actions">
        {actions.map((action) => {
          const cls =
            action.variant === 'primary'
              ? 'button-primary hero-button'
              : 'button-secondary hero-button';
          return (
            <Link
              key={action.href + action.label}
              className={cls}
              href={action.href}
              aria-label={action.ariaLabel}
            >
              <span className="btn-label">
                <span>{action.label}</span>
              </span>{' '}
              {action.icon === 'right' ? (
                <ArrowRight size={18} />
              ) : (
                <ArrowUpRight size={18} />
              )}
            </Link>
          );
        })}
      </div>
      {secondaryLink && (
        <div className="ps-actions-sub">
          <Link className="ps-sub-link" href={secondaryLink.href}>
            {secondaryLink.label}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </>
  );
}

export function ProjectShowcaseCopy({
  id,
  kicker,
  title,
  titleHref,
  tagline,
  summary,
  status,
  dotColor,
  actions,
  secondaryLink,
  note,
}: {
  id: string;
  kicker: string;
  title: string;
  titleHref?: string;
  tagline: string;
  summary: string;
  status: string;
  dotColor: string;
  actions: ShowcaseAction[];
  secondaryLink?: { label: string; href: string };
  note?: string;
}) {
  return (
    <div className="ps-copy">
      <p className="ps-kicker">{kicker}</p>
      <h2 id={id} className="ps-title">
        {titleHref ? <Link href={titleHref}>{title}</Link> : title}
      </h2>
      <p className="ps-tagline">{tagline}</p>
      <p className="ps-summary">{summary}</p>
      <p className="ps-status">
        <span
          className="ps-status-dot"
          aria-hidden="true"
          style={{ background: dotColor }}
        />
        {status}
      </p>
      <ProjectShowcaseActions actions={actions} secondaryLink={secondaryLink} />
      {note && <p className="ps-note">{note}</p>}
    </div>
  );
}

export function LayeredDeviceComposition({
  backTheme,
  frontTheme,
  backScreen,
  frontScreen,
  backTime,
  frontTime,
  caption,
  href,
  ariaLabel,
}: {
  backTheme: ScreenTheme;
  frontTheme: ScreenTheme;
  backScreen: ReactNode;
  frontScreen: ReactNode;
  backTime?: string;
  frontTime?: string;
  caption: string;
  href: string;
  ariaLabel: string;
}) {
  return (
    <div className="ps-media">
      <Link className="ps-device-link" href={href} aria-label={ariaLabel}>
        <div className="ps-stage">
          <div className="ps-stage-back">
            <IPhoneFrame theme={backTheme} size="compact" time={backTime}>
              {backScreen}
            </IPhoneFrame>
          </div>
          <div className="ps-stage-front">
            <IPhoneFrame theme={frontTheme} time={frontTime}>
              {frontScreen}
            </IPhoneFrame>
          </div>
        </div>
        <p className="ps-device-caption">{caption}</p>
      </Link>
    </div>
  );
}

export function ProjectShowcase({
  id,
  headingId,
  reversed = false,
  copy,
  media,
}: {
  id: string;
  headingId: string;
  reversed?: boolean;
  copy: ReactNode;
  media: ReactNode;
}) {
  return (
    <section className="ps-section" id={id} aria-labelledby={headingId}>
      <div className={`shell ps-grid ${reversed ? 'is-reversed' : ''}`}>
        {copy}
        {media}
      </div>
    </section>
  );
}
