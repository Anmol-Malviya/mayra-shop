"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  computeVFormationSlots,
  type FashionModel,
  type VSlotPosition,
} from "./types";

export type BackgroundGarment = {
  id: string;
  garmentName: string;
  collectionName: string;
  assetType: "image" | "video" | "glb";
  assetUrl: string;
  displayOrder: number;
  isActive: boolean;
  animationType: "sway" | "float" | "none";
};

interface FashionShowcaseProps {
  initialModels?: FashionModel[];
  initialGarments?: BackgroundGarment[];
  /** Optional override for Admin live preview */
  previewModels?: FashionModel[];
  /** Poll interval in ms for live updates without redeployment (0 = disabled) */
  refreshIntervalMs?: number;
  className?: string;
  onSelectModel?: (
    model: FashionModel,
    sourceImg: HTMLImageElement,
    index: number
  ) => void;
  selectedModelId?: string | null;
  isPaused?: boolean;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

export function FashionShowcase({
  initialModels = [],
  initialGarments = [],
  previewModels,
  refreshIntervalMs = 30000,
  className = "",
  onSelectModel,
  selectedModelId = null,
  isPaused = false,
}: FashionShowcaseProps) {
  const [models, setModels] = useState<FashionModel[]>(
    previewModels ?? initialModels
  );
  const [garments, setGarments] =
    useState<BackgroundGarment[]>(initialGarments);
  const [stepOffset, setStepOffset] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const garmentLayerRef = useRef<HTMLDivElement>(null);
  const modelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (previewModels) {
      setModels(previewModels);
      setStepOffset(0);
    }
  }, [previewModels]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Poll active models & garments from MongoDB
  useEffect(() => {
    if (previewModels || refreshIntervalMs <= 0) return;

    let cancelled = false;
    const fetchAll = async () => {
      try {
        const [modelsRes, garmentsRes] = await Promise.all([
          fetch("/api/models", { cache: "no-store" }),
          fetch("/api/garments", { cache: "no-store" }),
        ]);
        if (!cancelled && modelsRes.ok) {
          const data = await modelsRes.json();
          if (Array.isArray(data.models)) setModels(data.models);
        }
        if (!cancelled && garmentsRes.ok) {
          const gData = await garmentsRes.json();
          if (Array.isArray(gData.garments)) setGarments(gData.garments);
        }
      } catch {
        // Keep current assets on transient network error
      }
    };

    if (initialModels.length === 0) {
      fetchAll();
    }

    const id = window.setInterval(fetchAll, refreshIntervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [previewModels, refreshIntervalMs, initialModels.length]);

  // Subtle GSAP fabric sway for Layer 2 Background Garments
  useEffect(() => {
    if (
      prefersReducedMotion ||
      garments.length === 0 ||
      !garmentLayerRef.current
    ) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.to(".garment-sway", {
        rotation: 1.2,
        y: 2,
        duration: 3.2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        stagger: 0.4,
      });
    }, garmentLayerRef);
    return () => ctx.revert();
  }, [garments, prefersReducedMotion]);

  // Active models participating in the clockwise formation (up to 10 models)
  const activeModels = useMemo(() => {
    if (models.length === 0) return [];
    if (models.length >= 10) return models.slice(0, 10);
    return models;
  }, [models]);

  const slotConfig: VSlotPosition[] = useMemo(() => {
    return computeVFormationSlots(activeModels.length);
  }, [activeModels.length]);

  // Pause/resume GSAP clockwise timeline when a model is selected
  useEffect(() => {
    if (!timelineRef.current) return;
    if (isPaused) {
      timelineRef.current.pause();
    } else {
      timelineRef.current.resume();
    }
  }, [isPaused]);

  // GSAP Continuous Clockwise Curved Motion Controller
  useEffect(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }

    const count = activeModels.length;
    if (count === 0) return;

