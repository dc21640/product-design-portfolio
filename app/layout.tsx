import type { Metadata } from "next";
import localFont from "next/font/local";
import { Navigation } from "@/components/navigation";
import { PortfolioMotion } from "@/components/portfolio-motion";
import { Footer } from "@/components/footer";
import { site } from "@/lib/site";
import "./portfolio-tokens.css";
import "./globals.css";
import "./creative-polish.css";
import "./interview-ready.css";
import "./hero-refinement.css";
import "./portfolio-interactions.css";
import "./portfolio-motion.css";
import "leaflet/dist/leaflet.css";

const portfolioFont = localFont({src:"../public/fonts/geist-latin.woff2",weight:"100 900",display:"swap",variable:"--font-portfolio",adjustFontFallback:"Arial"});

export const metadata: Metadata = {
  title: { default: `${site.name} — Product Design`, template: `%s — ${site.name}` },
  description: "A selection of product design explorations by Daven Corrielus. Thoughtful interfaces, engineering, and emerging technology.",
  openGraph: { title: `${site.name} — Product Design`, description: "Selected product design projects and interactive prototypes." },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={portfolioFont.variable}><body id="top"><a className="skip-link" href="#main">Skip to content</a><Navigation/>{children}<Footer/><PortfolioMotion/></body></html>;
}
