"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, X } from "lucide-react";
import type { ShowroomModel } from "@/data/showroomModels";

export interface CategorySelectionPayload {
  slug: string;
  label: string;
  modelId?: string;
  fromRect?: { left: number; top: number; width: number; height: number } | null;
}

interface ShowroomRunwayProps {
  models: ShowroomModel[];
  children?: React.ReactNode;
  className?: string;
  /** When true, hides the runway lineup smoothly so the Traditional Wear edit is unobstructed */
  dimmed?: boolean;
  /** When false, renders a pure continuous decorative runway with all click/drag/pin interactions disabled */
  interactive?: boolean;
  selectedCategory?: { slug: string; label: string } | null;
  categoryOverview?: { totalProducts: number; colors: string[]; fabrics: string[] } | null;
  onCategorySelect?: (category: CategorySelectionPayload | null) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Continuous signed offset in [-total/2, +total/2] on the circular runway */
function getContinuousDelta(index: number, pos: number, total: number): number {
  let d = (((index - pos) % total) + total) % total;
  if (d > total / 2) d -= total;
  return d;
}

/** Shortest modular step from current continuous position to target index */
function getShortestGoal(currentPos: number, targetIndex: number, total: number): number {
  const delta = getContinuousDelta(targetIndex, currentPos, total);
  return currentPos + delta;
}

/**
 * High-performance continuous GSAP runway engine.
 * - Single parametric `track.pos` drives all models, shadows, depth offsets,
 *   and focus rack-blur crossfades in lockstep (zero timeline conflicts).
 * - Uses ONLY GPU-composited `transform: translate3d(...) scale(...)` and
 *   `opacity` during motion — never animates `top/left/width/height` or
 *   dynamic `filter: blur()` radii.
 * - Pre-blurred static image twin enables true 60 FPS depth-of-field rack focus.
 */
export function ShowroomRunway({
  models,
  children,
  className = "",
  dimmed = false,
  interactive = true,
  selectedCategory,
  categoryOverview,
  onCategorySelect,
}: ShowroomRunwayProps) {
  const total = models.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sharpRefs = useRef<(HTMLImageElement | null)[]>([]);
  const blurRefs = useRef<(HTMLImageElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leftPanelRef = useRef<HTMLDivElement>(null);

  // Continuous animation state (zero React re-renders per frame)
  const animStateRef = useRef({
    pos: 0,
    goalPos: 0,
    focusMix: 0,
    dimMix: dimmed ? 1 : 0,
    introMix: 0,
  });
  // Stepped editorial autoplay timing: 0.85s silky glide, 2.2s calm pause on each look
  const AUTO_SCROLL_DURATION = 0.85;
  const AUTO_STAND_DURATION = 2.2;
  const resumeAtRef = useRef(0);
  const lastReportedIndexRef = useRef(0);
  const widthRef = useRef(1440);
  const posTweenRef = useRef<gsap.core.Tween | null>(null);
  const focusTweenRef = useRef<gsap.core.Tween | null>(null);
  const dimTweenRef = useRef<gsap.core.Tween | null>(null);
  const reducedMotionRef = useRef(false);

  // Gesture tracking
  const wheelLockRef = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startPos: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startPos: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });

  const activeModel = models[activeIndex] ?? models[0];
  const dimmedRef = useRef(dimmed);
  const isFocusedRef = useRef(isFocused);
  const activeIndexRef = useRef(activeIndex);
  const handoffHiddenIdxRef = useRef<number | null>(null);
  const isTransitionLockedRef = useRef(false);
  useEffect(() => {
    dimmedRef.current = dimmed;
    isFocusedRef.current = isFocused;
    activeIndexRef.current = activeIndex;
  }, [activeIndex, dimmed, isFocused]);

