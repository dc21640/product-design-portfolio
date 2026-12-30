import "@/app/mobile-concepts.css";
import "@/app/project-showcase.css";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { DesignDecisions } from "@/components/design-decisions";
import { FeatureChapters } from "@/components/feature-chapters";
import { RollCaseShowcase } from "@/components/roll-case-showcase";

export const metadata: Metadata = {
  title: "ROLL — Product design case study",
  description:
    "Private, photo-first collaborative albums with an interactive browser-local demo, delayed Reveal experience, and editorial recaps.",
};

export default function RollProjectPage() {
  return (
    <main id="main" tabIndex={-1} className="case-page project-theme-roll">
      <div className="shell case-intro case-hero-cinematic">
        <Link className="back-link" href="/#work">
          <ArrowLeft size={17} /> All projects
        </Link>
        <div className="case-hero-cinematic-grid">
          <div>
            <p className="ps-kicker">Fifth project · Mobile concept &amp; local demo</p>
            <h1>ROLL.</h1>
            <p className="case-headline">Every perspective. One shared memory.</p>
          </div>
          <div className="case-hero-cinematic-aside">
            <p>
              A private, photo-first collaborative album where friends bring every frame from a
              weekend trip, concert, or celebration into one shared roll—with optional delayed
              reveals and calm editorial recaps.
            </p>
            <p className="ps-status" style={{ margin: 0 }}>
              <span className="ps-status-dot" aria-hidden="true" style={{ background: "#e9a16b" }} />
              Mobile concept · Browser-local interactive demo (not multiuser cloud sync)
            </p>
            <div className="case-hero-actions">
              <Link className="button-primary hero-button" href="/lab/roll">
                <span className="btn-label">
                  <span>Try Interactive Demo</span>
                </span>{" "}
                <ArrowUpRight size={17} />
              </Link>
              <Link className="button-secondary hero-button" href="/mobile/roll">
                <span className="btn-label">
                  <span>Mobile concept</span>
                </span>{" "}
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
        <dl className="case-facts">
          <div>
            <dt>My role</dt>
            <dd>Product concept, interaction design, frontend prototype</dd>
          </div>
          <div>
            <dt>Tools &amp; methods</dt>
            <dd>React, Next.js, TypeScript, IndexedDB, HTML Canvas PNG export</dd>
          </div>
          <div>
            <dt>Scope &amp; status</dt>
            <dd>Independent concept · Local browser demo (no live backend)</dd>
          </div>
        </dl>
      </div>

      <div className="shell case-feature-unified">
        <div className="case-media-pair" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
          <RollCaseShowcase />
        </div>
        <div className="case-prototype-bar">
          <div>
            <strong>Every perspective. One shared memory.</strong>
            <p>
              Open the sample Blacksburg Autumn album, switch Demo Friends contributors, unlock
              Friday Night Reveal, or create your own local album with real JPEG/PNG/WebP imports.
            </p>
            <p className="case-prototype-note">
              Albums and imported photos stay inside this browser (IndexedDB + localStorage). No
              invitations are delivered and nothing syncs across devices.
            </p>
          </div>
          <Link className="button-primary" href="/lab/roll">
            <span className="btn-label">
              <span>Try Demo</span>
            </span>{" "}
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>

      <FeatureChapters slug="roll" />

      <DesignDecisions slug="roll" />

      <div className="shell" style={{ paddingBlock: "64px 48px", maxWidth: "74ch" }}>
        <p className="kicker">Boundaries &amp; next steps</p>
        <h2 style={{ fontSize: "clamp(26px, 3vw, 36px)", letterSpacing: "-0.025em", margin: "0 0 16px" }}>
          What is real today—and what would require a backend.
        </h2>
        <p style={{ fontSize: 16, lineHeight: 1.68, color: "var(--body)" }}>
          The browser demo supports genuine local album creation, renaming, deletion, multi-image
          JPEG/PNG/WebP imports persisted in IndexedDB, contributor filtering via clearly labeled
          Demo Friends, favorites, local reactions, a replayable Delayed Reveal state, and a real
          1080×1350 editorial recap PNG export.
        </p>
        <p style={{ fontSize: 16, lineHeight: 1.68, color: "var(--body)" }}>
          Real collaborative sharing across friends would require authenticated user accounts,
          server-enforced album membership permissions, private cloud object storage, invitation
          delivery, and cross-device sync. No user interviews, adoption figures, or engagement
          metrics are claimed.
        </p>
      </div>

      <div className="shell next-project">
        <p className="kicker">Next project</p>
        <Link href="/projects/clarity-ai">
          <span>
            <small>AI tools · Web experience</small>
            <strong>Clarity AI</strong>
          </span>
          <ArrowRight size={26} />
        </Link>
      </div>
    </main>
  );
}
