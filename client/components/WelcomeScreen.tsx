import React from "react";

const POSTER_SOURCE = new URL(
  "../assets/images/D’karyawans__Kompas_Kehidupan_Kerja.png",
  import.meta.url
).href;

interface WelcomeScreenProps {
  onContinue: () => void;
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#050f22]">
      <div className="relative h-full max-h-dvh w-auto max-w-full aspect-[941/1672]">
        <img
          src={POSTER_SOURCE}
          alt="D'karyawans — Kompas Kehidupan Kerja"
          className="absolute inset-0 block h-full w-full select-none object-contain"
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
