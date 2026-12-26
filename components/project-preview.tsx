import Link from 'next/link';
import Image from 'next/image';
import type {Project} from '@/lib/site';
import {ArrowUpRight} from './icons';
const names:Record<Project['slug'],string>={'clarity-ai':'Clarity AI',transitflow:'TransitFlow',muse:'Muse',exposure:'Exposure'};
export function ProjectPreview({slug,large=false}:{slug:Project['slug'];large?:boolean}){
 return <div className={`app-preview preview-${slug} ${large?'project-art-large':''}`}><header><span>{names[slug]}</span><span aria-hidden="true">Open project ↗</span></header><picture><source media="(max-width: 620px)" srcSet={`/design-review/after/preview-${slug}-390.png`}/><Image src={`/design-review/after/preview-${slug}-900.png`} width={900} height={600} sizes={large?'(max-width: 800px) 90vw, 1100px':'(max-width: 800px) 90vw, 700px'} alt={`${names[slug]} redesigned application — actual responsive screenshot`}/></picture></div>;
}
export function ProjectCard({project}:{project:Project}){
 return <article id={`project-${project.slug}`} className={`featured-project project-theme-${project.slug}`} aria-labelledby={`title-${project.slug}`}><Link href={`/projects/${project.slug}`} className="featured-project-visual" aria-label={`View ${project.title} project case study`}><ProjectPreview slug={project.slug}/></Link><div className="featured-project-info"><div className="project-topline"><span>{project.category}</span><span>{project.year}</span></div><div><p className="project-status"><span className="status-mark" aria-hidden="true"/> IN PROGRESS</p><h3 id={`title-${project.slug}`}>{project.title}</h3><p className="project-headline">{project.headline}</p><p className="project-summary">{project.summary}</p></div><div className="project-actions"><Link className="project-link" href={`/projects/${project.slug}`} aria-label={`View case study: ${project.title}`}>View case study <ArrowUpRight size={19}/></Link><Link className="project-demo-link" href={`/lab/${project.slug}`} aria-label={`Try app: ${project.title}`}>Try app <ArrowUpRight size={17}/></Link></div></div></article>;
}