    // Position all models at their current slot
    activeModels.forEach((_, i) => {
      const el = modelRefs.current[i];
      const sh = shadowRefs.current[i];
      const slot = slotConfig[(i + stepOffset) % slotConfig.length];
      if (el) {
        el.style.left = `${slot.leftPercent}%`;
        el.style.bottom = `${slot.bottomPercent}%`;
        el.style.zIndex = String(slot.zIndex);
        el.style.transform = `translate3d(-50%, 0, ${slot.depthZ}px) scale(${slot.scale})`;
        el.style.filter = `blur(${slot.blurPx}px)`;
      }
      if (sh) {
        sh.style.opacity = String(slot.shadowOpacity);
      }
    });

    if (prefersReducedMotion || count < 2) return;

    let isUnmounted = false;
    const holdSec = activeModels[0]?.foregroundDuration ?? 2;
    const transSec = activeModels[0]?.transitionDuration ?? 2.5;
    const progressObj = { t: 0 };

    const tl = gsap.timeline({
      onComplete: () => {
        if (!isUnmounted) {
          setStepOffset((prev) => (prev + 1) % slotConfig.length);
        }
      },
    });
    timelineRef.current = tl;

    // 1. Hold at current positions
    tl.to({}, { duration: holdSec });

    // 2. Simultaneous curved clockwise transition
    tl.to(progressObj, {
      t: 1,
      duration: transSec,
      ease: "power2.inOut",
      onUpdate: () => {
        const t = progressObj.t;
        activeModels.forEach((_, i) => {
          const el = modelRefs.current[i];
          const sh = shadowRefs.current[i];
          if (!el) return;

          const from = slotConfig[(i + stepOffset) % slotConfig.length];
          const to = slotConfig[(i + stepOffset + 1) % slotConfig.length];

          // Arc rear-perimeter transitions (e.g. far-left -> far-right) deeper into the store
          const isRearArc =
            (from.role === "far-left" && to.role === "far-right") ||
            (from.role === "left-middle" && to.role === "right-middle");

          const ctrlLeft = (from.leftPercent + to.leftPercent) / 2;
          const ctrlBottom = isRearArc
            ? Math.max(from.bottomPercent, to.bottomPercent) + 6
            : (from.bottomPercent + to.bottomPercent) / 2 - 2;
          const ctrlScale = isRearArc
            ? Math.min(from.scale, to.scale) - 0.1
            : (from.scale + to.scale) / 2;
          const ctrlDepthZ = isRearArc
            ? Math.min(from.depthZ, to.depthZ) - 60
            : (from.depthZ + to.depthZ) / 2;

          const left = quadBezier(from.leftPercent, ctrlLeft, to.leftPercent, t);
          const bottom = quadBezier(
            from.bottomPercent,
            ctrlBottom,
            to.bottomPercent,
            t
          );
          const scale = quadBezier(from.scale, ctrlScale, to.scale, t);
          const depthZ = quadBezier(from.depthZ, ctrlDepthZ, to.depthZ, t);

          el.style.left = `${left}%`;
          el.style.bottom = `${bottom}%`;
          el.style.transform = `translate3d(-50%, 0, ${depthZ}px) scale(${scale})`;
          el.style.zIndex = String(t >= 0.5 ? to.zIndex : from.zIndex);
          const blurPx = from.blurPx + (to.blurPx - from.blurPx) * t;
          el.style.filter = `blur(${blurPx.toFixed(2)}px)`;

          if (sh) {
            const shadowOp =
              from.shadowOpacity + (to.shadowOpacity - from.shadowOpacity) * t;
            sh.style.opacity = String(shadowOp);
          }
        });
      },
    });

    // 3. Brief settle before next cycle
    tl.to({}, { duration: 0.5 });

