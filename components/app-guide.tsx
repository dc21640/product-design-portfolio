import type { Project } from "@/lib/site";

const guides: Record<Project["slug"], { title: string; task: string; note: string }> = {
  "clarity-ai": {
    title: "Follow an answer back to its source.",
    task: "Choose a suggested question, select Analyze sources, then open a citation to inspect the supporting passage.",
    note: "Start with the fictional sample notes or import your own text. Source search works without an AI key.",
  },
  transitflow: {
    title: "Find your way across Blacksburg.",
    task: "Search for a stop, choose Start here and Go here, then select a departure time to find scheduled bus routes.",
    note: "Published timetable data, not live arrivals. If the feed is unavailable, the app will explain what could not load.",
  },
  muse: {
    title: "Turn a reference into a direction.",
    task: "Open an image in Discover, save it to a board, then open Studio to arrange your references and export a PNG.",
    note: "Sample imagery is included. Boards and imported images stay in this browser; no account is needed.",
  },
  exposure: {
    title: "Make a small, deliberate edit.",
    task: "Review a sample frame, give it a rating and mark it as a pick. Open Client preview, then export your selected photos.",
    note: "Try the included photos first. Ratings and comments stay on this device; client preview is a local simulation.",
  },
};

export function AppGuide({ slug }: { slug: Project["slug"] }) {
  const guide = guides[slug];
  return <aside className={`app-guide project-theme-${slug}`} aria-labelledby="app-guide-title">
    <div><p className="kicker">A GOOD PLACE TO START</p><h2 id="app-guide-title">{guide.title}</h2></div>
    <div><p>{guide.task}</p><small>{guide.note}</small></div>
    <a href="#app-workspace" className="app-guide-link">Go to workspace <span aria-hidden="true">↓</span></a>
  </aside>;
}