  useEffect(() => {
    if (selectedCategory === null && isFocused) {
      handoffHiddenIdxRef.current = null;
      isTransitionLockedRef.current = false;
      setIsFocused(false);
      setActiveHotspotId(null);
      setSelectedProductId(null);
      resumeAtRef.current = performance.now() + 750;
      return;
    }

    if (selectedCategory && !isFocused) {
      const targetSlug = selectedCategory.slug.toLowerCase();
      const matchedIdx = models.findIndex(
        (m) => m.categorySlug.toLowerCase() === targetSlug,
      );
      const idx = matchedIdx >= 0 ? matchedIdx : 0;
      setActiveIndex(idx);
      setActiveHotspotId(null);
      setSelectedProductId(models[idx]?.relatedItems[0]?.id ?? null);
      setIsFocused(true);
    }
  }, [isFocused, models, selectedCategory]);

  /** Core pure-GPU frame renderer — writes only transform & opacity */
  const renderFrame = useCallback(() => {
    const state = animStateRef.current;
    const isDimmedNow = dimmedRef.current;
    const isFocusedNow = isFocusedRef.current;
    const width = widthRef.current || 1440;
    const isMobile = width < 640;
    const isTablet = width >= 640 && width < 1024;

    // Tighter perspective spacing so outfits feel closer together across the centered showroom
    const stepPx = isMobile
      ? clamp(width * 0.34, 118, 160)
      : isTablet
        ? clamp(width * 0.185, 132, 172)
        : clamp(width * 0.115, 120, 168);

    const depthY = isMobile ? 16 : isTablet ? 18 : 20;
    const focusMix = state.focusMix;
    const globalAlpha = 1 - state.dimMix;
    const introMix = state.introMix;

    models.forEach((_, idx) => {
      const el = itemRefs.current[idx];
      if (!el) return;

      const d = getContinuousDelta(idx, state.pos, total);
      const absD = Math.abs(d);
      const dir = Math.sign(d);

      // Natural camera-lens perspective curve (slight foreshortening for outer models)
      const baseX = dir * stepPx * (absD - 0.06 * absD * Math.max(0, absD - 0.5));
      const baseY = -Math.pow(absD, 1.15) * depthY;
      const baseScale = Math.max(0.5, 1 / (1 + absD * (isMobile ? 0.28 : 0.21)));

      // Smooth visibility taper — models never abruptly pop in or disappear
      let baseOpacity: number;
      if (isMobile) {
        baseOpacity = 1 - smoothstep(0.55, 1.65, absD);
      } else if (isTablet) {
        baseOpacity = 1 - smoothstep(0.95, 2.35, absD);
      } else {
        baseOpacity = 1 - smoothstep(1.3, 2.95, absD);
      }

      // Focus spotlight blend: active model glides to horizontal center & elevates, flanks glide outward & dissolve
      const isCenterNear = absD < 0.5;
      const isDesktop = width >= 1024;
      const pushOut = isMobile ? width * 0.72 : isTablet ? width * 0.52 : width * 0.42;
      // Runway is already centered at left-1/2, so no horizontal arch shift is needed
      const focusShiftX = dir * focusMix * (pushOut * smoothstep(0.15, 0.9, absD));
      const focusShiftY = -focusMix * (isCenterNear ? (isMobile ? 6 : 10) : 22);
      const focusScaleBoost = isCenterNear
        ? 1 + focusMix * (isMobile ? 0.05 : 0.08)
        : 1 - focusMix * 0.14;
      // Only hide the source runway twin AFTER the fixed flight layer has confirmed mount & visibility (`handoffHiddenIdxRef`).
      // Surrounding flanks fade gently while staying recoverable.
      const isHandedOff = idx === handoffHiddenIdxRef.current;
      const focusFade = isFocusedNow
        ? (isHandedOff ? 0 : idx === activeIndexRef.current ? 1 : Math.max(0, 1 - focusMix * 2.5))
        : 1;

      // Subtle staggered entrance lift on initial mount
      const enterLift = (1 - introMix) * (24 + Math.min(absD, 3) * 10);
      const enterFade = smoothstep(0, 1, clamp(introMix * 1.15 - Math.min(absD, 2.5) * 0.1, 0, 1));

      const x = baseX + focusShiftX;
      const y = baseY + focusShiftY + enterLift;
      const scale = baseScale * focusScaleBoost;
      const opacity = clamp(baseOpacity * focusFade * globalAlpha * enterFade, 0, 1);

      // True 60 FPS rack-focus crossfade between sharp and statically-blurred image layers
      const blurMix = clamp(smoothstep(0.18, 1.35, absD) + focusMix * (isCenterNear ? 0 : 0.75), 0, 1);

      el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(4);
      el.style.zIndex = String(Math.round(40 - absD * 10));
      const modelInteractive =
        interactive && !isDimmedNow && opacity > 0.2 && (!isFocusedNow || isCenterNear);
      el.style.pointerEvents = modelInteractive ? "auto" : "none";
      el.setAttribute("aria-hidden", opacity < 0.08 ? "true" : "false");

      const sharpImg = sharpRefs.current[idx];
      const blurImg = blurRefs.current[idx];
      if (sharpImg && blurImg) {
        // Complementary opacity weights prevent silhouette density dips mid-transition
        sharpImg.style.opacity = (1 - blurMix * 0.78).toFixed(3);
        blurImg.style.opacity = blurMix.toFixed(3);
      }

      const shadowEl = shadowRefs.current[idx];
      if (shadowEl) {
        const sOpacity = clamp(
          (0.28 - absD * 0.075) * focusFade * globalAlpha * enterFade * (isCenterNear ? 1 + focusMix * 0.2 : 1),
          0,
          0.36,
        );
        const sScale = clamp(scale * (isCenterNear ? 1 + focusMix * 0.05 : 1), 0.45, 1.15);
        shadowEl.style.opacity = sOpacity.toFixed(3);
        shadowEl.style.transform = `translate3d(-50%, 0, 0) scaleX(${sScale.toFixed(3)})`;
      }
    });
  }, [interactive, models, total]);