    return () => {
      isUnmounted = true;
      if (timelineRef.current) {
        timelineRef.current.kill();
        timelineRef.current = null;
      }
    };
  }, [activeModels, slotConfig, stepOffset, prefersReducedMotion]);

  // Identify which model is currently at Centre Front (slot 0)
  const centerModel = useMemo(() => {
    if (activeModels.length === 0) return undefined;
    const idx = activeModels.findIndex(
      (_, i) => (i + stepOffset) % slotConfig.length === 0
    );
    return activeModels[idx >= 0 ? idx : 0];
  }, [activeModels, stepOffset, slotConfig.length]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden rounded-[28px] shadow-[0_14px_40px_rgba(0,0,0,0.12)] ${className}`}
      style={{
        isolation: "isolate",
        perspective: "var(--hero-perspective, 1200px)",
      }}
    >
      {/* Layer 0: Store Interior Background */}
      <img
        src="/hero-image.jpg"
        alt="Mayra Ethnic Showroom"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center select-none"
      />

      {/* Layer 3: Dynamic Background Garments */}
      {garments.length > 0 && (
        <div
          ref={garmentLayerRef}
          className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-between px-[23%] opacity-85 select-none"
        >
          {garments.slice(0, 4).map((g) => (
            <div
              key={g.id}
              className="garment-sway h-[36%] w-[16%] origin-top blur-[0.6px]"
            >
              {g.assetType === "video" ? (
                <video
                  src={g.assetUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <img
                  src={g.assetUrl}
                  alt={g.garmentName}
                  className="h-full w-full object-contain drop-shadow-md"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Layer 10-30: Clockwise Fashion Models (Permanent Identity per Model) */}
      {activeModels.length > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
        >
          {activeModels.map((model, idx) => {
            const isSelected = selectedModelId === model.id;
            return (
              <div
                key={model.id}
                ref={(el) => {
                  modelRefs.current[idx] = el;
                }}
                role={onSelectModel ? "button" : undefined}
                tabIndex={onSelectModel ? 0 : undefined}
                aria-label={
                  onSelectModel
                    ? `Select ${model.name} from ${model.collectionName}`
                    : undefined
                }
                onClick={(e) => {
                  if (!onSelectModel || isPaused) return;
                  e.stopPropagation();
                  const imgEl = e.currentTarget.querySelector("img");
                  if (imgEl) {
                    onSelectModel(model, imgEl, idx);
                  }
                }}
                onKeyDown={(e) => {
                  if (!onSelectModel || isPaused) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    const imgEl = e.currentTarget.querySelector("img");
                    if (imgEl) {
                      onSelectModel(model, imgEl, idx);
                    }
                  }
                }}
                style={{ transformOrigin: "bottom center" }}
                className={`absolute flex h-[76%] w-[36%] origin-bottom items-end justify-center will-change-transform sm:h-[80%] sm:w-[26%] lg:w-[22%] ${
                  onSelectModel
                    ? "pointer-events-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6a00]"
                    : "pointer-events-none"
                }`}
              >
                <div
                  ref={(el) => {
                    shadowRefs.current[idx] = el;
                  }}
                  className="pointer-events-none absolute -bottom-2 h-5 w-[62%] rounded-full bg-black blur-md"
                  style={{ opacity: isSelected ? 0 : undefined }}
                />
                <img
                  src={model.imageUrl}
                  alt={`${model.name} — ${model.collectionName}`}
                  style={{ opacity: isSelected ? 0 : 1 }}
                  className="relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)] transition-opacity duration-150"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 40: Foreground Glass Door Frames & Plants */}
      <img
        src="/hero-foreground.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full object-cover object-center select-none"
      />

      {/* Layer 50: Minimal Collection & Outfit Label */}
      {centerModel && (
        <div className="pointer-events-none absolute bottom-5 left-6 z-50 hidden rounded-xl bg-black/55 px-4 py-2.5 text-white backdrop-blur-md sm:block">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#ff8c3a] uppercase">
            {centerModel.collectionName}
          </p>
          <p className="text-sm font-medium tracking-wide text-white">
            {centerModel.name}
          </p>
        </div>
      )}
    </div>
  );
}
