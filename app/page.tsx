import Link from "next/link";
import { ProjectCard } from "@/components/project-preview";
import { ArrowUpRight } from "@/components/icons";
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
            <h1 id="home-title">Product designer<br/>who <em>builds.</em></h1>
          </div>
          <div className="refined-hero-introduction">
            <p className="refined-hero-description">I’m Daven Corrielus, an Industrial Engineering student with a minor in Computer Science at Virginia Tech. I design and build digital products that solve everyday problems, drawing on my background in engineering, technology, and photography.</p>
            <Link className="inline-link" href="/about">More about me <ArrowUpRight size={18}/></Link>
          </div>
        </div>

        <nav className="refined-project-index" aria-label="Jump to a featured project">
          <span className="refined-index-title">Explore the work <span aria-hidden="true">↓</span></span>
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

      <section className="work-section" id="work" tabIndex={-1} aria-labelledby="work-title">
        <div className="shell">
          <div className="section-intro"><h2 id="work-title">Selected work</h2><p>Independent projects, designed and built.</p></div>
          <div className="featured-projects">
            {projects.map(project => <ProjectCard key={project.slug} project={project}/>)}
          </div>
          <p className="work-note"><span aria-hidden="true">ⓘ</span> These are independent MVPs in progress. Each case study explains what works, what remains experimental, and what still needs real user testing.</p>
        </div>
      </section>

    </main>
  );
}
