import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductLaunch } from "@/components/product-launch";
import { TransitFlowLaunch } from "@/components/transitflow-launch";
import { getProject, projects } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return { title: p?.title ?? "Project", description: p?.summary };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  if (project.slug === "transitflow") return <TransitFlowLaunch />;
  return <ProductLaunch slug={project.slug} />;
}
