import React from "react";

interface SkLogoProps {
  className?: string;
}

/**
 * Official Sekolah Kehidupan logo, used as the supplied image asset
 * (resized copy of Sekolah_Kehidupan_Official_Logo_Reference.jpg — no redraw,
 * no crop, original 3:2 proportions). The tile background matches the
 * logo's own navy so the artwork is shown unaltered.
 */
export function SkLogo({ className = "" }: SkLogoProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#e8b84f]/30 bg-[#021039] ${className}`}
    >
      <img
        src="/assets/brand/sk-logo.jpg"
        alt="Sekolah Kehidupan — 7 Cerita, 1 Kompas, Menuju Diri Sendiri"
        width={768}
        height={512}
        className="block h-auto w-full"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
