"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

const SCROLL_PER_PX = 1.0;
const LERP_FACTOR = 0.08;
const DRAG_LERP_FACTOR = 0.22;
const MOMENTUM_FRICTION = 0.92;
const MIN_MOMENTUM = 0.1;
const MOBILE_BREAKPOINT = 640;
const TABLET_BREAKPOINT = 1025;
const SLIDER_BOTTOM_OFFSET = 24;
const REDUCED_MOTION_LERP_FACTOR = 1;
const REDUCED_MOTION_FADE_DURATION = 0.18;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

const lerp = (a: number, b: number, n: number): number => a + (b - a) * n;

export interface ZoomSliderItem {
  number: string;
  src: string;
  title: string;
  desc: string;
  href?: string;
}

export interface ZoomSliderCompProps {
  sliderData: ZoomSliderItem[];
  title?: string;
  subheading?: string;
  scaleOnHover?: boolean;
  textOnHover?: boolean;
  size?: number;
  easeScrollPercentage?: number;
  className?: string;
}

export function ZoomSliderComp({
  sliderData,
  title,
  subheading,
  scaleOnHover = true,
  textOnHover = true,
  size = 0.72,
  easeScrollPercentage = 100,
  className = "",
}: ZoomSliderCompProps) {
  const images = sliderData;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imageWrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [containerWidth, setContainerWidth] = useState(1200);
  const [containerHeight, setContainerHeight] = useState(520);
  const [reduceMotion, setReduceMotion] = useState(false);

  const isMobile = containerWidth < MOBILE_BREAKPOINT;
  const isTablet =
    containerWidth >= MOBILE_BREAKPOINT && containerWidth < TABLET_BREAKPOINT;

  const resolvedSize = Math.max(0.5, Number(size) || 1);
  const resolvedEaseScrollPercentage = Math.max(
    20,
    Number(easeScrollPercentage) || 100
  );
  const cardWidthMin = (isMobile ? 90 : 150) * resolvedSize;
  const cardWidthMax = (isMobile ? 250 : isTablet ? 360 : 440) * resolvedSize;
  const cardHeightMax = isMobile
    ? Math.round(containerHeight * 0.76)
    : Math.round(containerHeight * 0.78);
  const cardHeightMin = (isMobile ? 110 : 130) * resolvedSize;
  const cardStep = cardWidthMax + 20;

  const stateRef = useRef({
    current: 0,
    target: 0,
    raf: null as number | null,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    velocity: 0,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const announcedIndexRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerWidth(el.clientWidth || window.innerWidth);
      setContainerHeight(el.clientHeight || 520);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const syncReducedMotion = (event: MediaQueryList | MediaQueryListEvent) => {
      setReduceMotion(
        "matches" in event ? event.matches : prefersReducedMotion()
      );
    };
    if (!mediaQuery) return;
    syncReducedMotion(mediaQuery);
    mediaQuery.addEventListener("change", syncReducedMotion);
    return () => mediaQuery.removeEventListener("change", syncReducedMotion);
  }, []);

  const positionCards = useCallback(
    (offset: number) => {
      if (!stripRef.current || !containerRef.current) return;
      const cards = Array.from(stripRef.current.children) as HTMLElement[];
      const count = images.length;
      if (!count) return;

      const loopWidth = count * cardStep;
      const widthValue = containerRef.current.clientWidth || containerWidth;
      const heightValue = containerRef.current.clientHeight || containerHeight;
      const bottom = heightValue - SLIDER_BOTTOM_OFFSET;
      const easingDistance =
        1.8 * widthValue * (resolvedEaseScrollPercentage / 100);

      const mapVtoX = (value: number) => {
        if (value <= 0) return 0;
        if (value >= easingDistance) return value - easingDistance / 2;
        return (value * value) / (2 * easingDistance);
      };

      const normalizedOffset = ((offset % loopWidth) + loopWidth) % loopWidth;
      const startIndex = Math.floor(normalizedOffset / cardStep);
      const fractionalOffset = (normalizedOffset % cardStep) / cardStep;

      for (let index = 0; index < count; index += 1) {
        const cardIndex = (startIndex + index) % count;
        const visualOffset = (index - fractionalOffset) * cardStep;
        const currentX = mapVtoX(visualOffset);
        const nextX = mapVtoX(visualOffset + cardStep);
        const visualWidth = Math.max(cardWidthMin, nextX - currentX);
        const scale = Math.min(1, visualWidth / cardWidthMax);
        const cardHeight =
          cardHeightMin + scale * (cardHeightMax - cardHeightMin);
        const y = bottom - cardHeight;

        if (!cards[cardIndex]) continue;
        cards[cardIndex].style.transform = `translate(${currentX}px, ${y}px)`;

        const imageWrap = imageWrapRefs.current[cardIndex];
        if (!imageWrap) continue;
        imageWrap.style.width = `${visualWidth}px`;
        imageWrap.style.height = `${cardHeight}px`;
      }
    },
    [
      cardHeightMax,
      cardHeightMin,
      cardStep,
      cardWidthMax,
      cardWidthMin,
      containerHeight,
      containerWidth,
      images.length,
      resolvedEaseScrollPercentage,
    ]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !images.length) return;

    const state = stateRef.current;
    const loopWidth = images.length * cardStep;

    const tick = () => {
      if (
        !reduceMotion &&
        !state.isDragging &&
        Math.abs(state.velocity) > MIN_MOMENTUM
      ) {
        state.target += state.velocity;
        state.velocity *= MOMENTUM_FRICTION;
      } else if (!state.isDragging) {
        state.velocity = 0;
      }

      const lerpFactor = reduceMotion
        ? REDUCED_MOTION_LERP_FACTOR
        : state.isDragging
          ? DRAG_LERP_FACTOR
          : LERP_FACTOR;
      state.current = lerp(state.current, state.target, lerpFactor);

      if (Math.abs(state.current - state.target) < 0.01) {
        const shift = Math.round(state.current / loopWidth) * loopWidth;
        state.current -= shift;
        state.target -= shift;
      }

      positionCards(state.current);

      const normalizedOffset =
        ((state.current % loopWidth) + loopWidth) % loopWidth;
      const nextIndex = Math.floor(normalizedOffset / cardStep) % images.length;

      if (nextIndex !== announcedIndexRef.current) {
        announcedIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
      }

      state.raf = requestAnimationFrame(tick);
    };

    const maxTarget = Math.max(0, (images.length - 1) * cardStep);

    const onWheel = (event: WheelEvent) => {
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (delta === 0) return;

      const atStart = state.target <= 0 && delta < 0;
      const atEnd = state.target >= maxTarget && delta > 0;

      if (atStart || atEnd) {
        // Release scroll so the page moves naturally to the adjacent section
        return;
      }

      event.preventDefault();
      state.target = Math.max(
        0,
        Math.min(maxTarget, state.target + delta * SCROLL_PER_PX)
      );
    };

    const beginDrag = (clientX: number, clientY: number) => {
      state.isDragging = true;
      state.lastX = clientX;
      state.lastY = clientY;
      state.velocity = 0;
    };

    const moveDrag = (
      clientX: number,
      clientY: number,
      direction: number = 1
    ) => {
      if (!state.isDragging) return;
      const deltaX = clientX - state.lastX;
      const deltaY = clientY - state.lastY;
      const rawDelta = Math.abs(deltaX) >= Math.abs(deltaY) ? -deltaX : -deltaY;
      const delta = rawDelta * direction;
      state.target += delta;
      state.velocity = lerp(state.velocity, delta, 0.5);
      state.lastX = clientX;
      state.lastY = clientY;
    };

    const endDrag = () => {
      state.isDragging = false;
    };

    const onMouseDown = (event: MouseEvent) =>
      beginDrag(event.clientX, event.clientY);
    const onMouseMove = (event: MouseEvent) =>
      moveDrag(event.clientX, event.clientY);
    const onMouseUp = endDrag;

    const onTouchStart = (event: TouchEvent) =>
      beginDrag(event.touches[0].clientX, event.touches[0].clientY);
    const onTouchMove = (event: TouchEvent) =>
      moveDrag(event.touches[0].clientX, event.touches[0].clientY, -1);
    const onTouchEnd = endDrag;

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);

    state.raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(state.raf as number);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [cardStep, images, positionCards, reduceMotion]);

  useEffect(() => {
    if (!images.length) return;
    const cleanups: (() => void)[] = [];

    cardRefs.current.forEach((card, index) => {
      const textElement = textRefs.current[index];
      const imageWrap = imageWrapRefs.current[index];
      if (!card || !textElement || !imageWrap) return;

      const numberElement = textElement.querySelector("[data-number]");
      const titleElement = textElement.querySelector("[data-title]");
      const descElement = textElement.querySelector("[data-desc]");
      if (!numberElement || !titleElement || !descElement) return;

      const split = SplitText.create(
        [numberElement, titleElement, descElement],
        {
          type: "lines",
          mask: "lines",
        }
      );

      gsap.set(split.lines, { yPercent: 100 });
      gsap.set(textElement, { autoAlpha: 0 });

      const imageElement = imageWrap.querySelector("img");
      if (imageElement) {
        gsap.set(imageElement, { opacity: 1 });
      }

      const onEnter = () => {
        if (textOnHover) {
          if (reduceMotion) {
            gsap.killTweensOf([textElement, split.lines]);
            gsap.set(split.lines, { yPercent: 0 });
            gsap.to(textElement, {
              autoAlpha: 1,
              duration: REDUCED_MOTION_FADE_DURATION,
              ease: "power2.out",
            });
          } else {
            gsap
              .timeline()
              .set(textElement, { autoAlpha: 1 })
              .to(split.lines, {
                yPercent: 0,
                duration: 0.5,
                stagger: 0.05,
                ease: "power3.out",
              });
          }
        }

        if (!imageElement || !scaleOnHover || reduceMotion) return;
        gsap.to(imageElement, {
          scale: 1.05,
          duration: 0.55,
          ease: "power2.out",
        });
      };

      const onLeave = () => {
        if (textOnHover) {
          if (reduceMotion) {
            gsap.killTweensOf([textElement, split.lines]);
            gsap.to(textElement, {
              autoAlpha: 0,
              duration: REDUCED_MOTION_FADE_DURATION,
              ease: "power2.out",
              onComplete: () => gsap.set(split.lines, { yPercent: 100 }),
            });
          } else {
            gsap.to(split.lines, {
              yPercent: 100,
              duration: 0.28,
              stagger: 0.03,
              ease: "power2.in",
              onComplete: () => gsap.set(textElement, { autoAlpha: 0 }),
            });
          }
        }
        if (!imageElement || !scaleOnHover) return;
        gsap.to(imageElement, {
          scale: 1,
          duration: 0.55,
          ease: "power2.out",
        });
      };

      imageWrap.addEventListener("mouseenter", onEnter);
      imageWrap.addEventListener("mouseleave", onLeave);

      cleanups.push(() => {
        imageWrap.removeEventListener("mouseenter", onEnter);
        imageWrap.removeEventListener("mouseleave", onLeave);
        split.revert();
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [images, reduceMotion, scaleOnHover, textOnHover]);

  const activeItem = images[activeIndex];
  const slideAnnouncement = images.length
    ? activeItem?.title
      ? `${activeItem.title}, slide ${activeIndex + 1} of ${images.length}`
      : `Slide ${activeIndex + 1} of ${images.length}`
    : "";

  return (
    <div
      ref={containerRef}
      className={`relative h-[460px] w-full cursor-grab overflow-hidden select-none active:cursor-grabbing sm:h-[520px] ${className}`}
      style={{ touchAction: "pan-y" }}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {slideAnnouncement}
      </div>

      {/* Mobile active card details (since hover isn't available on touch) */}
      {activeItem && (
        <div className="absolute left-3 right-3 top-3 z-20 sm:hidden">
          {activeItem.href ? (
            <Link
              href={activeItem.href}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-[0_6px_20px_rgb(0,0,0,0.06)] backdrop-blur-sm"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF5500]">
                  {activeItem.number}
                </p>
                <p className="truncate text-xs font-semibold uppercase tracking-[0.04em] text-slate-900">
                  {activeItem.title}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {activeItem.desc}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#FF5500] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                View
              </span>
            </Link>
          ) : (
            <div className="rounded-xl border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-[0_6px_20px_rgb(0,0,0,0.06)] backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF5500]">
                {activeItem.number}
              </p>
              <p className="truncate text-xs font-semibold uppercase tracking-[0.04em] text-slate-900">
                {activeItem.title}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {activeItem.desc}
              </p>
            </div>
          )}
        </div>
      )}

      {title ? (
        <div className="pointer-events-none absolute left-1/2 top-6 z-20 -translate-x-1/2 px-4 text-center">
          <h2 className="text-3xl font-medium text-slate-900 max-md:text-2xl">
            {title}
          </h2>
          {subheading ? (
            <p className="mt-2 text-xs tracking-[0.14em] text-slate-500 uppercase">
              {subheading}
            </p>
          ) : null}
        </div>
      ) : null}

      <div ref={stripRef} className="absolute inset-0">
        {images.map((item, index) => {
          const cardContent = (
            <div
              ref={(element) => {
                imageWrapRefs.current[index] = element;
              }}
              className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white/95 p-2 shadow-[0_10px_30px_rgb(0,0,0,0.06)] backdrop-blur-sm"
              style={{
                width: cardWidthMin,
                height: cardHeightMax,
                willChange: "width, height",
              }}
            >
              <img
                src={item.src}
                alt={item.title}
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-contain object-bottom opacity-0"
                style={{
                  transform: "none",
                  transition: "none",
                  willChange: "auto",
                }}
              />
            </div>
          );

          return (
            <div
              key={`${item.number}-${index}`}
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              className="absolute left-0 top-0"
              style={{ willChange: "transform" }}
            >
              <div
                ref={(element) => {
                  textRefs.current[index] = element;
                }}
                className="pointer-events-none absolute z-10 flex w-full flex-col gap-1"
                style={{
                  bottom: "calc(100% + 10px)",
                  left: 0,
                  padding: "0 2px 4px",
                  visibility: "hidden",
                }}
              >
                <p
                  data-number
                  className="overflow-hidden select-none text-[10px] font-bold uppercase leading-none tracking-[0.18em] text-[#FF5500]"
                >
                  {item.number}
                </p>
                <p
                  data-title
                  className="overflow-hidden select-none text-xs font-semibold uppercase leading-[1.2] tracking-[0.06em] text-slate-900"
                >
                  {item.title}
                </p>
                <p
                  data-desc
                  className="overflow-hidden select-none text-[11px] font-normal leading-normal text-slate-500"
                >
                  {item.desc}
                </p>
              </div>

              {item.href ? (
                <Link href={item.href} draggable={false} className="block">
                  {cardContent}
                </Link>
              ) : (
                cardContent
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ZoomSliderComp;
