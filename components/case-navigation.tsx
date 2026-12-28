"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Section = { id: string; label: string };

export function CaseNavigation({ sections, slug }: { sections: Section[]; slug: string }) {
  const [active, setActive] = useState(sections[0].id);
  const mobile = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const targets = sections.map(({ id }) => document.getElementById(id));
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = sections[0].id;
      for (const target of targets) {
        if (target && target.getBoundingClientRect().top <= 180) current = target.id;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  const links = sections.map(({ id, label }) => (
    <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => {
      setActive(id);
      if (mobile.current) mobile.current.open = false;
      // Move keyboard focus out of the collapsed disclosure to the destination.
      requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
    }}>{label}</a>
  ));

  return <nav className="case-toc" aria-label="Case study sections">
    <div className="case-toc-desktop"><p className="kicker">In this case study</p>{links}</div>
    <details className="case-toc-mobile" ref={mobile} onKeyDown={event => {
      if (event.key === "Escape" && mobile.current?.open) {
        mobile.current.open = false;
        mobile.current.querySelector("summary")?.focus();
      }
    }}>
      <summary><span>On this page</span><strong>{sections.find(section => section.id === active)?.label}</strong></summary>
      <div>{links}</div>
    </details>
    <Link className="case-toc-prototype" href={`/lab/${slug}`}>Try the prototype <span aria-hidden="true">↗</span></Link>
  </nav>;
}
