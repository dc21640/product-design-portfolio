import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { ProjectPreview } from "@/components/project-preview";
import { CaseNavigation } from "@/components/case-navigation";
import { DesignDeepDive } from "@/components/design-deep-dive";
import { isFocusProject } from "@/lib/design-evidence";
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
  const focused = isFocusProject(slug);

  return <main id="main" className={`case-page project-theme-${project.slug} ${focused ? `case-focus-${slug}` : ""}`}>
    <div className="shell case-intro">
      <Link className="back-link" href="/#work"><ArrowLeft size={17}/> All projects</Link>
      <div className="case-hero-grid"><div><p className="kicker">{project.category.toUpperCase()}</p><h1>{project.title}<span className="title-stop">.</span></h1><p className="case-headline">{project.headline}</p></div><div className="case-hero-aside"><p>{project.summary}</p><span className="case-status"><span className="status-mark"/>Independent MVP · In progress</span><Link className="case-quick-demo" href={`/lab/${project.slug}`}>Try the prototype <ArrowUpRight size={17}/></Link></div></div>
      <dl className="case-facts"><div><dt>MY ROLE</dt><dd>{project.role}</dd></div><div><dt>TOOLS & METHODS</dt><dd>{project.tools}</dd></div><div><dt>TIMELINE</dt><dd>{project.timeline}</dd></div></dl>
    </div>
    <div className="shell case-feature"><ProjectPreview slug={project.slug} large/><div className="case-prototype-bar"><div><strong>Explore the interaction</strong><p>Try a complete task, then return to the design decisions behind it.</p></div><Link className="button-primary" href={`/lab/${project.slug}`}>Try app <ArrowUpRight size={17}/></Link></div></div>
    <div className="shell case-article-layout"><CaseNavigation slug={project.slug} sections={[
      { id: "challenge", label: "Overview" },
      ...(focused ? [
        { id: "framing", label: "Problem framing" },
        { id: "alternatives", label: "Design alternatives" },
        { id: "workflow", label: "Interaction flow" },
        { id: "iteration", label: "Iterations" },
        { id: "evidence-plan", label: "Testing plan" },
        { id: "ownership", label: "My role & AI use" },
      ] : [
        { id: "flow", label: "Experience flow" },
        { id: "decisions", label: "Design decisions" },
        { id: "iteration", label: "Iteration" },
        { id: "validation", label: "What’s next" },
      ]),
    ]}/><div className="case-article">
      <section tabIndex={-1} className="case-section" id="challenge"><p className="kicker">THE CHALLENGE</p><h2>Start with the right question.</h2><p className="case-question">{project.question}</p><p>{project.approach}</p><div className="case-context-note"><strong>Scope, not a claim.</strong><p>I'm exploring this problem through an independent concept. These are design hypotheses; I have not yet conducted formal interviews or measured outcomes.</p></div></section>
      {focused ? <DesignDeepDive slug={slug} /> : <>
      <section tabIndex={-1} className="case-section" id="flow"><p className="kicker">EXPERIENCE FLOW</p><h2>One clear task at a time.</h2><p>The current MVP focuses on a meaningful task with a working interaction path and clear boundaries.</p><div className="experience-list">{project.experience.map(item => <div key={item.title} className="experience-item"><div><h3>{item.title}</h3><p>{item.description}</p></div></div>)}</div><Link className="inline-link" href={`/lab/${project.slug}`}>Try this flow <ArrowUpRight size={18}/></Link></section>
      <section tabIndex={-1} className="case-section" id="decisions"><p className="kicker">DESIGN DECISIONS</p><h2>The reasoning behind the UI.</h2><p>Each decision is intended to solve a specific interaction problem, with a tradeoff worth testing.</p><div className="decision-list">{project.decisions.map(item => <details className="decision-disclosure" key={item.title}><summary><h3>{item.title}</h3></summary><div><p>{item.description}</p><p className="decision-tradeoff"><strong>Tradeoff</strong> — {item.tradeoff}</p></div></details>)}</div></section>
      <section tabIndex={-1} className="case-section" id="iteration"><p className="kicker">THE ITERATION</p><h2>What changed—and why.</h2><p>These refinements come from a design critique of the prototype, not from invented user interviews. They show the choices I made as the interaction became more concrete.</p><div className="iteration-grid">{project.iterations.map(item=><article className="iteration-card" key={item.before}><span>DESIGN REFINEMENT</span><div><small>BEFORE</small><p>{item.before}</p></div><div><small>NOW</small><p>{item.after}</p></div><footer><strong>Rationale:</strong> {item.why}</footer></article>)}</div></section>
      <section tabIndex={-1} className="case-section" id="validation"><p className="kicker">VALIDATION & NEXT STEPS</p><h2>What I still need to learn.</h2><p>{project.testing}</p><div className="task-panel"><h3>Planned usability tasks</h3><ul>{project.testTasks.map(item => <li key={item}>{item}</li>)}</ul></div><div className="limitations"><span>PROTOTYPE LIMITATIONS</span><p>{project.boundaries}</p></div></section></>}
    </div></div>
    <div className="shell next-project"><p className="kicker">NEXT PROJECT</p><Link href={`/projects/${other.slug}`}><span><small>{other.category}</small><strong>{other.title}</strong></span><ArrowRight size={26}/></Link></div>
  </main>;
}
