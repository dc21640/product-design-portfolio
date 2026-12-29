import { ArrowUpRight } from "@/components/icons";
import Link from "next/link";

export function AboutPreview() {
  return <section className="about-preview shell" aria-labelledby="about-preview-title">
    <div><p className="kicker">Behind the work</p><h2 id="about-preview-title">Systems thinking.<br/>Photographer’s eye.</h2></div>
    <div className="about-preview-copy"><p>I’m Daven, studying Industrial Engineering and Computer Science at Virginia Tech. Engineering shapes how I work through constraints. Photography shapes what I notice—and how I guide someone’s attention.</p><Link className="button-secondary" href="/about"><span className="btn-label"><span>More about me</span></span> <ArrowUpRight size={18}/></Link></div>
  </section>;
}
