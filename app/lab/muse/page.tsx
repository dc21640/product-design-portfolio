import "@/app/muse.css";
import type { Metadata } from "next";
import { MuseApp } from "@/components/muse-app";
import { AppGuide } from "@/components/app-guide";
export const metadata: Metadata = { title: "Muse — Interactive app" };
export default function Page() {
  return <main id="main" tabIndex={-1} className="product-page"><h1 className="sr-only">Muse visual inspiration</h1><AppGuide slug="muse"/><div id="app-workspace" tabIndex={-1}><MuseApp/></div></main>;
}
