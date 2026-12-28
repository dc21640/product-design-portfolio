import Link from "next/link";
import { projects, type Project } from "@/lib/site";

const introductions:Record<Project["slug"],string>={
 "clarity-ai":"Search notes, inspect sources, and save evidence.",
 transitflow:"Compare trips using published Blacksburg bus schedules.",
 muse:"Collect references and arrange a creative direction.",
 exposure:"Select photos, review frames, and prepare delivery."
};
export function AppGuide({slug}:{slug:Project["slug"]}) {
 const project=projects.find(p=>p.slug===slug)!;
 return <nav className="product-backbar" aria-label="Portfolio navigation">
   <div className="product-backbar-context"><strong>{project.title}</strong><p>{introductions[slug]}</p></div>
   <div className="product-backbar-links"><Link href="/#work">← Portfolio</Link><Link href={`/projects/${slug}`}>Case study</Link><a href="#app-workspace">Open workspace<span aria-hidden="true"> ↓</span></a></div>
 </nav>;
}
