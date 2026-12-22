"use client";

import { ShowroomRunway } from "@/components/showroom/ShowroomRunway";
import { SHOWROOM_MODELS } from "@/data/showroomModels";

export function HeroExperience() {
  return (
    <ShowroomRunway
      models={SHOWROOM_MODELS}
      className="bg-cover bg-center bg-no-repeat"
    >
      {/* Full-bleed royal ivory arch background */}
      <img
        src="/hero-bg-royal.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-100"
      />
      <div className="pointer-events-none relative z-20 flex flex-col items-center justify-between gap-4 px-[5vw] pt-[7.5svh] text-center sm:pt-[8svh] lg:flex-row lg:items-end lg:text-left">
        <div className="flex flex-col items-center lg:items-start">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mayra-orange sm:text-xs">
            Men&apos;s Ethnic Showroom
          </p>
          <h1
            className="mx-auto mt-3 w-[clamp(185px,48vw,255px)] sm:mt-4 lg:mx-0 lg:w-[clamp(180px,18vw,255px)]"
            style={{ animation: "textRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both" }}
          >
            <span className="sr-only">MAYRA ETHNIC</span>
            <img
              src="/mayra-logo.png"
              alt="MAYRA ETHNIC"
              width={435}
              height={294}
              className="block h-auto w-full object-contain object-center opacity-90 lg:object-left"
              style={{ filter: "brightness(0)" }}
            />
          </h1>
        </div>
      </div>

      <style>{`
        @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </ShowroomRunway>
  );
}
