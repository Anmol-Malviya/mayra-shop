"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";

let hasPlayedInMemory = false;

export function BrandIntroAnimation({ onComplete }: { onComplete?: () => void } = {}) {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const finishIntro = useCallback(() => {
    const navLogo = document.getElementById("mayra-navbar-logo");
    if (navLogo) {
      navLogo.style.opacity = "1";
    }
    hasPlayedInMemory = true;
    setVisible(false);
    onComplete?.();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    finishIntro();
  }, [finishIntro]);

  useEffect(() => {
    if (hasPlayedInMemory) {
      return;
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const overlay = overlayRef.current;
    const bg = bgRef.current;
    const logo = logoRef.current;
    if (!overlay || !bg || !logo) {
      finishIntro();
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      const tl = gsap.timeline({ onComplete: finishIntro });
      timelineRef.current = tl;
      tl.to(bg, { height: 46, duration: 0.45, delay: 0.4, ease: "power2.out" });
      return () => {
        tl.kill();
      };
    }

    const navLogo = document.getElementById("mayra-navbar-logo");
    if (navLogo) {
      navLogo.style.opacity = "0";
    }

    const tl = gsap.timeline({
      onComplete: finishIntro,
    });
    timelineRef.current = tl;

    // Phase A: Full-screen orange brand reveal
    tl.fromTo(
      bg,
      { opacity: 0.92 },
      { opacity: 1, duration: 0.5, ease: "power2.out" }
    );

    // Phase B: Centre logo entrance
    tl.fromTo(
      logo,
      { opacity: 0, scale: 0.84, y: 18 },
      { opacity: 1, scale: 1, y: 0, duration: 0.95, ease: "power3.out" },
      "-=0.15"
    );

    // Phase C: Brand presentation hold
    tl.to({}, { duration: 1.0 });

    // Phase D-H: Top-anchored orange panel collapse + synchronized logo travel
    tl.add(() => {
      const target = document.getElementById("mayra-navbar-logo");
      if (!target || !logoRef.current || !bgRef.current) return;

      const startRect = logoRef.current.getBoundingClientRect();
      const destRect = target.getBoundingClientRect();

      if (startRect.width === 0 || destRect.width === 0) return;

      const startCenterX = startRect.left + startRect.width / 2;
      const startCenterY = startRect.top + startRect.height / 2;
      const destCenterX = destRect.left + destRect.width / 2;
      const destCenterY = destRect.top + destRect.height / 2;

      const deltaX = destCenterX - startCenterX;
      const deltaY = destCenterY - startCenterY;
      const targetScale = destRect.width / startRect.width;

      // Collapse orange panel from bottom to top (top: 0 fixed, height: 100svh -> 46px)
      gsap.to(bgRef.current, {
        height: 46,
        duration: 1.7,
        ease: "power3.inOut",
      });

      // Travel logo synchronously into navbar central pocket
      gsap.to(logoRef.current, {
        x: deltaX,
        y: deltaY,
        scale: targetScale,
        duration: 1.7,
        ease: "power3.inOut",
      });
    });

    // Wait for collapse & logo landing to complete
    tl.to({}, { duration: 1.75 });

    return () => {
      if (timelineRef.current) {
        timelineRef.current.kill();
        timelineRef.current = null;
      }
      const target = document.getElementById("mayra-navbar-logo");
      if (target) {
        target.style.opacity = "1";
      }
    };
  }, [visible, finishIntro]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Mayra Ethnic Brand Introduction"
      className="pointer-events-auto fixed inset-0 z-[100] flex h-[100svh] w-screen items-center justify-center overflow-hidden"
      style={{ isolation: "isolate" }}
    >
      {/* Top-Anchored Collapsing Orange Shop Shutter Panel */}
      <div
        ref={bgRef}
        className="fixed top-0 left-0 h-[100svh] w-full"
        style={{
          backgroundImage: [
            // Horizontal rolling shutter slats (highlight + rounded rib + seam shadow)
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.03) 4px, rgba(0,0,0,0) 14px, rgba(0,0,0,0.14) 28px, rgba(0,0,0,0.28) 33px, rgba(255,255,255,0.06) 34px)",
            // Subtle bottom shutter bar depth
            "linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 90%, rgba(0,0,0,0.24) 100%)",
            // Base warm Mayra orange radial/horizontal sheen
            "linear-gradient(90deg, #982c00 0%, #c84200 20%, #ef5800 39%, #ff6a00 50%, #ef5800 61%, #c84200 80%, #982c00 100%)",
          ].join(", "),
          boxShadow: "inset 0 -10px 24px rgba(0,0,0,0.32), 0 12px 32px rgba(0,0,0,0.22)",
          borderBottom: "3px solid rgba(72, 20, 0, 0.55)",
        }}
      />

      {/* Travelling White MAYRA ETHNIC Logo */}
      <img
        ref={logoRef}
        src="/brand/mayra-loading-logo.png"
        alt="MAYRA ETHNIC"
        onError={finishIntro}
        className="relative z-[110] w-[210px] object-contain will-change-transform select-none sm:w-[270px] lg:w-[300px]"
      />

      {/* Minimal Skip Intro Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed right-6 bottom-6 z-[120] cursor-pointer text-xs font-medium tracking-[0.2em] text-white/80 uppercase transition hover:text-white focus:outline-none focus:ring-1 focus:ring-white/60"
      >
        Skip Intro
      </button>
    </div>
  );
}
