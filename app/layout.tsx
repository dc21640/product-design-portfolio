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

const portfolioFont = localFont({src:"../public/fonts/geist-latin.woff2",weight:"100 900",display:"swap",variable:"--font-portfolio",adjustFontFallback:"Arial"});

export const metadata: Metadata = {
  metadataBase: new URL("https://product-design-portfolio-red.vercel.app"),
  title: { default: `${site.name} — Product Design & Design Engineering`, template: `%s — ${site.name}` },
  description:
    "Product design and engineering portfolio of Daven Corrielus (Virginia Tech). Seeking Summer 2027 Product Design & Design Engineering internships.",
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — Product Design & Design Engineering`,
    description:
      "Product design and engineering portfolio of Daven Corrielus. Interactive web apps, mobile concepts, and launch case studies.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Product Design & Design Engineering`,
    description:
      "Product design and engineering portfolio of Daven Corrielus. Seeking Summer 2027 internships.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={portfolioFont.variable}><body id="top"><a className="skip-link" href="#main">Skip to content</a><Navigation/>{children}<Footer/><PortfolioMotion/></body></html>;
}
