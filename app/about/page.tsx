import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "@/components/icons";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Daven Corrielus — Virginia Tech Industrial Engineering (CS minor), photographer, and product designer seeking Summer 2027 internships.",
};
export default function About() {
  return <main id="main" tabIndex={-1} className="about-page shell">
    <Link className="back-link" href="/#work"><ArrowLeft size={17}/> Selected work</Link>
    <div className="about-layout">
      <div className="about-heading"><p className="kicker">About Daven</p><h1>Systems thinking.<br/>Photographer’s eye.</h1></div>
      <div className="about-copy">
        <p className="about-lead">I like finding the simple idea inside a complicated problem.</p>
        <p>I’m studying Industrial Engineering with a minor in Computer Science at Virginia Tech. Engineering teaches me to work through constraints and understand how a system fits together. Computer science gives me the tools to turn design decisions into working products.</p>
        <p>As a professional photographer, I pay attention to what people notice, how they respond, and the story a frame tells. Composition and visual hierarchy guide the eye; timing and context shape how an image feels. I bring that same care to interfaces, thinking about what someone needs to see and do next.</p>
        <p>Product design brings those perspectives together. I enjoy making complex workflows feel clear, then building interactive web prototypes and high-fidelity mobile concepts to explore how each experience adapts across devices. My current independent work spans research, transit, creative exploration, photography, and shared mobile memories—everyday problems I want to understand better.</p>
        <div className="about-info">
          <div><span>Education</span><strong>Virginia Tech</strong><p>B.S. Industrial & Systems Engineering; Computer Science minor · Expected May 2028</p></div>
          <div><span>Interests</span><strong>AI products, information design, mobility</strong><p>Plus photography and tools that make creative work easier.</p></div>
          <div><span>Opportunities</span><strong>Summer 2027</strong><p>Product Design, UX Design, and Design Engineering internships.</p></div>
        </div>
        <div className="about-actions"><a className="button-primary" href={site.resumeUrl} target="_blank" rel="noopener noreferrer"><span className="btn-label"><span>Read my résumé</span></span> <ArrowUpRight size={17}/></a><a className="button-text" href={`mailto:${site.email}`}>Get in touch <ArrowUpRight size={17}/></a></div>
      </div>
    </div>
  </main>;
}
