import { ProductScreenshot } from "@/components/product-screenshot";
import { productScreenshots } from "@/lib/product-screenshots";
import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import {getProject, type Project} from "@/lib/site";

// Homepage positioning only. Shared project metadata and case studies stay separate.
const work: {
  slug: Project["slug"];
  name: string;
  headline: string;
  audience: string;
  role: string;
  decision: string;
}[] = [
  {
    slug: "clarity-ai",
    name: "Clarity AI",
    headline: "An answer is only useful if you can check its source.",
    audience: "Students cross-checking research notes.",
    role: "Product & interaction design; frontend prototype.",
    decision: "Citations open the original source and highlight the supporting passage, keeping verification connected to the answer.",
  },
  {
    slug: "transitflow",
    name: "TransitFlow",
    headline: "Which scheduled bus route works for this trip?",
    audience: "Virginia Tech students planning trips around Blacksburg.",
    role: "Product design, information architecture & API implementation.",
    decision: "Route choices stay connected to the map, with times explicitly labeled scheduled rather than live.",
  },
  {
    slug: "muse",
    name: "Muse",
    headline: "Saved inspiration needs a place to become an idea.",
    audience: "Designers and photographers gathering visual references.",
    role: "Product design, interaction systems & frontend engineering.",
    decision: "Saved images move into a canvas alongside notes, so collecting and arranging references form one workflow.",
  },
  {
    slug: "exposure",
    name: "Exposure",
    headline: "Find the photographs worth keeping—without losing the whole frame.",
    audience: "Photographers reviewing a shoot and preparing selects.",
    role: "Product & interaction design; frontend engineering.",
    decision: "Full-image review is separate from delivery; favorites define the selected set that can be downloaded.",
  },
];

export function SelectedWork() {
  return (
    <section className="work-section selected-work" id="work" tabIndex={-1} aria-labelledby="work-title">
      <div className="shell">
        <header className="section-intro">
          <h2 id="work-title">Selected work</h2>
          <p>Case studies &amp; interactive prototypes.</p>
        </header>
        <div className="selected-work-grid">
          {work.map((project) => {
            const featured = project.slug === "clarity-ai";
            return (
              <article
                key={project.slug}
                id={`project-${project.slug}`}
                className={`work-card work-card--${project.slug}`}
                aria-labelledby={`title-${project.slug}`}
              >
                <header className="work-card-heading">
                  {featured && <p className="work-card-featured-label">Featured project</p>}
                  <h3 id={`title-${project.slug}`}><Link href={`/projects/${project.slug}`}>{project.name}<ArrowUpRight size={24}/></Link></h3>
                  <p className="work-card-headline">{project.headline}</p>
                </header>
                <div className="work-card-copy">
                  <p className="work-card-summary">{getProject(project.slug)?.summary}</p>
                  <p className="work-card-status"><span aria-hidden="true" />Independent MVP · In progress</p>
                  <dl className="work-card-facts">
                    <div><dt>For</dt><dd>{project.audience}</dd></div>
                    <div><dt>My role</dt><dd>{project.role}</dd></div>
                  </dl>
                  <div className="work-card-decision">
                    <h4>Design decision</h4>
                    <p>{project.decision}</p>
                  </div>
                  <div className="work-card-actions">
                    <Link className="work-card-case" href={`/projects/${project.slug}`} aria-label={`View case study: ${project.name}`}>
                      <span className="btn-label"><span>View case study</span></span> <ArrowUpRight size={17} />
                    </Link>
                    <Link className="work-card-demo" href={`/lab/${project.slug}`} aria-label={`Try app: ${project.name}`}>
                      Try app <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
                <div className="work-card-visual">
                  <figure>
                    <div className="work-card-preview">
                      <ProductScreenshot {...productScreenshots[project.slug]} caseStudyHref={`/projects/${project.slug}`} sizes={project.slug === "clarity-ai" ? "(max-width: 820px) 90vw, 1120px" : "(max-width: 820px) 90vw, 680px"}/>
                    </div>
                    <figcaption>{featured ? "Evidence search with fictional sample notes." : `${project.name} · Interactive prototype`}<ArrowUpRight size={16} /></figcaption>
                  </figure>
                </div>
              </article>
            );
          })}
        </div>
        <p className="selected-work-note">Independent work in progress. Participant usability testing is still planned; no measured outcomes are claimed.</p>
      </div>
    </section>
  );
}
