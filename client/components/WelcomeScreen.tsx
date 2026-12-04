import React from "react";

const POSTER_SOURCE = new URL(
  "../assets/images/D’karyawans__Kompas_Kehidupan_Kerja.png",
  import.meta.url
).href;

const POSTER_WIDTH = 941;
const POSTER_HEIGHT = 1672;

interface WelcomeScreenProps {
  onContinue: () => void;
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  return (
    <main className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#050f22]">
      <div
        className="relative"
        style={{ width: `min(100vw, calc(100dvh * ${POSTER_WIDTH} / ${POSTER_HEIGHT}))` }}
      >
        <img
          src={POSTER_SOURCE}
          alt="D'karyawans — Kompas Kehidupan Kerja"
          width={POSTER_WIDTH}
          height={POSTER_HEIGHT}
          className="pointer-events-none block h-auto w-full select-none"
          draggable="false"
          fetchPriority="high"
        />
        <button
          type="button"
          onClick={onContinue}
          aria-label="Mulai Refleksi Sekarang"
          className="absolute left-[16.8%] top-[85.3%] h-[6%] w-[66.4%] rounded-full bg-transparent transition-all hover:bg-white/10 active:scale-[0.985] active:bg-white/20 focus-visible:bg-white/15 cursor-pointer"
        />
      </div>
    </main>
  );
}
