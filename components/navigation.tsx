"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "@/components/icons";
import { site } from "@/lib/site";

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 621px)");
    const onResize = () => { if (desktop.matches) setOpen(false); };
    window.addEventListener("keydown", onEscape);
    document.addEventListener("pointerdown", onPointer);
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onEscape);
      document.removeEventListener("pointerdown", onPointer);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);
  const onWork = pathname === "/" || pathname.startsWith("/projects/") || pathname.startsWith("/lab/") || pathname.startsWith("/study/");
  const onMobile = pathname.startsWith("/mobile");

  return <header className="site-header" ref={header} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className="shell nav-inner">
      <Link href="/" className="wordmark" aria-label="Daven Corrielus — home" onClick={() => setOpen(false)}>
        <span className="wordmark-monogram" aria-hidden="true">dc<span>.</span></span>
        <span className="wordmark-name">Daven Corrielus</span>
      </Link>
      <button ref={toggle} className="menu-toggle" type="button" aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen(!open)}>
        <span>{open ? "Close" : "Menu"}</span><span className="menu-icon" aria-hidden="true">{open ? "×" : "+"}</span>
      </button>
      <nav id="primary-navigation" className={`nav-links ${open ? "nav-open" : ""}`} aria-label="Main navigation">
        <Link className={onWork ? "active" : ""} aria-current={onWork ? "location" : undefined} href="/#work" onClick={() => {
          setOpen(false);
          if (pathname === "/") document.getElementById("work")?.focus({ preventScroll: true });
        }}>Work</Link>
        <Link className={onMobile ? "active" : ""} aria-current={onMobile ? "page" : undefined} href="/mobile" onClick={() => setOpen(false)}>Mobile</Link>
        <Link className={pathname === "/about" ? "active" : ""} aria-current={pathname === "/about" ? "page" : undefined} href="/about" onClick={() => setOpen(false)}>About</Link>
        <a href={site.resumeUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>Résumé <span className="nav-external" aria-hidden="true">↗</span></a>
        <a className="nav-contact" href={`mailto:${site.email}`} onClick={() => setOpen(false)}>Contact <ArrowUpRight size={16}/></a>
      </nav>
    </div>
  </header>;
}
