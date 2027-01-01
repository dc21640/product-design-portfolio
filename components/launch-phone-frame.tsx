'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { ScreenTheme } from '@/components/mobile-frame';

/**
 * Original, generic smartphone presentation frame — zero Apple artwork or assets.
 * Uses pure CSS 3D lighting, brushed gunmetal edge, and a minimal centered sensor pill.
 */
export function LaunchPhoneFrame({
  theme = 'roll',
  time = '9:41',
  ariaLabel,
  className = '',
  style,
  children,
}: {
  theme?: ScreenTheme;
  time?: string;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const isLight = theme === 'warm';
  return (
    <div
      className={`ml-phone ${className}`}
      style={style}
      role="img"
      aria-label={ariaLabel || 'Mobile concept screen'}
    >
      {/* Subtle hardware side keys */}
      <span className="ml-phone-key ml-phone-key--vol1" aria-hidden="true" />
      <span className="ml-phone-key ml-phone-key--vol2" aria-hidden="true" />
      <span className="ml-phone-key ml-phone-key--pwr" aria-hidden="true" />

      <div className={`ml-phone-screen theme-${theme}`}>
        <div className="ml-phone-sensor" aria-hidden="true" />
        <div
          className="ml-phone-status"
          style={{ color: isLight ? '#2b2520' : '#f7f7f5' }}
          aria-hidden="true"
        >
          <span>{time}</span>
          <span className="ml-phone-status-right">5G · 94%</span>
        </div>

        <div className="ml-phone-body">{children}</div>

        <div
          className="ml-phone-homebar"
          style={{ color: isLight ? '#2b2520' : '#f7f7f5' }}
          aria-hidden="true"
        >
          <span />
        </div>
        <div className="ml-phone-glint" aria-hidden="true" />
      </div>
    </div>
  );
}
