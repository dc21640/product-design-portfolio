import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import type { Project } from "@/lib/site";

// Homepage positioning only. Shared project metadata and case studies stay separate.
const work: {
  slug: Project["slug"];
  name: string;
  headline: string;
  audience: string;
  role: string;
  decision: string;
  preview: string;
  previewAlt: string;
}[] = [
  {
    slug: "clarity-ai",
    name: "Clarity AI",
    headline: "An answer is only useful if you can check its source.",
    audience: "Students cross-checking research notes.",
    role: "Product & interaction design; frontend prototype.",
    decision: "Citations open the original source and highlight the supporting passage, keeping verification connected to the answer.",
    preview: "clarity-ai-1440-answer.png",
    previewAlt: "Clarity AI evidence-search answer beside its source library and highlighted supporting passage. Fictional sample notes.",
  },
  {
    slug: "transitflow",
    name: "TransitFlow",
    headline: "Which scheduled bus route works for this trip?",
    audience: "Virginia Tech students planning trips around Blacksburg.",
    role: "Product design, information architecture & API implementation.",
    decision: "Route choices stay connected to the map, with times explicitly labeled scheduled rather than live.",
    preview: "preview-transitflow-900.png",
    previewAlt: "TransitFlow map and From/To trip planner displaying a clearly labeled synthetic sample scenario, not travel advice.",
  },
  {
    slug: "muse",
    name: "Muse",
    headline: "Saved inspiration needs a place to become an idea.",
    audience: "Designers and photographers gathering visual references.",
    role: "Product design, interaction systems & frontend engineering.",
    decision: "Saved images move into a canvas alongside notes, so collecting and arranging references form one workflow.",
    preview: "preview-muse-900.png",
    previewAlt: "Muse discovery feed with image search, category filters and complete visual references ready to save to boards.",
  },
  {
    slug: "exposure",
    name: "Exposure",
    headline: "Find the photographs worth keeping—without losing the whole frame.",
    audience: "Photographers reviewing a shoot and preparing selects.",
    role: "Product & interaction design; frontend engineering.",
    decision: "Full-image review is separate from delivery; favorites define the selected set that can be downloaded.",
    preview: "preview-exposure-900.png",
    previewAlt: "Exposure charcoal photo library with full-frame street photographs, favorite controls and Library, Review and Delivery navigation. Third-party sample photography.",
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
                <div className="work-card-copy">
                  {featured && <p className="work-card-featured-label">Featured project</p>}
                  <h3 id={`title-${project.slug}`}>{project.name}</h3>
                  <p className="work-card-headline">{project.headline}</p>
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
                      View case study <ArrowUpRight size={17} />
                    </Link>
                    <Link className="work-card-demo" href={`/lab/${project.slug}`} aria-label={`Try app: ${project.name}`}>
                      Try app <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
                <Link
                  className="work-card-visual"
                  href={`/projects/${project.slug}`}
                  aria-label={`Explore ${project.name} case study`}
                >
                  <figure>
                    <div className="work-card-preview">
                      <Image
                        src={`/design-review/after/${project.preview}`}
                        width={featured ? 1440 : 900}
                        height={featured ? 900 : 600}
                        sizes={featured ? "(max-width: 820px) 90vw, 720px" : "(max-width: 820px) 90vw, 600px"}
                        alt={project.previewAlt}
                      />
                    </div>
                    <figcaption>{featured ? "Inspect the answer. Follow the citation. Check the passage." : `${project.name} · Working prototype`}<ArrowUpRight size={16} /></figcaption>
                  </figure>
                </Link>
              </article>
            );
          })}
        </div>
        <p className="selected-work-note">Independent work in progress. Participant usability testing is still planned; no measured outcomes are claimed.</p>
      </div>
    </section>
  );
}
