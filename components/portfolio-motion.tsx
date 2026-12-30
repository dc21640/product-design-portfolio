"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const HERO_SELECTORS = [
  ".hero-discipline",
  ".refined-hero h1",
  ".refined-hero-description",
  ".refined-hero-actions",
  ".hero-footnote",
];

const REVEAL_SELECTORS = [
  ".refined-project-index",
  ".section-intro > *",
  ".ps-collection-bar > *",
  ".ps-copy > *",
  ".ps-media",
  ".dd-head > *",
  ".fc-head > *",
  ".fa-reveal-head > *",
  ".fa-hero-stage",
  ".fa-problem-inner > *",
  ".fa-why-item",
  ".fa-handoff-inner > *",
  ".case-hero-cinematic-grid > div",
  ".case-media-pair",
  ".work-card-heading > *",
  ".work-card-visual figure",
  ".work-card-copy > *",
  ".about-preview > div",
  ".about-heading > *",
  ".about-copy > p",
  ".about-info > div",
  ".about-actions",
  ".case-hero-grid > div",
  ".case-facts > div",
  ".case-feature",
  ".case-section > h2",
  ".case-section > p",
  ".flow-steps > li",
  ".ownership-list > li",
  ".task-row",
  ".case-comparison > figure",
  ".case-screen",
  ".iteration-card",
  ".framing-layout > div",
  ".design-option",
  ".study-intro",
  ".study-columns > *",
  ".next-project > a",
  ".site-footer .footer-grid > div",
  ".product-backbar",
];

const MAGNETIC_SELECTOR =
  ".button-primary, .button-secondary, .work-card-case, .study-primary, .study-secondary, .study-try";

