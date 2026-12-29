'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from '@/components/icons';
import { IPhoneFrame } from '@/components/mobile-frame';
import { rollScreens } from '@/components/roll-screens';

export function RollHomeSpotlight() {
  return (
    <section
      className="roll-spotlight-section"
      id="project-roll"
      aria-labelledby="roll-spotlight-title"
    >
      <div className="shell roll-spotlight-grid">
        <div className="roll-spotlight-copy">
          <p className="mc-kicker">Fifth project · Mobile product concept</p>
          <h2 id="roll-spotlight-title">ROLL.</h2>
          <p className="roll-spotlight-tagline">Every perspective. One shared memory.</p>
          <p className="roll-spotlight-summary">
            A private, photo-first mobile concept where friends combine every frame from a weekend trip, concert, or
            night out into one collaborative album — with optional delayed group reveals and calm editorial recaps.
          </p>
          <p className="roll-spotlight-status">
            <span aria-hidden="true" />
            High-fidelity mobile concept · Interactive walkthrough only
          </p>
          <div className="roll-spotlight-actions">
            <Link className="button-primary hero-button" href="/mobile/roll">
              <span className="btn-label">
                <span>View Concept</span>
              </span>{' '}
              <ArrowRight size={18} />
            </Link>
            <Link className="button-secondary hero-button" href="/mobile">
              <span className="btn-label">
                <span>All mobile concepts</span>
              </span>{' '}
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <p className="roll-spotlight-note">
            Editable React/CSS concept screens using bundled editorial photography. No live accounts, syncing, or
            backend storage.
          </p>
        </div>

        <div className="roll-spotlight-stage" aria-label="ROLL mobile concept screens preview">
          <div className="roll-stage-back">
            <IPhoneFrame theme="roll" size="compact">
              {rollScreens[7].render()}
            </IPhoneFrame>
          </div>
          <div className="roll-stage-front">
            <IPhoneFrame theme="roll" title="ROLL · Blacksburg Autumn">
              {rollScreens[1].render()}
            </IPhoneFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
