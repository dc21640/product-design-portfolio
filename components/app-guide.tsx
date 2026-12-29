import Link from "next/link";
import { projects, type Project } from "@/lib/site";

type GuideConfig = {
  headline: string;
  summary: string;
  steps: string[];
  tryFirst: string;
  dataNote: string;
};

export const appGuides: Record<Project["slug"], GuideConfig> = {
  "clarity-ai": {
    headline: "Research with evidence you can inspect.",
    summary: "Add research material, ask a question, and explore the passages supporting your findings.",
    steps: ["Add sources", "Ask a question", "Inspect evidence", "Save findings"],
    tryFirst: "Search a sample question or add your own text, then click any citation to inspect the original passage.",
    dataNote: "Sources and saved findings stay in this browser. Evidence search runs without an AI model; sample sources are fictional.",
  },
  muse: {
    headline: "Find inspiration. Make it yours.",
    summary: "Collect images, build a moodboard, and bring your ideas together on a creative canvas.",
    steps: ["Discover", "Save to board", "Arrange", "Export"],
    tryFirst: "Save any reference to a board, open Studio to drag and resize elements, then export a PNG or JSON backup.",
    dataNote: "Boards and personal uploads stay strictly in this browser. Clearing site storage removes saved work.",
  },
  exposure: {
    headline: "From your camera roll to your final selects.",
    summary: "Import a shoot, review your photographs, and prepare a polished collection for delivery.",
    steps: ["Import", "Review", "Select", "Proof", "Export"],
    tryFirst: "Click any photo to open full-size Review (arrows, 1–5, P, X), try Preview as Client in Proofing, then export originals.",
    dataNote: "Original files stay in IndexedDB inside this browser. Client proofing is a local simulation with no cloud sharing.",
  },
  transitflow: {
    headline: "Find your way around Blacksburg.",
    summary: "Choose where you're traveling from and to, then compare scheduled bus journeys.",
    steps: ["Choose stops", "Find a journey", "Explore route"],
    tryFirst: "Pick a starting and destination stop to compare scheduled trips, or try the labeled sample scenario in Network details.",
    dataNote: "Independent prototype using published Blacksburg Transit GTFS schedules — not live bus tracking or real-time alerts.",
  },
};

export function AppGuide({ slug }: { slug: Project["slug"] }) {
  const project = projects.find((p) => p.slug === slug)!;
  const guide = appGuides[slug];
  return (
    <nav className="product-backbar" aria-label="Portfolio navigation">
      <div className="product-backbar-top">
        <div className="product-backbar-context">
          <strong>{project.title}</strong>
          <span className="product-guide-headline">{guide.headline}</span>
          <p>{guide.summary}</p>
        </div>
        <div className="product-backbar-links">
          <Link href="/#work">← Portfolio</Link>
          <Link href={`/projects/${slug}`}>Case study</Link>
          <a href="#app-workspace">
            Open workspace<span aria-hidden="true"> ↓</span>
          </a>
        </div>
      </div>
      <div className="product-guide-row">
        <ol className="product-guide-steps" aria-label={`${project.title} workflow`}>
          {guide.steps.map((step, index) => (
            <li key={step}>
              <span>{step}</span>
              {index < guide.steps.length - 1 && <i aria-hidden="true">→</i>}
            </li>
          ))}
        </ol>
        <details className="product-guide-disclosure">
          <summary>Quick guide</summary>
          <div className="product-guide-panel">
            <p>
              <strong>Start here:</strong> {guide.tryFirst}
            </p>
            <p className="product-guide-note">{guide.dataNote}</p>
          </div>
        </details>
      </div>
    </nav>
  );
}