// Progressive enhancement: content stays visible without JS and during every delay.
export function PortfolioMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const animations = new Map<Element, Animation>();
    const cleanups: Array<() => void> = [];
    let observer: IntersectionObserver | undefined;
    let rafId = 0;

    const header = document.querySelector<HTMLElement>(".site-header");
    const updateHeader = () => {
      if (!header) return;
      if (window.scrollY > 24) header.dataset.scrolled = "true";
      else delete header.dataset.scrolled;
    };

    const resetParallaxVars = () => {
      const hero = document.querySelector<HTMLElement>(".refined-hero");
      if (hero) {
        hero.style.removeProperty("--hero-parallax");
        hero.style.removeProperty("--hero-scale");
        hero.style.removeProperty("--hero-content-shift");
        hero.style.removeProperty("--hero-content-opacity");
      }
      document.querySelectorAll<HTMLElement>(".work-card-preview").forEach((el) => {
        el.style.removeProperty("--parallax-y");
      });
      document.querySelectorAll<HTMLElement>(".work-card-heading").forEach((el) => {
        el.style.removeProperty("--title-y");
      });
      document.querySelectorAll<HTMLElement>(".case-feature .product-screenshot").forEach((el) => {
        el.style.removeProperty("--feature-y");
        el.style.removeProperty("--feature-scale");
      });
      document.querySelectorAll<HTMLElement>(".ps-stage").forEach((el) => {
        el.style.removeProperty("--ps-front-y");
        el.style.removeProperty("--ps-back-y");
      });
    };

    const stop = () => {
      observer?.disconnect();
      observer = undefined;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      animations.forEach((animation) => animation.cancel());
      animations.clear();
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
      resetParallaxVars();
    };

    const start = () => {
      stop();
      updateHeader();

      if (reducedQuery.matches || !("IntersectionObserver" in window)) return;

      const tokens = getComputedStyle(document.documentElement);
      const duration = parseFloat(tokens.getPropertyValue("--motion-reveal")) || 760;
      const stagger = parseFloat(tokens.getPropertyValue("--motion-stagger")) || 100;
      const desktopDistance = parseFloat(tokens.getPropertyValue("--motion-distance")) || 64;
      const mobileDistance = parseFloat(tokens.getPropertyValue("--motion-distance-sm")) || 40;
      const easing = tokens.getPropertyValue("--motion-ease").trim() || "cubic-bezier(.16,1,.3,1)";
      const isCompact = window.innerWidth < 621;

      // 1. Sequenced hero entrance on mount
      const heroBackdrop = document.querySelector<HTMLElement>(".hero-backdrop");
      if (heroBackdrop) {
        const bgAnim = heroBackdrop.animate(
          [
            { transform: "translate3d(0, 0, 0) scale(1.12)" },
            { transform: "translate3d(0, 0, 0) scale(1.06)" },
          ],
          { duration: 1100, easing, fill: "backwards" }
        );
        animations.set(heroBackdrop, bgAnim);
        bgAnim.onfinish = () => animations.delete(heroBackdrop);
      }

      const heroNodes = HERO_SELECTORS.map((sel) =>
        document.querySelector<HTMLElement>(sel)
      ).filter((el): el is HTMLElement => Boolean(el));

      heroNodes.forEach((node, index) => {
        if (node.contains(document.activeElement)) return;
        const isHeadline = node.matches("h1");
        const travel = isHeadline ? (isCompact ? 38 : 58) : isCompact ? 28 : 42;
        const keyframes: Keyframe[] = isHeadline
          ? [
              {
                opacity: 0.14,
                transform: `translate3d(0, ${travel}px, 0)`,
                clipPath: "inset(0 0 18% 0)",
              },
              {
                opacity: 1,
                transform: "translate3d(0, 0, 0)",
                clipPath: "inset(0 0 0 0)",
              },
            ]
          : [
              { opacity: 0.12, transform: `translate3d(0, ${travel}px, 0)` },
              { opacity: 1, transform: "translate3d(0, 0, 0)" },
            ];
        const animation = node.animate(keyframes, {
          duration: isHeadline ? duration + 100 : duration,
          delay: index * stagger,
          easing,
          fill: "backwards",
        });
        animations.set(node, animation);
        animation.onfinish = () => animations.delete(node);
      });

      // 2. Coordinated scroll-triggered reveals
      const revealNodes = Array.from(
        document.querySelectorAll<HTMLElement>(REVEAL_SELECTORS.join(","))
      );
      const revealedSet = new Set<Element>();

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting || revealedSet.has(entry.target)) return;
            revealedSet.add(entry.target);
            observer?.unobserve(entry.target);

            const node = entry.target as HTMLElement;
            if (node.contains(document.activeElement)) return;

            const isMedia = node.matches(
              ".work-card-visual figure, .case-feature, .case-comparison > figure, .case-screen"
            );
            const isSubtleBar = node.matches(".product-backbar, .refined-project-index");
            const siblings = Array.from(node.parentElement?.children ?? []);
            const siblingIndex = Math.max(0, siblings.indexOf(node));
            const delay = isSubtleBar ? 0 : Math.min(3, siblingIndex) * stagger;
            const travel = isSubtleBar
              ? 18
              : isCompact
                ? mobileDistance
                : isMedia
                  ? desktopDistance
                  : Math.round(desktopDistance * 0.8);

            const keyframes: Keyframe[] = isMedia
              ? [
                  {
                    opacity: 0.25,
                    transform: `translate3d(0, ${travel}px, 0) scale(0.955)`,
                    clipPath: "inset(10% 0 6% 0 round 10px)",
                  },
                  {
                    opacity: 1,
                    transform: "translate3d(0, 0, 0) scale(1)",
                    clipPath: "inset(0 0 0 0 round 8px)",
                  },
                ]
              : [
                  { opacity: 0.14, transform: `translate3d(0, ${travel}px, 0)` },
                  { opacity: 1, transform: "translate3d(0, 0, 0)" },
                ];

            const animation = node.animate(keyframes, {
              duration: isSubtleBar ? 420 : isMedia ? duration + 60 : duration,
              delay,
              easing,
              fill: "backwards",
            });
            animations.set(node, animation);
            animation.onfinish = () => animations.delete(node);
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px -32px 0px" }
      );

      revealNodes.forEach((node) => observer?.observe(node));

      // 3. Cross-browser rAF scroll-linked parallax storytelling (moves frames, never crops UI text)
      const hero = document.querySelector<HTMLElement>(".refined-hero");
      const cardFrames = Array.from(
        document.querySelectorAll<HTMLElement>(".work-card-preview")
      );
      const featureFrames = Array.from(
        document.querySelectorAll<HTMLElement>(".case-feature .product-screenshot")
      );
      const psStages = Array.from(
        document.querySelectorAll<HTMLElement>(".ps-stage")
      );

      const updateScroll = () => {
        rafId = 0;
        updateHeader();
        const vh = window.innerHeight || 900;
        const compactNow = window.innerWidth < 621;

        if (hero) {
          const rect = hero.getBoundingClientRect();
          const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
          const drift = compactNow ? 42 : 96;
          const contentDrift = compactNow ? -18 : -44;
          hero.style.setProperty("--hero-parallax", `${(progress * drift).toFixed(2)}px`);
          hero.style.setProperty("--hero-scale", (1.06 + progress * 0.08).toFixed(4));
          hero.style.setProperty("--hero-content-shift", `${(progress * contentDrift).toFixed(2)}px`);
          hero.style.setProperty("--hero-content-opacity", (1 - progress * 0.65).toFixed(3));
        }

        const cardAmp = compactNow ? 4 : 8;
        cardFrames.forEach((frame) => {
          const rect = frame.getBoundingClientRect();
          if (rect.bottom < -220 || rect.top > vh + 220) return;
          const centerProgress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          const clamped = Math.max(-1, Math.min(1, centerProgress));
          frame.style.setProperty("--parallax-y", `${(clamped * cardAmp).toFixed(2)}px`);
          const heading = frame.closest(".work-card")?.querySelector<HTMLElement>(".work-card-heading");
          if (heading) {
            heading.style.setProperty("--title-y", compactNow ? "0px" : `${(-clamped * 6).toFixed(2)}px`);
          }
        });

        const featureAmp = compactNow ? 8 : 18;
        featureFrames.forEach((frame) => {
          const parent = frame.closest(".case-feature") as HTMLElement | null;
          if (!parent) return;
          const rect = parent.getBoundingClientRect();
          if (rect.bottom < -220 || rect.top > vh + 220) return;
          const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
          const offset = (progress - 0.35) * featureAmp;
          frame.style.setProperty("--feature-y", `${offset.toFixed(2)}px`);
          frame.style.setProperty("--feature-scale", (1 + progress * 0.025).toFixed(4));
        });

        // Level 1 cinematic phone depth separation on unified showcases
        const psAmp = compactNow ? 6 : 22;
        psStages.forEach((stage) => {
          const rect = stage.getBoundingClientRect();
          if (rect.bottom < -180 || rect.top > vh + 180) return;
          const progress = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
          stage.style.setProperty("--ps-front-y", `${(progress * -psAmp).toFixed(2)}px`);
          stage.style.setProperty("--ps-back-y", `${(progress * psAmp * 0.85).toFixed(2)}px`);
        });
      };

      const onScroll = () => {
        if (!rafId) rafId = requestAnimationFrame(updateScroll);
      };

      updateScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      });

      // 4. Fine-pointer magnetic buttons & restrained project-card tilt
      if (finePointerQuery.matches) {
        const magneticTargets = Array.from(
          document.querySelectorAll<HTMLElement>(MAGNETIC_SELECTOR)
        );
        magneticTargets.forEach((el) => {
          if (el.closest(".clarity-product")) return;
          const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            const rect = el.getBoundingClientRect();
            const relX = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
            const relY = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
            el.style.setProperty("--mag-x", `${(relX * 5).toFixed(2)}px`);
            el.style.setProperty("--mag-y", `${(relY * 4).toFixed(2)}px`);
          };
          const onLeave = () => {
            el.style.removeProperty("--mag-x");
            el.style.removeProperty("--mag-y");
          };
          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerleave", onLeave);
            onLeave();
          });
        });

        const cardPreviews = Array.from(
          document.querySelectorAll<HTMLElement>(".work-card-preview")
        );
        cardPreviews.forEach((preview) => {
          const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse" || window.innerWidth <= 820) return;
            const rect = preview.getBoundingClientRect();
            const px = (event.clientX - rect.left) / Math.max(1, rect.width);
            const py = (event.clientY - rect.top) / Math.max(1, rect.height);
            const relX = px - 0.5;
            const relY = py - 0.5;
            preview.style.setProperty("--tilt-rx", `${(-relY * 3.2).toFixed(2)}deg`);
            preview.style.setProperty("--tilt-ry", `${(relX * 3.6).toFixed(2)}deg`);
            preview.style.setProperty("--spot-x", `${(px * 100).toFixed(1)}%`);
            preview.style.setProperty("--spot-y", `${(py * 100).toFixed(1)}%`);
          };
          const onLeave = () => {
            preview.style.removeProperty("--tilt-rx");
            preview.style.removeProperty("--tilt-ry");
            preview.style.removeProperty("--spot-x");
            preview.style.removeProperty("--spot-y");
          };
          preview.addEventListener("pointermove", onMove);
          preview.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            preview.removeEventListener("pointermove", onMove);
            preview.removeEventListener("pointerleave", onLeave);
            onLeave();
          });
        });
      }
    };

    // Keyboard destinations must never move away from the person using them.
    const onFocus = (event: FocusEvent) => {
      animations.forEach((animation, node) => {
        if (event.target instanceof Node && node.contains(event.target)) {
          animation.cancel();
          animations.delete(node);
        }
      });
    };

    start();
    const onHeaderScroll = () => updateHeader();
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
    reducedQuery.addEventListener("change", start);
    finePointerQuery.addEventListener("change", start);
    document.addEventListener("focusin", onFocus);

    return () => {
      stop();
      window.removeEventListener("scroll", onHeaderScroll);
      reducedQuery.removeEventListener("change", start);
      finePointerQuery.removeEventListener("change", start);
      document.removeEventListener("focusin", onFocus);
    };
  }, [pathname]);

  return null;
}
