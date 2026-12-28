import Link from "next/link";
import { SelectedWork } from "@/components/selected-work";
import "./selected-work.css";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import { projects } from "@/lib/site";

// Four real portfolio projects, including Muse. Each shortcut links to its card
// and each card links to both the case study and the working app.
export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <section className="home-hero refined-hero shell" aria-labelledby="home-title">
        <p className="refined-availability"><span className="refined-availability-dot" aria-hidden="true"/> Open to Summer 2027 internships.</p>
        <div className="refined-hero-grid">
          <div className="refined-hero-primary">
            <h1 id="home-title">Product designer<br/><span>who builds.</span></h1>
          </div>
          <div className="refined-hero-introduction">
            <p className="refined-hero-description">I’m Daven, an Industrial Engineering student at Virginia Tech with a Computer Science minor. I design products and build the prototypes behind them.</p>
            <div className="refined-hero-actions">
              <Link className="button-primary" href="#work">View selected work <ArrowRight size={18}/></Link>
              <Link className="inline-link" href="/about">More about me <ArrowUpRight size={18}/></Link>
            </div>
          </div>
        </div>

        <nav className="refined-project-index" aria-label="Jump to a featured project">
          <div className="refined-index-links">
            {projects.map((project) => (
              <a key={project.slug} href={`#project-${project.slug}`}>
                {project.title}
                <span className="refined-index-arrow" aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </nav>
      </section>

      <SelectedWork />

    </main>
  );
}
