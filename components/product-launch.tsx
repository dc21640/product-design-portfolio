'use client';

import '@/app/product-launch.css';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from '@/components/icons';
import { CaseStudySummary } from '@/components/case-study-summary';
import { LAUNCH_CONFIGS, type LaunchSlug } from '@/lib/launch-data';

export function ProductLaunch({ slug }: { slug: LaunchSlug }) {
  const cfg = LAUNCH_CONFIGS[slug];

  const pageRef = useRef<HTMLElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const heroDeviceWrapRef = useRef<HTMLDivElement>(null);
  const heroGlowRef = useRef<HTMLDivElement>(null);
  const heroHintRef = useRef<HTMLSpanElement>(null);

  const statementRef = useRef<HTMLElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const filmTrackRef = useRef<HTMLDivElement>(null);
  const filmProgressRef = useRef<HTMLDivElement>(null);
  const beatARef = useRef<HTMLDivElement>(null);
  const beatBRef = useRef<HTMLDivElement>(null);
  const beatCRef = useRef<HTMLDivElement>(null);
  const beatDRef = useRef<HTMLDivElement>(null);
  const highlightBarRef = useRef<HTMLDivElement>(null);
  const revealMaskRef = useRef<HTMLDivElement>(null);
  const starRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const reelSectionRef = useRef<HTMLElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reelInView, setReelInView] = useState(false);
  const [beatIndex, setBeatIndex] = useState(0);
  const [closerIdx, setCloserIdx] = useState(0);

  useEffect(() => {
    const section = reelSectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setReelInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.35 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !reelInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % cfg.highlights.length);
    }, 4400);
    return () => window.clearInterval(id);
  }, [paused, reelInView, cfg.highlights.length]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
        // 1. Hero macro reveal
        if (heroTrackRef.current && heroDeviceWrapRef.current) {
          gsap.set(heroDeviceWrapRef.current, { scale: 1.46, y: 24, rotateX: 6 });
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
            },
          });
          heroTl
            .to(heroDeviceWrapRef.current, { scale: 0.98, y: 0, rotateX: 0, ease: 'power2.out', duration: 0.82 }, 0)
            .to(heroGlowRef.current, { scale: 1.18, opacity: 0.92, ease: 'none', duration: 0.82 }, 0)
            .to(heroHintRef.current, { opacity: 0, ease: 'none', duration: 0.2 }, 0.04)
            .to(heroDeviceWrapRef.current, { scale: 0.96, ease: 'none', duration: 0.18 }, 0.82);
        }

        // 2. Statement word-brighten
        const words = wordRefs.current.filter((w): w is HTMLSpanElement => Boolean(w));
        if (statementRef.current && words.length > 0) {
          gsap.set(words, { opacity: 0.18 });
          gsap.to(words, {
            opacity: 1,
            stagger: 0.12,
            ease: 'none',
            scrollTrigger: {
              trigger: statementRef.current,
              start: 'top 72%',
              end: 'bottom 45%',
              scrub: 0.3,
            },
          });
        }

        // 3. Pinned continuous product film (4 beats, exact reverse scrub)
        if (filmTrackRef.current && beatARef.current && beatBRef.current && beatCRef.current && beatDRef.current) {
          gsap.set(filmProgressRef.current, { scaleX: 0 });
          gsap.set(beatARef.current, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, y: 0 });
          gsap.set(beatBRef.current, { opacity: 0, scale: 0.92, xPercent: -50, yPercent: -50, y: 36 });
          gsap.set(beatCRef.current, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50, y: 24 });
          gsap.set(beatDRef.current, { opacity: 0, yPercent: 112 });

          if (highlightBarRef.current) {
            gsap.set(highlightBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
          }
          if (revealMaskRef.current) {
            gsap.set(revealMaskRef.current, { clipPath: 'inset(0% 0% 0% 0%)' });
          }
          const stars = starRefs.current.filter((s): s is HTMLSpanElement => Boolean(s));
          if (stars.length > 0) {
            gsap.set(stars, { opacity: 0.22, scale: 0.85 });
          }

          const filmTl = gsap.timeline({
            scrollTrigger: {
              trigger: filmTrackRef.current,
              start: 'top 118px',
              end: 'bottom bottom',
              scrub: 0.35,
              onUpdate: (self) => {
                const p = self.progress;
                const next = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.76 ? 2 : 3;
                setBeatIndex((prev) => (prev === next ? prev : next));
              },
            },
          });

          filmTl.to(filmProgressRef.current, { scaleX: 1, ease: 'none', duration: 1 }, 0);

          // Beat A -> B
          filmTl
            .to(beatARef.current, { opacity: 0, scale: 0.92, y: -28, ease: 'power2.inOut', duration: 0.14 }, 0.2)
            .to(beatBRef.current, { opacity: 1, scale: 1, y: 0, ease: 'power2.out', duration: 0.16 }, 0.24);

          // Beat B -> C (with signature product-specific inner scrub!)
          filmTl
            .to(beatBRef.current, { opacity: 0, scale: 0.94, y: -24, ease: 'power2.inOut', duration: 0.12 }, 0.48)
            .to(beatCRef.current, { opacity: 1, scale: 1, y: 0, ease: 'power2.out', duration: 0.14 }, 0.51);

          if (highlightBarRef.current) {
            filmTl.to(highlightBarRef.current, { scaleX: 1, ease: 'none', duration: 0.16 }, 0.57);
          }
          if (revealMaskRef.current) {
            filmTl.to(
              revealMaskRef.current,
              { clipPath: 'inset(0% 0% 100% 0%)', ease: 'power2.inOut', duration: 0.18 },
              0.56
            );
          }
          if (stars.length > 0) {
            filmTl.to(stars, { opacity: 1, scale: 1, stagger: 0.025, ease: 'back.out(1.6)', duration: 0.12 }, 0.58);
          }

          // Beat C lifts + Beat D glides smoothly up from bottom
          filmTl
            .to(beatCRef.current, { y: -74, scale: 0.9, opacity: 0.94, ease: 'power2.inOut', duration: 0.18 }, 0.76)
            .to(beatDRef.current, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 0.2 }, 0.78);
        }
      });
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [slug]);

  const themeStyle = {
    '--pl-accent': cfg.accent,
    '--pl-accent-deep': cfg.accentDeep,
    '--pl-accent-glow': cfg.accentGlow,
    '--pl-on-accent': cfg.onAccent,
  } as CSSProperties;

  const closer = cfg.closerItems[closerIdx];

  return (
    <main id="main" tabIndex={-1} className="pl-page" style={themeStyle} ref={pageRef}>
      {/* Slim sticky project bar */}
      <div className="pl-bar" role="region" aria-label={`${cfg.name} launch navigation`}>
        <div className="pl-bar-inner">
          <a href="#top" className="pl-bar-brand">
            <span className="pl-bar-dot" aria-hidden="true" />
            {cfg.name}
          </a>
          <nav className="pl-bar-links" aria-label={`${cfg.name} sections`}>
            <a href="#highlights">Highlights</a>
            <a href="#feature-chapters">Product film</a>
            <a href="#closer-look">Closer look</a>
            <a href="#design-notes">Notes</a>
          </nav>
          <Link href={cfg.handoffHref} className="pl-bar-cta">
            Open app <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* 1. HERO REVEAL */}
      <div className="pl-hero-track" ref={heroTrackRef}>
        <section className="pl-hero-sticky" aria-labelledby={`pl-hero-${slug}`}>
          <div className="pl-glow pl-hero-glow" ref={heroGlowRef} aria-hidden="true" />
          <div className="pl-hero-copy">
            <h1 id={`pl-hero-${slug}`}>{cfg.heroTitle}</h1>
            <p>{cfg.heroSubtitle}</p>
          </div>
          <div className="pl-hero-device-wrap" ref={heroDeviceWrapRef}>
            <div className="pl-device pl-hero-device">
              <div
                className="pl-device-bezel"
                style={{ background: cfg.heroFrameBg, aspectRatio: cfg.heroAspect || '16 / 10' }}
              >
                <img
                  src={cfg.heroImage}
                  width={cfg.heroImageWidth}
                  height={cfg.heroImageHeight}
                  alt={cfg.heroImageAlt}
                  fetchPriority="high"
                  decoding="async"
                />
                <div className="pl-device-glint" aria-hidden="true" />
              </div>
            </div>
          </div>
          <span className="pl-hero-scroll-hint" ref={heroHintRef} aria-hidden="true">
            Scroll to reveal
          </span>
        </section>
      </div>

      {/* 30-SECOND RECRUITER SUMMARY */}
      <CaseStudySummary slug={slug} />

      {/* 2. HIGHLIGHTS REEL */}
      <section
        className="pl-highlights"
        id="highlights"
        ref={reelSectionRef}
        aria-labelledby={`pl-highlights-${slug}`}
      >
        <div className="pl-section-head">
          <p className="pl-eyebrow">Highlights</p>
          <h2 id={`pl-highlights-${slug}`}>{cfg.highlightsTitle}</h2>
        </div>

        <div
          className="pl-reel-viewport"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setActiveSlide((p) => (p + 1) % cfg.highlights.length);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setActiveSlide((p) => (p + cfg.highlights.length - 1) % cfg.highlights.length);
            }
          }}
        >
          <div
            className="pl-reel-track"
            style={{ transform: `translate3d(-${activeSlide * 100}%, 0, 0)` }}
          >
            {cfg.highlights.map((slide) => (
              <article key={slide.id} className="pl-reel-slide" aria-label={`${slide.tag} highlight`}>
                <div className="pl-reel-caption">
                  <span className="pl-reel-tag">{slide.tag}</span>
                  <h3>{slide.caption}</h3>
                </div>

                {slide.kind === 'zoom-image' && (
                  <>
                    <div className="pl-reel-media">
                      <img
                        src={slide.image}
                        alt={slide.imageAlt}
                        loading="lazy"
                        style={{
                          objectPosition: slide.imagePos || '50% 50%',
                          transform: `scale(${slide.imageScale || 1.05})`,
                        }}
                      />
                    </div>
                    <div className="pl-reel-scrim" aria-hidden="true" />
                  </>
                )}

                {slide.kind === 'split-card' && (
                  <div className="pl-reel-stage-split">
                    <img src={slide.image} alt={slide.imageAlt} className="pl-reel-stage-img" loading="lazy" />
                    <div className="pl-reel-card">
                      <h4>{slide.overlayTitle}</h4>
                      <p>{slide.overlayMeta}</p>
                      {slide.overlayAccent && <span className="pl-reel-card-badge">{slide.overlayAccent}</span>}
                    </div>
                  </div>
                )}

                {slide.kind === 'metric-poster' && (
                  <div className="pl-reel-poster">
                    <h4>{slide.overlayTitle}</h4>
                    <p>{slide.overlayMeta}</p>
                  </div>
                )}

                {slide.kind === 'phone-pair' && (
                  <div className="pl-reel-stage-split">
                    <div className="pl-reel-card">
                      <h4>{slide.overlayTitle}</h4>
                      <p>{slide.overlayMeta}</p>
                    </div>
                    <div className="pl-phone-cutout">
                      <img src={slide.mobileImage || slide.image} alt={slide.imageAlt} loading="lazy" />
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>

        <div className="pl-reel-controls">
          <div className="pl-reel-pill" role="group" aria-label="Highlight slides">
            {cfg.highlights.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="pl-dot-btn"
                aria-label={`Show ${item.tag} highlight`}
                aria-current={idx === activeSlide ? 'true' : undefined}
                onClick={() => setActiveSlide(idx)}
              />
            ))}
          </div>

          <div className="pl-reel-nav">
            <button
              type="button"
              className="pl-icon-btn"
              aria-label="Previous highlight"
              onClick={() => setActiveSlide((p) => (p + cfg.highlights.length - 1) % cfg.highlights.length)}
            >
              ‹
            </button>
            <button
              type="button"
              className="pl-icon-btn"
              aria-label={paused ? 'Play highlights autoplay' : 'Pause highlights autoplay'}
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? '▶' : '❚❚'}
            </button>
            <button
              type="button"
              className="pl-icon-btn"
              aria-label="Next highlight"
              onClick={() => setActiveSlide((p) => (p + 1) % cfg.highlights.length)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* 3. STATEMENT */}
      <section className="pl-statement" ref={statementRef} aria-label="Design thesis">
        <p>
          {cfg.statementWords.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              ref={(el) => {
                wordRefs.current[idx] = el;
              }}
              className={`pl-word ${idx >= cfg.statementAccentFrom ? 'pl-word--accent' : ''}`}
            >
              {word}
            </span>
          ))}
        </p>
      </section>

      {/* 4. PINNED PRODUCT FILM (Desktop continuous sequence, exact reverse scrub) */}
      <div className="pl-film-track" id="feature-chapters" ref={filmTrackRef}>
        <section className="pl-film-sticky" aria-label={`Interactive ${cfg.name} product film`}>
          <div className="pl-glow pl-film-glow" aria-hidden="true" />
          <div className="pl-film-header">
            <div className="pl-film-beat-label" aria-live="polite">
              <strong>{cfg.filmBeats[beatIndex].title}</strong>
              <span>{cfg.filmBeats[beatIndex].note}</span>
            </div>
            <div className="pl-film-progress" aria-hidden="true">
              <div className="pl-film-progress-fill" ref={filmProgressRef} />
            </div>
          </div>

          <div className="pl-device pl-film-device">
            <div className="pl-film-screen">
              {/* Product-specific continuous sequence */}
              {slug === 'clarity-ai' && (
                <>
                  <div ref={beatARef} className="pl-f-layer pl-f-card" style={{ top: '50%', left: '50%', width: 'min(560px, 84%)' }}>
                    <span className="pl-f-pill">Evidence search · No API required</span>
                    <p style={{ margin: '18px 0 0', fontSize: 28, fontWeight: 650, letterSpacing: '-0.03em', color: '#f7f7f5' }}>
                      What made verification difficult?
                    </p>
                    <p style={{ margin: '10px 0 0', fontSize: 14, color: '#a6a8ad' }}>
                      Searching across included local research notes…
                    </p>
                  </div>

                  <div ref={beatBRef} className="pl-f-layer pl-f-card" style={{ top: '50%', left: '50%', width: 'min(620px, 86%)' }}>
                    <span className="pl-f-pill">Scoped source collection</span>
                    <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
                      <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(122,184,245,0.1)', border: '1px solid rgba(122,184,245,0.45)', display: 'flex', justifyContent: 'space-between' }}>
                        <strong style={{ fontSize: 15 }}>Interview field notes · sample</strong>
                        <span style={{ fontSize: 12, color: '#7ab8f5' }}>Included</span>
                      </div>
                      <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.09)', display: 'flex', justifyContent: 'space-between', opacity: 0.6 }}>
                        <span style={{ fontSize: 15 }}>Archive draft notes</span>
                        <span style={{ fontSize: 12, color: '#a6a8ad' }}>Excluded</span>
                      </div>
                    </div>
                  </div>

                  <div ref={beatCRef} className="pl-f-layer pl-f-card" style={{ top: '50%', left: '50%', width: 'min(760px, 88%)' }}>
                    <span className="pl-f-pill">Retrieved supporting passage</span>
                    <div style={{ position: 'relative', marginTop: 16, padding: '16px 18px', borderRadius: 12, background: '#15171b', borderLeft: '3px solid #7ab8f5' }}>
                      <div
                        ref={highlightBarRef}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: 10,
                          background: 'rgba(210, 170, 92, 0.14)',
                          pointerEvents: 'none',
                        }}
                      />
                      <p style={{ position: 'relative', margin: 0, fontSize: 17, lineHeight: 1.55, color: '#f7f7f5' }}>
                        “Verification was difficult: a student described switching between three tabs while verifying information for an assignment.”
                      </p>
                    </div>
                  </div>

                  <div
                    ref={beatDRef}
                    className="pl-f-layer"
                    style={{ left: 28, right: 28, bottom: 24, padding: '20px 24px', borderRadius: 20, background: 'rgba(12,15,20,0.97)', border: '1px solid rgba(122,184,245,0.38)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}
                  >
                    <div>
                      <strong style={{ fontSize: 16, color: '#f7f7f5' }}>[S1] Interview field notes · sample</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a6a8ad' }}>Fictional sample document · Evidence search only — no AI model used</p>
                    </div>
                    <span className="pl-f-pill">Inline verified</span>
                  </div>
                </>
              )}

              {slug === 'muse' && (
                <>
                  <div ref={beatARef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: '88%' }}>
                    <div className="pl-f-grid-6" style={{ width: '100%' }}>
                      <img src="/demo-media/poster-01.jpg" alt="" className="pl-f-photo" style={{ aspectRatio: '4 / 5', maxHeight: 280, objectFit: 'cover' }} />
                      <img src="/demo-media/poster-02.jpg" alt="" className="pl-f-photo" style={{ aspectRatio: '4 / 5', maxHeight: 280, objectFit: 'cover' }} />
                      <img src="/editorial/street-1.jpg" alt="" className="pl-f-photo" style={{ aspectRatio: '4 / 5', maxHeight: 280, objectFit: 'cover' }} />
                    </div>
                  </div>

                  <div ref={beatBRef} className="pl-f-layer pl-f-card" style={{ top: '50%', left: '50%', width: 'min(580px, 84%)', textAlign: 'center' }}>
                    <span className="pl-f-pill">Save to board</span>
                    <p style={{ margin: '18px 0 0', fontSize: 34, fontWeight: 650, letterSpacing: '-0.03em' }}>Quiet structures</p>
                    <p style={{ margin: '8px 0 0', fontSize: 14.5, color: '#a6a8ad' }}>4 references · 1 direction note · Local autosave</p>
                  </div>

                  <div ref={beatCRef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: 'min(780px, 86%)' }}>
                    <img
                      src="/product-previews/muse-desktop.webp"
                      alt="Muse Studio canvas with arranged posters, textures, and sticky note."
                      style={{ width: '100%', height: 'auto', maxHeight: 420, objectFit: 'contain', borderRadius: 16, border: '1px solid rgba(255,255,255,0.14)', background: '#f3eee4' }}
                    />
                  </div>

                  <div
                    ref={beatDRef}
                    className="pl-f-layer"
                    style={{ left: 28, right: 28, bottom: 24, padding: '20px 24px', borderRadius: 20, background: 'rgba(18,15,12,0.97)', border: '1px solid rgba(217,164,122,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}
                  >
                    <div>
                      <strong style={{ fontSize: 16, color: '#f7f7f5' }}>Export Quiet structures</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a6a8ad' }}>Rendered directly in browser · Full undo/redo history preserved</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span className="pl-f-pill">PNG</span>
                      <span className="pl-f-pill">JSON backup</span>
                    </div>
                  </div>
                </>
              )}

              {slug === 'exposure' && (
                <>
                  <div ref={beatARef} className="pl-f-layer pl-f-grid-6" style={{ top: '50%', left: '50%' }}>
                    {['street-1.jpg', 'street-2.jpg', 'street-3.jpg', 'street-4.jpg', 'street-5.jpg', 'street-6.jpg'].map((f) => (
                      <img key={f} src={`/editorial/${f}`} alt="" className="pl-f-photo" />
                    ))}
                  </div>

                  <div ref={beatBRef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: 'min(760px, 82%)' }}>
                    <img
                      src="/editorial/street-1.jpg"
                      alt="Full-frame Fit mode review of street photograph."
                      style={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 14, border: '1px solid rgba(255,255,255,0.16)', background: '#0e0e0f' }}
                    />
                  </div>

                  <div ref={beatCRef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: 'min(760px, 84%)', textAlign: 'center' }}>
                    <img
                      src="/editorial/street-5.jpg"
                      alt="Selected street photograph rated 5 stars."
                      style={{ width: 'auto', maxWidth: '100%', maxHeight: 330, margin: '0 auto', display: 'block', borderRadius: 14, border: '1px solid rgba(230,194,128,0.45)', background: '#0e0e0f' }}
                    />
                    <div style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 10, padding: '10px 22px', borderRadius: 999, background: '#17171a', border: '1px solid rgba(230,194,128,0.45)' }}>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <span
                          key={i}
                          ref={(el) => {
                            starRefs.current[i] = el;
                          }}
                          style={{ fontSize: 22, color: '#e6c280', display: 'inline-block' }}
                        >
                          ★
                        </span>
                      ))}
                      <span style={{ marginLeft: 8, fontSize: 13, fontWeight: 650, color: '#f7f7f5' }}>PICK · street_005.jpg</span>
                    </div>
                  </div>

                  <div
                    ref={beatDRef}
                    className="pl-f-layer"
                    style={{ left: 28, right: 28, bottom: 24, padding: '20px 24px', borderRadius: 20, background: 'rgba(18,16,12,0.97)', border: '1px solid rgba(230,194,128,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}
                  >
                    <div>
                      <strong style={{ fontSize: 16, color: '#f7f7f5' }}>Delivery package ready</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a6a8ad' }}>Untouched original bytes from IndexedDB + CSV manifest</p>
                    </div>
                    <span className="pl-f-pill">Export ZIP</span>
                  </div>
                </>
              )}

              {slug === 'roll' && (
                <>
                  <div ref={beatARef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: '82%' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                      {[
                        { name: 'Daven', img: 'street-5.jpg' },
                        { name: 'Maya', img: 'street-2.jpg' },
                        { name: 'Jordan', img: 'street-4.jpg' },
                        { name: 'Sam', img: 'street-6.jpg' },
                      ].map((f) => (
                        <div key={f.name} style={{ padding: 10, borderRadius: 16, background: '#141312', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <img src={`/editorial/${f.img}`} alt="" style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 10, display: 'block' }} />
                          <p style={{ margin: '8px 0 0', fontSize: 13, fontWeight: 600, color: '#f29c64', textAlign: 'center' }}>{f.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div ref={beatBRef} className="pl-f-layer pl-f-card" style={{ top: '50%', left: '50%', width: 'min(580px, 84%)', textAlign: 'center' }}>
                    <span className="pl-f-pill">Shared private album</span>
                    <p style={{ margin: '18px 0 0', fontSize: 34, fontWeight: 650, letterSpacing: '-0.03em' }}>Blacksburg Autumn</p>
                    <p style={{ margin: '8px 0 0', fontSize: 14.5, color: '#a6a8ad' }}>4 Demo Friends · Browser-local demo · Zero public likes</p>
                  </div>

                  <div ref={beatCRef} className="pl-f-layer" style={{ top: '50%', left: '50%', width: 'min(740px, 84%)' }}>
                    <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(242,156,100,0.45)' }}>
                      <img src="/editorial/street-5.jpg" alt="Blacksburg Autumn revealed evening photo." style={{ width: '100%', maxHeight: 390, objectFit: 'cover', display: 'block' }} />
                      <div
                        ref={revealMaskRef}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(180deg, #171310 0%, #0d0b09 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#f29c64',
                          fontSize: 18,
                          fontWeight: 650,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                        }}
                      >
                        Developing Roll…
                      </div>
                    </div>
                  </div>

                  <div
                    ref={beatDRef}
                    className="pl-f-layer"
                    style={{ left: 28, right: 28, bottom: 24, padding: '20px 24px', borderRadius: 20, background: 'rgba(18,14,11,0.97)', border: '1px solid rgba(242,156,100,0.42)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}
                  >
                    <div>
                      <strong style={{ fontSize: 16, color: '#f7f7f5' }}>Blacksburg Autumn · Recap ready</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a6a8ad' }}>Canvas PNG recap export · Local demo only (no cloud sync)</p>
                    </div>
                    <span className="pl-f-pill">Export recap</span>
                  </div>
                </>
              )}

              <div className="pl-device-glint" aria-hidden="true" />
            </div>
          </div>
        </section>
      </div>

      {/* Mobile & Reduced-Motion Stacked Stills */}
      <section className="pl-mobile-film" aria-label={`${cfg.name} product journey`}>
        <p className="pl-eyebrow">The flow</p>
        <h2 style={{ margin: 0, fontSize: 'clamp(30px, 7vw, 42px)', letterSpacing: '-0.035em' }}>
          {cfg.mobileFilmTitle}
        </h2>
        <div className="pl-mobile-film-list">
          {cfg.mobileFilmStills.map((still) => (
            <article key={still.step} className="pl-mobile-frame">
              <p className="pl-mobile-frame-step">{still.step}</p>
              <h3>{still.title}</h3>
              {still.image && <img src={still.image} alt={still.alt || ''} loading="lazy" />}
              {still.body && <p>{still.body}</p>}
            </article>
          ))}
        </div>
      </section>

      {/* 5. CLOSER LOOK */}
      <section className="pl-closer" id="closer-look" aria-labelledby={`pl-closer-${slug}`}>
        <div className="pl-closer-inner">
          <div className="pl-section-head" style={{ width: '100%' }}>
            <p className="pl-eyebrow">Closer look</p>
            <h2 id={`pl-closer-${slug}`}>{cfg.closerTitle}</h2>
          </div>

          <div className="pl-closer-layout">
            <div
              className="pl-closer-list"
              role="tablist"
              aria-label={`Inspect ${cfg.name} interface details`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + 1) % cfg.closerItems.length);
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setCloserIdx((i) => (i + cfg.closerItems.length - 1) % cfg.closerItems.length);
                }
              }}
            >
              {cfg.closerItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === closerIdx}
                  className="pl-closer-btn"
                  onClick={() => setCloserIdx(idx)}
                >
                  <strong>{item.label}</strong>
                  <span>{item.summary}</span>
                </button>
              ))}
            </div>

            <div
              className="pl-closer-stage"
              role="tabpanel"
              aria-live="polite"
              style={{ aspectRatio: cfg.closerAspect || '16 / 10', background: cfg.heroFrameBg }}
            >
              <img
                src={cfg.closerImage}
                alt={cfg.closerImageAlt}
                className="pl-closer-img"
                style={{
                  transformOrigin: closer.origin,
                  transform: `scale(${closer.scale})`,
                }}
                loading="lazy"
              />
              <div className="pl-closer-caption">
                <span>{closer.summary}</span>
                <small>{closer.callout}</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SUMMARY BENTO GRID (2x3 Balanced) */}
      <section className="pl-bento" aria-labelledby={`pl-bento-${slug}`}>
        <div className="pl-bento-inner">
          <div className="pl-section-head" style={{ width: '100%' }}>
            <p className="pl-eyebrow">At a glance</p>
            <h2 id={`pl-bento-${slug}`}>{cfg.bentoTitle}</h2>
          </div>

          <div className="pl-bento-grid">
            {cfg.bento.map((tile) => (
              <article key={tile.title} className="pl-tile">
                <div className={`pl-tile-value ${tile.accent ? 'pl-tile-value--accent' : ''}`}>
                  {tile.value}
                </div>
                <div>
                  <h3>{tile.title}</h3>
                  <p>{tile.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. HANDOFF */}
      <section className="pl-handoff" id="experience-the-app" aria-labelledby={`pl-handoff-${slug}`}>
        <div className="pl-glow pl-handoff-glow" aria-hidden="true" />
        <div className="pl-handoff-inner">
          <div className="pl-device pl-handoff-device">
            <div
              className="pl-device-bezel"
              style={{ background: cfg.heroFrameBg, aspectRatio: cfg.heroAspect || '16 / 10' }}
            >
              <img src={cfg.handoffImage} alt={cfg.handoffImageAlt} loading="lazy" />
              <div className="pl-device-glint" aria-hidden="true" />
            </div>
          </div>
          <h2 id={`pl-handoff-${slug}`}>{cfg.handoffHeadline}</h2>
          <Link href={cfg.handoffHref} className="pl-handoff-cta">
            {cfg.handoffCta} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      {/* 8. DESIGN NOTES */}
      <section className="pl-notes" id="design-notes" aria-labelledby={`pl-notes-${slug}`}>
        <div className="pl-notes-inner">
          <p className="pl-eyebrow">Design notes</p>
          <h2 id={`pl-notes-${slug}`} style={{ margin: 0, fontSize: 'clamp(28px, 3vw, 40px)', letterSpacing: '-0.03em' }}>
            Reasoning and boundaries.
          </h2>
          <div className="pl-notes-grid">
            <div className="pl-notes-col">
              <h3>Problem</h3>
              <p>{cfg.notesProblem}</p>
            </div>
            <div className="pl-notes-col">
              <h3>Key decisions</h3>
              <ul>
                {cfg.notesDecisions.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="pl-notes-col">
              <h3>Honest limitations</h3>
              <ul>
                {cfg.notesLimitations.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pl-notes-meta">
            <span>{cfg.notesMeta}</span>
            <div className="pl-notes-links">
              <Link href={cfg.mobileConceptHref}>Explore mobile concept</Link>
              {cfg.studyHref && <Link href={cfg.studyHref}>Usability study kit</Link>}
              <Link href={cfg.nextHref}>{cfg.nextLabel}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
