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
      <div className="pointer-events-none relative z-20 flex flex-col justify-between gap-4 px-[5vw] pt-[7.5svh] sm:flex-row sm:items-end sm:pt-[8svh]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mayra-orange sm:text-xs">
            Men&apos;s Ethnic Showroom
          </p>
          <h1
            className="mt-2.5 w-[clamp(112px,21vw,255px)] sm:mt-4"
            style={{ animation: "textRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both" }}
          >
            <span className="sr-only">MAYRA ETHNIC</span>
            <img
              src="/mayra-logo.png"
              alt="MAYRA ETHNIC"
              width={435}
              height={294}
              className="block h-auto w-full object-contain object-left opacity-90"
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
