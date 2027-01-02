import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { AboutPreview } from "@/components/about-preview";
import { SelectedWork } from "@/components/selected-work";
import { RollHomeSpotlight } from "@/components/roll-home-spotlight";
import "./selected-work.css";
import "./mobile-concepts.css";
import "./project-showcase.css";
import { projects, site } from "@/lib/site";

export const metadata: Metadata = {
  title: `${site.name} — Product Design & Design Engineering`,
  description:
    "Daven Corrielus (Virginia Tech) — seeking Summer 2027 Product Design & Design Engineering internships. Featuring ROLL, Muse, Clarity AI, TransitFlow, and Exposure.",
};

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="portfolio-home">
      <section className="home-hero refined-hero" aria-labelledby="home-title">
        <div className="hero-backdrop" aria-hidden="true">
          <Image src="/editorial/street-3.jpg" alt="" fill priority sizes="100vw" quality={72}/>
        </div>
        <div className="shell hero-content hero-split">
          <div className="hero-left">
            <p className="hero-discipline">Daven Corrielus · Product Design &amp; Design Engineering</p>
            <h1 id="home-title">Complex workflows.<br/>Clear experiences.</h1>
            <p className="refined-hero-description">
              Industrial Engineering student (CS minor) at Virginia Tech designing and building interactive products. Seeking Summer 2027 Product Design &amp; Design Engineering internships.
            </p>
            <div className="refined-hero-actions">
              <Link className="button-primary hero-button" href="#work"><span className="btn-label"><span>View work</span></span> <ArrowRight size={18}/></Link>
              <a className="button-secondary hero-button" href={site.resumeUrl} target="_blank" rel="noopener noreferrer"><span className="btn-label"><span>Open resume</span></span> <ArrowUpRight size={18}/><span className="sr-only"> (PDF, opens in a new tab)</span></a>
              <a className="hero-contact-link" href={`mailto:${site.email}`}>Contact <ArrowUpRight size={15}/></a>
            </div>
            <div className="hero-footnote">
              <p className="refined-availability"><span className="refined-availability-dot" aria-hidden="true"/> Open to Summer 2027 internships.</p>
              <a className="hero-image-credit" href="/docs/image-credits.txt" target="_blank" rel="noopener noreferrer">Exposure sample collection · Photo by ayumi kubo<span className="sr-only"> (image credits, opens in a new tab)</span></a>
            </div>
          </div>

          <aside className="hero-featured" aria-label="Featured projects">
            <Link href="/projects/roll" className="hero-feature-card hero-feature-roll">
              <div className="hero-feature-media">
                <img
                  src="/launch/roll/mobile-home-2x.webp"
                  width={390}
                  height={844}
                  alt="ROLL shared mobile photo album demo"
                  decoding="async"
                />
              </div>
              <div className="hero-feature-copy">
                <span>Featured · Mobile &amp; Demo</span>
                <strong>ROLL</strong>
                <p>Private shared albums with a delayed Reveal.</p>
                <em>Explore <ArrowUpRight size={14}/></em>
              </div>
            </Link>

            <Link href="/projects/muse" className="hero-feature-card hero-feature-muse">
              <div className="hero-feature-media">
                <img
                  src="/launch/muse/live-discover-2x.webp"
                  width={1600}
                  height={1000}
                  alt="Muse creative discovery gallery and spatial moodboard"
                  decoding="async"
                />
              </div>
              <div className="hero-feature-copy">
                <span>Featured · Creative Tools</span>
                <strong>Muse</strong>
                <p>Discovery gallery linked to a spatial Studio canvas.</p>
                <em>Explore <ArrowUpRight size={14}/></em>
              </div>
            </Link>
          </aside>
        </div>
      </section>

      <nav className="refined-project-index shell" aria-label="Jump to a featured project">
        <div className="refined-index-links">
          {projects.map((project) => (
            <a key={project.slug} href={`#project-${project.slug}`}>
              {project.title}<span className="refined-index-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
          <a href="#project-roll">
            ROLL<span className="refined-index-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </nav>
      <SelectedWork />
      <RollHomeSpotlight />
      <AboutPreview />
    </main>
  );
}
