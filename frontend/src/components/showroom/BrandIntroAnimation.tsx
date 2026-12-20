"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface BrandIntroAnimationProps {
  onComplete: () => void;
}

export function BrandIntroAnimation({ onComplete }: BrandIntroAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (hidden || !containerRef.current || !wordmarkRef.current) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setHidden(true);
      onCompleteRef.current();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setHidden(true);
          onCompleteRef.current();
        },
      });

      if (!wordmarkRef.current || !containerRef.current) return;

      tl.fromTo(
        wordmarkRef.current,
        { opacity: 0, scale: 0.92, y: 16 },
        { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: "power3.out" },
      )
        .to(wordmarkRef.current, { y: -24, scale: 0.72, duration: 0.45, ease: "power2.inOut" }, "+=0.25")
        .to(containerRef.current, { yPercent: -100, duration: 0.55, ease: "power4.inOut" }, "-=0.25");
    }, containerRef);

    return () => ctx.revert();
  }, [hidden]);

  if (hidden) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-mayra-orange text-white"
    >
      <div ref={wordmarkRef} className="text-center tracking-[0.28em]">
        <p className="text-4xl font-semibold md:text-6xl">MAYRA</p>
        <p className="mt-2 text-xs font-medium tracking-[0.45em] text-white/90">ETHNIC</p>
      </div>
    </div>
  );
}