  /** Smoothly animate the continuous runway track to a target look index */
  const animateToIndex = useCallback(
    (targetIdx: number, durationOverride?: number) => {
      if (total <= 0) return;
      const normalized = ((targetIdx % total) + total) % total;
      const state = animStateRef.current;
      const goal = getShortestGoal(state.pos, normalized, total);
      state.goalPos = goal;
      lastReportedIndexRef.current = normalized;
      setActiveIndex(normalized);
      setActiveHotspotId(null);

      // Pause autoplay briefly during manual glide, then seamlessly resume infinite loop
      resumeAtRef.current = performance.now() + 1400;

      posTweenRef.current?.kill();

      const distance = Math.abs(goal - state.pos);
      if (reducedMotionRef.current || distance < 0.001) {
        state.pos = ((goal % total) + total) % total;
        state.goalPos = state.pos;
        renderFrame();
        return;
      }

      // Scale duration naturally with distance so multi-step glides stay calm and fluid
      const duration =
        durationOverride ?? clamp(0.68 + (distance - 1) * 0.14, 0.56, 1.05);

      posTweenRef.current = gsap.to(state, {
        pos: goal,
        duration,
        ease: "power3.out",
        onUpdate: renderFrame,
        onComplete: () => {
          // Keep pos numerically bounded after long browsing sessions
          state.pos = ((state.pos % total) + total) % total;
          state.goalPos = state.pos;
          resumeAtRef.current = performance.now() + 1100;
          renderFrame();
        },
      });
    },
    [renderFrame, total],
  );

  const stepBy = useCallback(
    (step: number) => {
      if (total <= 1) return;
      // Step relative to goalPos so rapid clicks stack smoothly without stalling
      const target = Math.round(animStateRef.current.goalPos) + step;
      if (isFocused) setIsFocused(false);
      animateToIndex(target);
    },
    [animateToIndex, isFocused, total],
  );

