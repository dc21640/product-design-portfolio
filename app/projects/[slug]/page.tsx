import "@/app/mobile-concepts.css";
import "@/app/project-showcase.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { ProjectPreview } from "@/components/project-preview";
import { CaseHeroPhone } from "@/components/case-hero-phone";
import { CaseNavigation } from "@/components/case-navigation";
import { RedesignStory } from "@/components/redesign-story";
import { DesignDecisions } from "@/components/design-decisions";
import { FeatureChapters } from "@/components/feature-chapters";
import { CaseAppHandoff } from "@/components/case-app-handoff";
import { getProject, projects, type Project } from "@/lib/site";
import { appGuides } from "@/components/app-guide";

const dotColorMap: Record<Project["slug"], string> = {
  "clarity-ai": "#8fb4d6",
  transitflow: "#4ca68f",
  muse: "#c99f7c",
  exposure: "#e0c18d",
};

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return projects.map(p => ({ slug: p.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return { title: p?.title ?? "Project", description: p?.summary };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const other = projects[(projects.findIndex(p => p.slug === project.slug) + 1) % projects.length];
  const nextProject =
    project.slug === "exposure"
      ? { href: "/projects/roll", category: "Fifth project · Mobile concept & local demo", title: "ROLL." }
      : { href: `/projects/${other.slug}`, category: other.category, title: other.title };

  return <main id="main" tabIndex={-1} className={`case-page project-theme-${project.slug}`}>
    <div className="shell case-intro case-hero-cinematic">
      <Link className="back-link" href="/#work"><ArrowLeft size={17}/> All projects</Link>
      <div className="case-hero-cinematic-grid">
        <div>
          <p className="ps-kicker">{project.category}</p>
          <h1>{project.title}</h1>
          <p className="case-headline">{project.headline}</p>
        </div>
        <div className="case-hero-cinematic-aside">
          <p>{project.summary}</p>
          <p className="ps-status" style={{ margin: 0 }}>
            <span className="ps-status-dot" aria-hidden="true" style={{ background: dotColorMap[project.slug] }}/>
            Working web app · Proposed mobile exploration
          </p>
          <div className="case-hero-actions">
            <a className="button-secondary hero-button" href="#feature-chapters">
              <span className="btn-label"><span>Explore the Story</span></span> <ArrowRight size={17}/>
            </a>
            <a className="ps-sub-link" href="#experience-the-app" style={{ marginLeft: 4 }}>
              Jump to Live Demo ↓
            </a>
          </div>
        </div>
      </div>
      <dl className="case-facts">
        <div><dt>My role</dt><dd>{project.role}</dd></div>
        <div><dt>Tools & methods</dt><dd>{project.tools}</dd></div>
        <div><dt>Timeline</dt><dd>{project.timeline}</dd></div>
      </dl>
    </div>

    <div className="shell case-feature-unified">
      <div className="case-media-pair">
        <div className="case-media-desktop">
          <div className="case-media-desktop-label">
            <strong>Current working web application</strong>
            <span>Interactive browser prototype</span>
          </div>
          <ProjectPreview slug={project.slug} large/>
        </div>
        <CaseHeroPhone slug={project.slug}/>
      </div>
      <div className="case-prototype-bar">
        <div>
          <strong>{appGuides[project.slug].headline}</strong>
          <p>{appGuides[project.slug].tryFirst}</p>
          <p className="case-prototype-note">{appGuides[project.slug].dataNote}</p>
        </div>
        <Link className="button-primary" href={`/lab/${project.slug}`}>
          <span className="btn-label"><span>Try app</span></span> <ArrowUpRight size={17}/>
        </Link>
      </div>
    </div>

    <FeatureChapters slug={project.slug}/>

    <DesignDecisions slug={project.slug}/>

    <div className="shell case-article-layout"><CaseNavigation slug={project.slug} sections={[
      {id:"challenge",label:"The problem"},{id:"redesign",label:"Final interface & flow"},{id:"decisions",label:"Design decisions"},{id:"iteration",label:"Before & after"},{id:"validation",label:"Testing & learning"}
    ]}/><div className="case-article">
      <section tabIndex={-1} className="case-section" id="challenge"><p className="kicker">The problem</p><h2>{project.question}</h2><p>{project.approach}</p><p>My role spans product framing, interface design, and implementation. This independent project explores a design hypothesis; no user interviews or measured usability outcomes are claimed.</p></section>
      <RedesignStory slug={project.slug}/>
    </div></div>
    <CaseAppHandoff slug={project.slug}/>
    <div className="shell next-project"><p className="kicker">Explore next project</p><Link href={nextProject.href}><span><small>{nextProject.category}</small><strong>{nextProject.title}</strong></span><ArrowRight size={26}/></Link></div>
  </main>;
}
