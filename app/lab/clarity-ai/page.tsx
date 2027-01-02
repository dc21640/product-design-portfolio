import "@/app/clarity.css";
import type { Metadata } from "next";
import { ClarityLab } from "@/components/clarity-lab";
import { AppGuide } from "@/components/app-guide";
export const metadata: Metadata = {
  title: "Clarity AI — Interactive app",
  description:
    "Source-first research workspace with browser-local PDF, TXT, and Markdown uploads, page-level citations, two-source comparison, and Markdown export.",
};
export default function Page() {
  return <main id="main" tabIndex={-1} className="product-page"><h1 className="sr-only">Clarity AI research assistant</h1><AppGuide slug="clarity-ai"/><div id="app-workspace" tabIndex={-1}><ClarityLab/></div></main>;
}