  const exitSpotlight = useCallback(() => {
    if (selectedCategory) {
      window.dispatchEvent(new CustomEvent("mayra:exit-category"));
      return;
    }
    setIsFocused(false);
    setActiveHotspotId(null);
    setSelectedProductId(null);
    onCategorySelect?.(null);
    resumeAtRef.current = performance.now() + 750;
  }, [onCategorySelect, selectedCategory]);

  const launchModelFlight = useCallback(
    (idx: number) => {
      const clickedModel = models[idx];
      if (!clickedModel) return;
      const imgEl = sharpRefs.current[idx] ?? itemRefs.current[idx];
      const rect = imgEl?.getBoundingClientRect();
      const isValidVisibleRect =
        rect &&
        rect.width > 24 &&
        rect.height > 24 &&
        rect.right > 0 &&
        rect.left < window.innerWidth;
      const fromRect = isValidVisibleRect
        ? {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }
        : null;
      // Freeze runway track at exact current pos while flight initializes, keeping original model visible until handoff event
      posTweenRef.current?.kill();
      animStateRef.current.goalPos = animStateRef.current.pos;
      activeIndexRef.current = idx;
      setActiveIndex(idx);
      setActiveHotspotId(null);
      setSelectedProductId(clickedModel?.relatedItems?.[0]?.id ?? null);
      setIsFocused(true);
      onCategorySelect?.({
        slug: clickedModel.categorySlug,
        label: clickedModel.categoryLabel,
        modelId: clickedModel.id,
        fromRect,
      });
    },
    [models, onCategorySelect],
  );

  const handleModelClick = useCallback(
    (idx: number) => {
      if (dragRef.current.moved || dimmed || isTransitionLockedRef.current) return;
      const clickedModel = models[idx];
      if (!clickedModel) return;
      if (idx === activeIndex && isFocused) {
        exitSpotlight();
        return;
      }

      const state = animStateRef.current;
      const deltaFromCenter = Math.abs(getContinuousDelta(idx, state.pos, total));
      const isCenterModel = deltaFromCenter < 0.25;

      if (isCenterModel || reducedMotionRef.current) {
        launchModelFlight(idx);
        return;
      }

      // Slide clicked side model to center first, then launch its downward flight
      posTweenRef.current?.kill();
      const goal = getShortestGoal(state.pos, idx, total);
      state.goalPos = goal;
      lastReportedIndexRef.current = idx;
      setActiveIndex(idx);
      setActiveHotspotId(null);
      resumeAtRef.current = performance.now() + 2000;

      const distance = Math.abs(goal - state.pos);
      const slideDuration = clamp(0.45 + (distance - 1) * 0.14, 0.45, 0.85);

      posTweenRef.current = gsap.to(state, {
        pos: goal,
        duration: slideDuration,
        ease: "power3.inOut",
        onUpdate: renderFrame,
        onComplete: () => {
          state.pos = ((state.pos % total) + total) % total;
          state.goalPos = state.pos;
          renderFrame();
          launchModelFlight(idx);
        },
      });
    },
    [activeIndex, dimmed, exitSpotlight, isFocused, launchModelFlight, models, renderFrame, total],
  );

  // Sync focus spotlight tween (smooth & reversible mid-flight: 750–850ms)
  useEffect(() => {
    const state = animStateRef.current;
    focusTweenRef.current?.kill();
    const target = isFocused && !dimmed ? 1 : 0;
    if (reducedMotionRef.current) {
      state.focusMix = target;
      renderFrame();
      return;
    }
    focusTweenRef.current = gsap.to(state, {
      focusMix: target,
      duration: target === 1 ? 0.85 : 0.75,
      ease: "power3.inOut",
      onUpdate: renderFrame,
    });
  }, [dimmed, isFocused, renderFrame]);

