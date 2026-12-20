"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { type ReactNode, useEffect, useRef } from "react";

gsap.registerPlugin(useGSAP);

export type WheelPhoto = { src: string; alt: string };

type Props = {
  items: WheelPhoto[];
  speed?: number;
  drift?: number;
  children?: ReactNode;
  className?: string;
  onWheelComplete?: (done: boolean) => void;
};

type Ring = { show: string; size: number; radius: number; x: number; count: number; pad: number };
const RINGS: Ring[] = [
  { show: "block sm:hidden", size: 40, radius: 118, x: 50, count: 7, pad: 26 },
  { show: "hidden sm:block lg:hidden", size: 26, radius: 105, x: 35, count: 7, pad: 22 },
  { show: "hidden lg:block", size: 19, radius: 95, x: 25, count: 7, pad: 10 },
];

const SPIN = 55;

export function PhotoWheel({ items, speed = 1, drift = 4, children, className = "", onWheelComplete }: Props) {
  const section = useRef<HTMLElement>(null);
  const settings = useRef({ speed, drift, onWheelComplete });

  useEffect(() => {
    settings.current = { speed, drift, onWheelComplete };
  }, [speed, drift, onWheelComplete]);

  useGSAP(
    () => {
      const box = section.current!;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const wheels = gsap.utils.toArray<HTMLElement>("[data-wheel]", box).map((el) => ({
        set: gsap.quickSetter(el, "rotation", "deg"),
        radius: Number(el.dataset.radius),
      }));

      const travel = { now: 0, goal: 0 };
      const intro = { deg: reduced ? 0 : -SPIN };
      const render = () => {
        const W = box.clientWidth || 1;
        wheels.forEach((w) => w.set(intro.deg + (travel.now / ((w.radius / 100) * W)) * (180 / Math.PI)));
      };

      let way = 1;
      let hovered = 0;
      let drifting = false;
      let visible = true;
      let pace = 0;

      let running = false;
      let then = 0;
      const tick = () => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - then) / 1000);
        then = now;
        const want = drifting && !hovered && !reduced ? (way * settings.current.drift * box.clientWidth) / 100 : 0;
        pace += (want - pace) * (1 - Math.exp(-dt * 2.2));
        travel.goal += pace * dt;
        travel.now += (travel.goal - travel.now) * (1 - Math.exp(-dt * 5));
        if (!visible || (want === 0 && Math.abs(pace) < 0.1 && Math.abs(travel.goal - travel.now) < 0.05)) {
          if (want === 0) pace = 0;
          travel.now = travel.goal;
          gsap.ticker.remove(tick);
          running = false;
        }
        render();
      };
      const wake = () => {
        if (running || !visible) return;
        running = true;
        then = performance.now();
        gsap.ticker.add(tick);
      };
      const push = (px: number) => {
        if (px !== 0) way = Math.sign(px);
        travel.goal += px * settings.current.speed;
        if (reduced) {
          travel.now = travel.goal;
          render();
          return;
        }
        wake();
      };

      render();
      if (!reduced) {
        gsap.to(intro, { deg: 0, duration: 2.6, ease: "power4.out", onUpdate: render });
        gsap.delayedCall(1.4, () => {
          drifting = true;
          wake();
        });
        gsap.utils.toArray<HTMLElement>("[data-frame]", box).forEach((frame) => {
          const angle = Number(frame.dataset.angle);
          const step = Number(frame.dataset.step);
          const order = Math.min(Math.max((30 - angle) / step, 0), 10);
          const delay = 0.15 + order * 0.08;
          gsap.fromTo(frame, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.8, ease: "power4.out", delay });
          gsap.fromTo(frame.firstElementChild, { scale: 1.45 }, { scale: 1, duration: 2.4, ease: "power4.out", delay });
        });
      }

      let revealedProducts = false;
      const onWheel = (e: WheelEvent) => {
        const W = box.clientWidth || 1;
        const activeRadius = W >= 1024 ? 95 : W >= 640 ? 105 : 118;
        const cardStep = W >= 1024 ? 15 : W >= 640 ? 19 : 25;
        const charStep = W >= 1024 ? 3.2 : W >= 640 ? 3.8 : 4.6;
        // Exact angle when the final letter of "WELCOME TO MAYRA ETHNIC" exits left
        const exitDeg = 7 * cardStep + 4 + 23 * charStep + 12;
        const maxSpin = (exitDeg * Math.PI / 180) * ((activeRadius / 100) * W);
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.clientHeight : 1;
        const delta = (e.deltaY + e.deltaX) * unit;

        if (window.scrollY <= 2) {
          if (delta > 0 && travel.goal < maxSpin) {
            e.preventDefault();
            travel.goal = Math.min(maxSpin, travel.goal + delta * settings.current.speed);
            if (travel.goal >= maxSpin && !revealedProducts) {
              revealedProducts = true;
              settings.current.onWheelComplete?.(true);
            }
            if (reduced) {
              travel.now = travel.goal;
              render();
            } else {
              wake();
            }
            return;
          }
          if (delta < 0 && travel.goal > 0) {
            e.preventDefault();
            if (revealedProducts) {
              revealedProducts = false;
              settings.current.onWheelComplete?.(false);
            }
            travel.goal = Math.max(0, travel.goal + delta * settings.current.speed);
            if (reduced) {
              travel.now = travel.goal;
              render();
            } else {
              wake();
            }
            return;
          }
        }
      };
      let lastX = 0;
      let lastY = 0;
      const onTouchStart = (e: TouchEvent) => {
        lastX = e.touches[0].clientX;
        lastY = e.touches[0].clientY;
      };
      const onTouchMove = (e: TouchEvent) => {
        const t = e.touches[0];
        push(lastY - t.clientY + (lastX - t.clientX));
        lastX = t.clientX;
        lastY = t.clientY;
      };

      const frames = gsap.utils.toArray<HTMLElement>("[data-frame]", box);
      const enter = () => {
        hovered++;
        wake();
      };
      const leave = () => {
        hovered = Math.max(0, hovered - 1);
        wake();
      };
      frames.forEach((f) => {
        f.addEventListener("pointerenter", enter);
        f.addEventListener("pointerleave", leave);
      });
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(box);
      const ro = new ResizeObserver(render);
      ro.observe(box);
      box.addEventListener("wheel", onWheel, { passive: false });
      box.addEventListener("touchstart", onTouchStart, { passive: true });
      box.addEventListener("touchmove", onTouchMove, { passive: true });
      return () => {
        gsap.ticker.remove(tick);
        io.disconnect();
        ro.disconnect();
        frames.forEach((f) => {
          f.removeEventListener("pointerenter", enter);
          f.removeEventListener("pointerleave", leave);
        });
        box.removeEventListener("wheel", onWheel);
        box.removeEventListener("touchstart", onTouchStart);
        box.removeEventListener("touchmove", onTouchMove);
      };
    },
    { scope: section, dependencies: [items.length], revertOnUpdate: true },
  );

  return (
    <section
      ref={section}
      className={`relative h-[calc(100svh-46px)] touch-none overflow-hidden [container-type:inline-size] ${className}`}
    >
      {children}
      {RINGS.map((ring) => {
        const step = ring.count === 7 ? (ring.size <= 20 ? 15 : ring.size <= 28 ? 19 : 25) : 360 / ring.count;
        return (
          <div key={ring.show} className={`pointer-events-none absolute inset-0 ${ring.show}`}>
            <div
              data-wheel
              data-radius={ring.radius}
              className="absolute"
              style={{ left: `${ring.x}cqw`, bottom: `calc(${ring.pad}svh + ${ring.size / 2 + ring.radius}cqw)` }}
            >
              {Array.from({ length: ring.count }, (_, i) => {
                let k = i % items.length;
                if (i === ring.count - 1 && k === 0 && items.length > 2) k = Math.floor(items.length / 2);
                const it = items[k];
                const first = i < items.length;
                const angle = -(((i * step + 180) % 360) - 180);
                return (
                  <div
                    key={i}
                    className="absolute top-0 left-0 aspect-square origin-top-left"
                    style={{
                      width: `${ring.size}cqw`,
                      transform: `rotate(${(-i * step).toFixed(3)}deg) translateY(${ring.radius}cqw) translate(-50%, -50%)`,
                    }}
                  >
                    <div
                      data-frame
                      data-angle={angle.toFixed(2)}
                      data-step={step.toFixed(3)}
                      className="pointer-events-auto size-full overflow-hidden rounded-xl border border-slate-200/70 bg-slate-100 shadow-[0_8px_24px_rgb(0,0,0,0.08)]"
                    >
                      <img
                        src={it.src}
                        alt={first ? it.alt : ""}
                        aria-hidden={first ? undefined : true}
                        decoding="async"
                        className="size-full object-cover"
                      />
                    </div>
                  </div>
                );
              })}
              {/* Curved letter-by-letter greeting aligned along the wheel rim */}
              {"WELCOME TO MAYRA ETHNIC".split("").map((char, idx) => {
                const isBrand = idx >= 11; // "MAYRA ETHNIC"
                const charStep = ring.size <= 20 ? 3.2 : ring.size <= 28 ? 3.8 : 4.6;
                const deg = -(ring.count * step + 4 + idx * charStep);
                return (
                  <div
                    key={`greeting-${idx}`}
                    className="pointer-events-none absolute top-0 left-0 flex origin-top-left items-center justify-center"
                    style={{
                      transform: `rotate(${deg.toFixed(3)}deg) translateY(${ring.radius}cqw) translate(-50%, -50%)`,
                    }}
                  >
                    <span
                      className={`select-none font-bold leading-none ${
                        isBrand ? "text-mayra-orange" : "text-slate-900"
                      }`}
                      style={{ fontSize: `${Math.round(ring.size * 0.42 * 10) / 10}cqw` }}
                    >
                      {char === " " ? "\u00A0" : char}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default PhotoWheel;
