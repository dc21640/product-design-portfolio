import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { ProjectPreview } from "@/components/project-preview";
import { CaseNavigation } from "@/components/case-navigation";
import { RedesignStory } from "@/components/redesign-story";
import { getProject, projects } from "@/lib/site";
import { appGuides } from "@/components/app-guide";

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

  return <main id="main" tabIndex={-1} className={`case-page project-theme-${project.slug}`}>
    <div className="shell case-intro">
      <Link className="back-link" href="/#work"><ArrowLeft size={17}/> All projects</Link>
      <div className="case-hero-grid"><div><p className="kicker">{project.category}</p><h1>{project.title}</h1><p className="case-headline">{project.headline}</p></div><div className="case-hero-aside"><p>{project.summary}</p><span className="case-status"><span className="status-mark"/>Independent MVP · In progress</span><Link className="case-quick-demo" href={`/lab/${project.slug}`}>Try the prototype <ArrowUpRight size={17}/></Link></div></div>
      <dl className="case-facts"><div><dt>My role</dt><dd>{project.role}</dd></div><div><dt>Tools & methods</dt><dd>{project.tools}</dd></div><div><dt>Timeline</dt><dd>{project.timeline}</dd></div></dl>
    </div>
    <div className="shell case-feature"><ProjectPreview slug={project.slug} large/><div className="case-prototype-bar"><div><strong>{appGuides[project.slug].headline}</strong><p>{appGuides[project.slug].tryFirst}</p><p className="case-prototype-note">{appGuides[project.slug].dataNote}</p><Link className="case-mobile-link" href={`/mobile/${project.slug}`}>Explore mobile concept presentation →</Link></div><Link className="button-primary" href={`/lab/${project.slug}`}><span className="btn-label"><span>Try app</span></span> <ArrowUpRight size={17}/></Link></div></div>
    <div className="shell case-article-layout"><CaseNavigation slug={project.slug} sections={[
      {id:"challenge",label:"The problem"},{id:"redesign",label:"Final interface & flow"},{id:"decisions",label:"Design decisions"},{id:"iteration",label:"Before & after"},{id:"validation",label:"Testing & learning"}
    ]}/><div className="case-article">
      <section tabIndex={-1} className="case-section" id="challenge"><p className="kicker">The problem</p><h2>{project.question}</h2><p>{project.approach}</p><p>My role spans product framing, interface design, and implementation. This independent project explores a design hypothesis; no user interviews or measured usability outcomes are claimed.</p></section>
      <RedesignStory slug={project.slug}/>
    </div></div>
    <div className="shell next-project"><p className="kicker">Next project</p><Link href={`/projects/${other.slug}`}><span><small>{other.category}</small><strong>{other.title}</strong></span><ArrowRight size={26}/></Link></div>
  </main>;
}