  // Listen to shared-element flight lifecycle events so runway twin hides ONLY after flight layer is visible
  useEffect(() => {
    if (!interactive) return;
    const onFlightStarted = (ev: Event) => {
      const detail = (ev as CustomEvent<{ modelId?: string }>).detail;
      const idx = detail?.modelId
        ? models.findIndex((m) => m.id === detail.modelId)
        : activeIndexRef.current;
      handoffHiddenIdxRef.current = idx >= 0 ? idx : activeIndexRef.current;
      isTransitionLockedRef.current = true;
      renderFrame();
    };
    const onFlightSettled = () => {
      isTransitionLockedRef.current = false;
    };
    const onFlightCancelled = () => {
      handoffHiddenIdxRef.current = null;
      isTransitionLockedRef.current = false;
      isFocusedRef.current = false;
      setIsFocused(false);
      setActiveHotspotId(null);
      setSelectedProductId(null);
      onCategorySelect?.(null);
      renderFrame();
    };
    window.addEventListener("mayra:flight-started", onFlightStarted);
    window.addEventListener("mayra:flight-settled", onFlightSettled);
    window.addEventListener("mayra:flight-cancelled", onFlightCancelled);
    return () => {
      window.removeEventListener("mayra:flight-started", onFlightStarted);
      window.removeEventListener("mayra:flight-settled", onFlightSettled);
      window.removeEventListener("mayra:flight-cancelled", onFlightCancelled);
    };
  }, [interactive, models, onCategorySelect, renderFrame]);

  // Staggered entrance for top-left related clothing panel & right outfit panel
  useEffect(() => {
    if (!isFocused || dimmed) return;
    if (reducedMotionRef.current) return;

    const ctx = gsap.context(() => {
      if (leftPanelRef.current) {
        const cards = leftPanelRef.current.querySelectorAll("[data-look-card]");
        gsap.fromTo(
          leftPanelRef.current,
          { opacity: 0, x: -16 },
          { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" },
        );
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.45, stagger: 0.095, delay: 0.12, ease: "power3.out" },
          );
        }
      }
    });

