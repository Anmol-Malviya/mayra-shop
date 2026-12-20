"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { FashionShowcase } from "./FashionShowcase";
import { ProductDetailSection } from "./ProductDetailSection";
import type { FashionModel } from "./types";

export function InteractiveShowroomExperience() {
  const [selectedModel, setSelectedModel] = useState<FashionModel | null>(null);
  const [detailImageVisible, setDetailImageVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const flipImgRef = useRef<HTMLImageElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);

  const cleanupFlip = useCallback(() => {
    if (flipImgRef.current) {
      flipImgRef.current.remove();
      flipImgRef.current = null;
    }
  }, []);

  const handleSelectModel = useCallback(
    (model: FashionModel, sourceImg: HTMLImageElement) => {
      if (isTransitioning) return;

      setIsTransitioning(true);
      setDetailImageVisible(false);
      sourceImgRef.current = sourceImg;

      const startRect = sourceImg.getBoundingClientRect();
      setSelectedModel(model);

      // Update URL history without page reload
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("model", model.id);
        window.history.pushState({ modelId: model.id }, "", url.toString());
      } catch {
        // Ignore history errors
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const detailSection = document.getElementById(
            "product-detail-section"
          );
          const destImg = document.getElementById("product-detail-image");

          if (!detailSection || !destImg) {
            setDetailImageVisible(true);
            setIsTransitioning(false);
            return;
          }

          const targetScrollY =
            detailSection.getBoundingClientRect().top + window.scrollY - 72;

          if (prefersReducedMotion) {
            window.scrollTo({ top: targetScrollY, behavior: "auto" });
            setDetailImageVisible(true);
            setIsTransitioning(false);
            return;
          }

          cleanupFlip();
          const clone = document.createElement("img");
          clone.src = model.imageUrl;
          clone.alt = model.name;
          clone.style.position = "fixed";
          clone.style.left = `${startRect.left}px`;
          clone.style.top = `${startRect.top}px`;
          clone.style.width = `${startRect.width}px`;
          clone.style.height = `${startRect.height}px`;
          clone.style.objectFit = "contain";
          clone.style.objectPosition = "bottom center";
          clone.style.zIndex = "90";
          clone.style.pointerEvents = "none";
          clone.style.willChange = "transform, left, top, width, height";
          document.body.appendChild(clone);
          flipImgRef.current = clone;

          if (activeTlRef.current) activeTlRef.current.kill();
          const scrollProxy = { y: window.scrollY };
          const tl = gsap.timeline({
            onComplete: () => {
              setDetailImageVisible(true);
              cleanupFlip();
              setIsTransitioning(false);
            },
          });
          activeTlRef.current = tl;

          // Step A: Subtle foreground elevation
          tl.to(clone, {
            scale: 1.06,
            y: -14,
            duration: 0.35,
            ease: "power3.out",
          });

          // Step B & C: Real document scroll + FLIP travel to left column
          tl.to(
            scrollProxy,
            {
              y: targetScrollY,
              duration: 0.95,
              ease: "power3.inOut",
              onUpdate: () => {
                window.scrollTo(0, scrollProxy.y);
              },
            },
            "relocate"
          );

          tl.add(() => {
            const destRect = destImg.getBoundingClientRect();
            const finalTop = destRect.top + window.scrollY - targetScrollY;
            gsap.to(clone, {
              left: destRect.left,
              top: finalTop,
              width: destRect.width,
              height: destRect.height,
              scale: 1,
              y: 0,
              duration: 0.95,
              ease: "power3.inOut",
            });
          }, "relocate");
        });
      });
    },
    [isTransitioning, cleanupFlip]
  );

  const handleBack = useCallback(() => {
    if (isTransitioning || !selectedModel) return;
    setIsTransitioning(true);

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("model");
      window.history.pushState({}, "", url.toString());
    } catch {
      // Ignore
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      window.scrollTo({ top: 0, behavior: "auto" });
      setDetailImageVisible(false);
      setSelectedModel(null);
      setIsTransitioning(false);
      return;
    }

    const destImg = document.getElementById("product-detail-image");
    const sourceImg = sourceImgRef.current;

    if (!destImg || !sourceImg) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setDetailImageVisible(false);
      setSelectedModel(null);
      setIsTransitioning(false);
      return;
    }

    const fromRect = destImg.getBoundingClientRect();
    setDetailImageVisible(false);

    cleanupFlip();
    const clone = document.createElement("img");
    clone.src = selectedModel.imageUrl;
    clone.alt = selectedModel.name;
    clone.style.position = "fixed";
    clone.style.left = `${fromRect.left}px`;
    clone.style.top = `${fromRect.top}px`;
    clone.style.width = `${fromRect.width}px`;
    clone.style.height = `${fromRect.height}px`;
    clone.style.objectFit = "contain";
    clone.style.objectPosition = "center";
    clone.style.zIndex = "90";
    clone.style.pointerEvents = "none";
    document.body.appendChild(clone);
    flipImgRef.current = clone;

    if (activeTlRef.current) activeTlRef.current.kill();
    const scrollProxy = { y: window.scrollY };
    const tl = gsap.timeline({
      onComplete: () => {
        cleanupFlip();
        setSelectedModel(null);
        setIsTransitioning(false);
      },
    });
    activeTlRef.current = tl;

    tl.to(scrollProxy, {
      y: 0,
      duration: 0.9,
      ease: "power3.inOut",
      onUpdate: () => {
        window.scrollTo(0, scrollProxy.y);
      },
    });

    tl.add(() => {
      const targetRect = sourceImg.getBoundingClientRect();
      gsap.to(clone, {
        left: targetRect.left,
        top: targetRect.top,
        width: targetRect.width,
        height: targetRect.height,
        duration: 0.9,
        ease: "power3.inOut",
      });
    }, "<");
  }, [isTransitioning, selectedModel, cleanupFlip]);

  // Direct URL / refresh support for /?model=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modelId = params.get("model");
    if (!modelId) return;

    fetch("/api/models", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data.models)) return;
        const found = data.models.find((m: FashionModel) => m.id === modelId);
        if (found) {
          setSelectedModel(found);
          setDetailImageVisible(true);
          requestAnimationFrame(() => {
            const el = document.getElementById("product-detail-section");
            if (el) {
              const top = el.getBoundingClientRect().top + window.scrollY - 72;
              window.scrollTo({ top, behavior: "smooth" });
            }
          });
        }
      })
      .catch(() => {});
  }, []);

  // Browser Back button support
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (!params.get("model") && selectedModel) {
        handleBack();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [selectedModel, handleBack]);

  useEffect(() => {
    return () => {
      if (activeTlRef.current) activeTlRef.current.kill();
      cleanupFlip();
    };
  }, [cleanupFlip]);

  return (
    <>
      <section
        aria-label="Hero"
        className="relative z-10 mt-14 flex px-4 pb-6 pl-[72px] sm:px-8 sm:pb-8 sm:pl-[88px]"
      >
        <div className="h-[460px] w-full sm:h-[530px] lg:h-[590px]">
          <FashionShowcase
            onSelectModel={handleSelectModel}
            selectedModelId={selectedModel?.id ?? null}
            isPaused={Boolean(selectedModel) || isTransitioning}
          />
        </div>
      </section>

      <ProductDetailSection
        model={selectedModel}
        imageVisible={detailImageVisible}
        onBack={handleBack}
      />
    </>
  );
}
