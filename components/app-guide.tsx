import Link from "next/link";
import { projects, type Project } from "@/lib/site";
export function AppGuide({slug}:{slug:Project["slug"]}) {
 const project=projects.find(p=>p.slug===slug)!;
 return <nav className="product-backbar" aria-label="Portfolio navigation"><Link href="/#work">← Portfolio</Link><span>{project.title}</span><Link href={`/projects/${slug}`}>Design case study ↗</Link></nav>;
}