    return () => ctx.revert();
  }, [activeIndex, dimmed, isFocused]);

  // Sync dimmed state when toggling Traditional Wear edit
  useEffect(() => {
    if (dimmed && isFocused) {
      setIsFocused(false);
      setActiveHotspotId(null);
    }
    const state = animStateRef.current;
    dimTweenRef.current?.kill();
    const target = dimmed ? 1 : 0;
    if (reducedMotionRef.current) {
      state.dimMix = target;
      renderFrame();
      return;
    }
    dimTweenRef.current = gsap.to(state, {
      dimMix: target,
      duration: 0.45,
      ease: "power2.inOut",
      onUpdate: renderFrame,
    });
  }, [dimmed, isFocused, renderFrame]);

  // Initial mount: measure, entrance choreography, ResizeObserver & clean teardown
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    widthRef.current = section.clientWidth || window.innerWidth;

    const state = animStateRef.current;
    let introTween: gsap.core.Tween | null = null;

    if (reducedMotionRef.current) {
      state.introMix = 1;
      renderFrame();
    } else {
      state.introMix = 0;
      renderFrame();
      introTween = gsap.to(state, {
        introMix: 1,
        duration: 0.95,
        ease: "power3.out",
        onUpdate: renderFrame,
      });
    }

    // Stepped editorial GSAP ticker loop — pauses 2.2s on each look, then glides smoothly in 0.85s.
    let lastTickMs = performance.now();
    let holdElapsed = 0;
    const onAutoTick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - lastTickMs) / 1000));
      lastTickMs = now;

      if (total <= 1) return;

      const blocked =
        dimmedRef.current ||
        isFocusedRef.current ||
        dragRef.current.active ||
        Boolean(posTweenRef.current?.isActive()) ||
        now < resumeAtRef.current;

      if (blocked) {
        holdElapsed = 0;
        return;
      }

      holdElapsed += dt;
      if (holdElapsed < AUTO_STAND_DURATION) return;
      holdElapsed = 0;

      const targetGoal = Math.round(state.pos) + 1;
      const normalized = ((targetGoal % total) + total) % total;
      state.goalPos = targetGoal;
      lastReportedIndexRef.current = normalized;
      setActiveIndex(normalized);

      if (reducedMotionRef.current) {
        state.pos = normalized;
        state.goalPos = normalized;
        renderFrame();
        return;
      }

      posTweenRef.current?.kill();
      posTweenRef.current = gsap.to(state, {
        pos: targetGoal,
        duration: AUTO_SCROLL_DURATION,
        ease: "power3.inOut",
        onUpdate: renderFrame,
        onComplete: () => {
          state.pos = ((state.pos % total) + total) % total;
          state.goalPos = state.pos;
          renderFrame();
        },
      });
    };
    gsap.ticker.add(onAutoTick);

    const ro = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width;
      if (nextWidth && nextWidth > 0) {
        widthRef.current = nextWidth;
        renderFrame();
      }
    });
    ro.observe(section);

    return () => {
      gsap.ticker.remove(onAutoTick);
      introTween?.kill();
      posTweenRef.current?.kill();
      focusTweenRef.current?.kill();
      dimTweenRef.current?.kill();
      ro.disconnect();
    };
  }, [renderFrame, total]);

  // Preload & GPU-decode all model PNGs during idle time to eliminate transition stalls
  useEffect(() => {
    if (typeof window === "undefined" || total === 0) return;
    let cancelled = false;
    const decodeAll = () => {
      models.forEach((m) => {
        const img = new window.Image();
        img.src = m.image;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {
            if (!cancelled) void 0;
          });
        }
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(decodeAll, { timeout: 1200 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(decodeAll, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [models, total]);

  // Keyboard navigation
  useEffect(() => {
    if (!interactive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (dimmed) return;
      if (e.key === "Escape" && isFocused) {
        exitSpotlight();
      } else if (e.key === "ArrowRight" && !isFocused) {
        stepBy(1);
      } else if (e.key === "ArrowLeft" && !isFocused) {
        stepBy(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dimmed, exitSpotlight, interactive, isFocused, stepBy]);

  // Horizontal wheel / trackpad gesture steps runway without blocking vertical page scroll
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      if (!interactive || dimmed || isFocused) return;
      // Preserve natural vertical page scrolling down to storefront sections below the hero
      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) return;
      const now = performance.now();
      if (now - wheelLockRef.current < 480) return;
      if (Math.abs(e.deltaX) < 20) return;
      wheelLockRef.current = now;
      stepBy(e.deltaX > 0 ? 1 : -1);
    },
    [dimmed, interactive, isFocused, stepBy],
  );

  // Tactile pointer / touch drag scrubbing with smooth settle on release
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!interactive || dimmed || isFocused || e.button !== 0) return;
      // Ignore drags starting on buttons/links
      const target = e.target as HTMLElement;
      if (target.closest("button, a")) return;

      posTweenRef.current?.kill();
      const now = performance.now();
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startPos: animStateRef.current.pos,
        lastX: e.clientX,
        lastTime: now,
        velocity: 0,
        moved: false,
      };
    },
    [dimmed, isFocused],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dxTotal = drag.startX - e.clientX;
      if (Math.abs(dxTotal) > 6) drag.moved = true;
      if (!drag.moved) return;

      const width = widthRef.current || 1440;
      const stepPx = width < 640 ? clamp(width * 0.44, 145, 200) : clamp(width * 0.145, 148, 214);
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime);
      const instantVel = (drag.lastX - e.clientX) / dt; // px / ms
      drag.velocity = drag.velocity * 0.65 + instantVel * 0.35;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      animStateRef.current.pos = drag.startPos + dxTotal / stepPx;
      animStateRef.current.goalPos = animStateRef.current.pos;
      renderFrame();
    },
    [renderFrame],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      const wasMoved = drag.moved;
      const velocity = drag.velocity;
      drag.active = false;
      drag.pointerId = null;

      if (wasMoved) {
        // Gentle momentum carry before snapping cleanly onto the nearest look
        const width = widthRef.current || 1440;
        const stepPx = width < 640 ? clamp(width * 0.44, 145, 200) : clamp(width * 0.145, 148, 214);
        const projected = animStateRef.current.pos + (velocity * 190) / stepPx;
        animateToIndex(Math.round(projected), 0.62);
        // Reset moved flag after click event tick so drag never triggers spotlight
        window.setTimeout(() => {
          dragRef.current.moved = false;
        }, 0);
      }
    },
    [animateToIndex],
  );

  const formattedIndex = String(activeIndex + 1).padStart(2, "0");

  return (
    <div className="relative w-full">
      <section
        ref={sectionRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="MAYRA ETHNIC Interactive Runway Showroom"
        className={`relative h-[clamp(330px,47svh,420px)] w-full touch-pan-y overflow-hidden sm:h-[clamp(440px,74svh,700px)] ${className}`}
      >
      {/* Existing background artwork, heading & CTAs preserved unchanged */}
      {children}

      {/* Runway Stage Layer — centered right-of-headline on desktop to frame inside the Mughal arch */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-[6.5svh] top-0 z-[15] ${
          dimmed ? "pointer-events-none" : ""
        }`}
      >
        <div className="relative h-full w-full">
          {models.map((model, idx) => {
            const isCenter = idx === activeIndex;
            const d = getContinuousDelta(idx, activeIndex, total);
            const isNear = Math.abs(d) <= 2;

            return (
              <div
                key={model.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={interactive ? () => handleModelClick(idx) : undefined}
                onKeyDown={
                  interactive
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleModelClick(idx);
                        }
                      }
                    : undefined
                }
                role={interactive ? "button" : undefined}
                tabIndex={interactive && isNear && !dimmed ? 0 : -1}
                aria-label={
                  interactive
                    ? isCenter
                      ? isFocused
                        ? `Close spotlight for ${model.outfitName}`
                        : `Inspect ${model.outfitName}`
                      : `Select ${model.outfitName}`
                    : undefined
                }
                aria-pressed={interactive ? isCenter && isFocused : undefined}
                className={`group absolute bottom-[4%] left-1/2 aspect-[2/3] h-[82%] max-h-[84%] origin-bottom select-none will-change-[transform,opacity] focus:outline-none sm:bottom-[5svh] sm:h-[clamp(300px,54svh,470px)] sm:max-h-[82%] lg:bottom-[5.5svh] lg:h-[clamp(340px,62svh,530px)] lg:max-h-[84%] ${
                  interactive
                    ? "cursor-pointer"
                    : "pointer-events-none cursor-default"
                }`}
              >
                {/* Grounded soft elliptical showroom floor shadow */}
                <div
                  ref={(el) => {
                    shadowRefs.current[idx] = el;
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-1/2 h-5 w-[56%] rounded-full bg-slate-900/35 blur-md will-change-[transform,opacity]"
                />

                {/* Layer A: Razor-sharp GPU texture (active focal model) */}
                <img
                  ref={(el) => {
                    sharpRefs.current[idx] = el;
                  }}
                  data-model-id={model.id}
                  src={model.image}
                  alt={model.outfitName}
                  loading={isNear ? "eager" : "lazy"}
                  fetchPriority={isCenter ? "high" : "auto"}
                  decoding="async"
                  draggable={false}
                  className="pointer-events-none relative z-10 h-full w-full object-contain object-bottom will-change-[opacity] drop-shadow-[0_14px_22px_rgba(20,20,20,0.12)]"
                />

                {/* Layer B: Static pre-blurred GPU twin for zero-jank 60 FPS depth-of-field crossfade */}
                <img
                  ref={(el) => {
                    blurRefs.current[idx] = el;
                  }}
                  src={model.image}
                  alt=""
                  aria-hidden="true"
                  loading={isNear ? "eager" : "lazy"}
                  fetchPriority={isCenter ? "high" : "auto"}
                  decoding="async"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain object-bottom opacity-0 will-change-[opacity]"
                  style={{ filter: "blur(3px) saturate(0.95)" }}
                />

                {/* Interactive numbered garment hotspot pins (only in Focus Spotlight mode) */}
                {interactive && isCenter && isFocused && !dimmed && (
                  <div
                    className="pointer-events-none absolute inset-0 z-20"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {model.hotspots.map((spot) => {
                      const open = activeHotspotId === spot.id;
                      return (
                        <div
                          key={spot.id}
                          style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                          className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveHotspotId(open ? null : spot.id);
                            }}
                            onMouseEnter={() => setActiveHotspotId(spot.id)}
                            aria-label={`${spot.label}: ${spot.detail}`}
                            className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold shadow-md backdrop-blur-sm transition-all duration-200 ${
                              open
                                ? "scale-110 border-mayra-orange bg-mayra-orange text-white"
                                : "border-white/90 bg-white/90 text-slate-900 hover:scale-105 hover:border-mayra-orange"
                            }`}
                            style={{
                              animation: "cardPopIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both",
                            }}
                          >
                            {spot.number}
                          </button>

                          {open && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute left-1/2 top-9 z-30 w-40 -translate-x-1/2 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-left shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:left-9 sm:top-1/2 sm:w-48 sm:-translate-x-0 sm:-translate-y-1/2"
                            >
                              <p className="text-[11px] font-semibold text-slate-900">
                                {spot.label}
                              </p>
                              <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                                {spot.detail}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Top-Left Return Control while focused */}
      {isFocused && !dimmed && activeModel && (
        <div
          ref={leftPanelRef}
          className="pointer-events-auto absolute left-4 top-4 z-40 sm:left-[4vw] sm:top-[6.5svh]"
        >
          <button
            type="button"
            onClick={exitSpotlight}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-700 shadow-sm backdrop-blur-sm transition hover:text-mayra-orange sm:bg-transparent sm:p-0 sm:shadow-none"
          >
            <span aria-hidden="true">←</span>
            <span>Men&apos;s Ethnic Showroom</span>
          </button>
        </div>
      )}

      {/* Spotlight Close Control */}
      {isFocused && !dimmed && (
        <button
          type="button"
          onClick={exitSpotlight}
          aria-label="Close category view"
          className="pointer-events-auto absolute right-4 top-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-800 shadow-[0_6px_20px_rgba(0,0,0,0.08)] backdrop-blur-sm transition hover:border-mayra-orange/50 hover:text-mayra-orange sm:right-8 sm:top-7"
          style={{ animation: "cardPopIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both" }}
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      )}

      {/* Subtle interaction hint aligned right */}
      {interactive && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-4 z-30 flex items-center justify-end px-6 transition-opacity duration-500 sm:bottom-5 ${
            dimmed ? "opacity-0" : "opacity-100"
          }`}
        >
          <p className="hidden text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500/90 md:block">
            {isFocused ? "Tap × or Esc to return" : "Drag, scroll or click look"}
          </p>
        </div>
      )}
      {/* Active dress name inside the frame on mobile (single line) */}
      {models[activeIndex] && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3 transition-opacity duration-300 sm:hidden ${
            dimmed ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="max-w-full rounded-lg border border-slate-200/80 bg-white/95 px-3.5 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] backdrop-blur-sm">
            <p className="truncate whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-800">
              {models[activeIndex].outfitName}
            </p>
          </div>
        </div>
      )}
    </section>

      {/* Active product name placed cleanly outside the image frame (desktop/tablet) */}
      {models[activeIndex] && (
        <div
          className={`pointer-events-none mt-4 hidden justify-center px-4 transition-opacity duration-300 sm:flex ${
            dimmed ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="rounded-lg border border-slate-200/80 bg-white px-5 py-2 text-center shadow-[0_6px_20px_rgb(0,0,0,0.04)] sm:px-7 sm:py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-800 sm:text-[11px] sm:tracking-[0.2em]">
              {models[activeIndex].outfitName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShowroomRunway;
