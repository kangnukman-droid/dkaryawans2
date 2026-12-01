import React from "react";

interface WordmarkProps {
  /** "md" for sidebar/header, "lg" for hero use. */
  size?: "sm" | "md" | "lg";
  showLockup?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<WordmarkProps["size"]>, string> = {
  sm: "text-3xl",
  md: "text-4xl",
  lg: "text-6xl",
};

/**
 * D'karyawans wordmark — the ONLY place the handwritten script face is used.
 * Cream lettering on navy, warm gold hand-drawn underline, optional
 * "by SEKOLAH KEHIDUPAN" lockup.
 */
export function Wordmark({ size = "md", showLockup = true, className = "" }: WordmarkProps) {
  return (
    <span className={`inline-flex flex-col items-start leading-none ${className}`}>
      <span className="relative inline-block">
        <span
          className={`font-script font-bold text-[#fff7ec] tracking-tight ${SIZE_CLASS[size]}`}
        >
          D&apos;karyawans
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 10"
          preserveAspectRatio="none"
          className="absolute left-0 right-0 -bottom-0.5 h-2 w-full text-[#e8b84f]"
        >
          <path
            d="M2 7 C 25 2, 55 9, 80 4 S 110 3, 118 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showLockup && (
        <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8ded0]">
          by Sekolah Kehidupan
        </span>
      )}
    </span>
  );
}
