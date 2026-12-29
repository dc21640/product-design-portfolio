import "@/app/roll.css";
import type { Metadata } from "next";
import Link from "next/link";
import { RollApp } from "@/components/roll-app";

export const metadata: Metadata = {
  title: "ROLL — Local interactive draft",
  description:
    "In-progress browser-local interactive ROLL draft preserved on this branch.",
};

export default function Page() {
  return (
    <main id="main" tabIndex={-1} className="product-page roll-page">
      <h1 className="sr-only">ROLL shared-album local demo draft</h1>
      <nav className="product-backbar" aria-label="Portfolio navigation">
        <div className="product-backbar-top">
          <div className="product-backbar-context">
            <strong>ROLL.</strong>
            <span className="product-guide-headline">Browser-local interactive draft</span>
            <p>Unlinked in-progress demo preserved safely on this branch.</p>
          </div>
          <div className="product-backbar-links">
            <Link href="/#work">← Portfolio</Link>
            <Link href="/mobile/roll">Mobile concept</Link>
          </div>
        </div>
      </nav>
      <div id="app-workspace" tabIndex={-1}>
        <RollApp />
      </div>
    </main>
  );
}
