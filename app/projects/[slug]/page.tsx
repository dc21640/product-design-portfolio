import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { ProjectPreview } from "@/components/project-preview";
import { CaseNavigation } from "@/components/case-navigation";
import { RedesignStory } from "@/components/redesign-story";
import { getProject, projects } from "@/lib/site";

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
      <div className="case-hero-grid"><div><p className="kicker">{project.category.toUpperCase()}</p><h1>{project.title}<span className="title-stop">.</span></h1><p className="case-headline">{project.headline}</p></div><div className="case-hero-aside"><p>{project.summary}</p><span className="case-status"><span className="status-mark"/>Independent project · In progress</span><Link className="case-quick-demo" href={`/lab/${project.slug}`}>Try the prototype <ArrowUpRight size={17}/></Link></div></div>
      <dl className="case-facts"><div><dt>MY ROLE</dt><dd>{project.role}</dd></div><div><dt>TOOLS & METHODS</dt><dd>{project.tools}</dd></div><div><dt>TIMELINE</dt><dd>{project.timeline}</dd></div></dl>
    </div>
    <div className="shell case-feature"><ProjectPreview slug={project.slug} large/><div className="case-prototype-bar"><div><strong>Explore the interaction</strong><p>Try a complete task, then return to the design decisions behind it.</p></div><Link className="button-primary" href={`/lab/${project.slug}`}>Try app <ArrowUpRight size={17}/></Link></div></div>
    <div className="shell case-article-layout"><CaseNavigation slug={project.slug} sections={[
      {id:"challenge",label:"The problem"},{id:"redesign",label:"Final interface & flow"},{id:"decisions",label:"Design decisions"},{id:"iteration",label:"Before & after"},{id:"validation",label:"Testing & learning"}
    ]}/><div className="case-article">
      <section tabIndex={-1} className="case-section" id="challenge"><p className="kicker">THE PROBLEM</p><h2>{project.question}</h2><p>{project.summary}</p><p>My role spans product framing, interface design, and implementation. This independent project explores a design hypothesis; no user interviews or measured usability outcomes are claimed.</p></section>
      <RedesignStory slug={project.slug}/>
    </div></div>
    <div className="shell next-project"><p className="kicker">NEXT PROJECT</p><Link href={`/projects/${other.slug}`}><span><small>{other.category}</small><strong>{other.title}</strong></span><ArrowRight size={26}/></Link></div>
  </main>;
}
