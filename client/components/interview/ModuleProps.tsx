import React from "react";
import { MODULE_THEMES, type InterviewModule } from "./moduleTheme.ts";

/**
 * Restrained decorative cues for each module (icons only, no invented copy).
 * Purely presentational: aria-hidden, hidden on small screens.
 */
export function ModuleProps({ module, className = "" }: { module: InterviewModule; className?: string }) {
  const [Main, Second, Third] = MODULE_THEMES[module].props;
  return (
    <div aria-hidden="true" className={`relative select-none ${className}`}>
      <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(243,201,107,0.28),transparent_68%)]" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-[#e8b84f]/50 bg-[#10264b]/80 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.7)]">
          <Main className="h-12 w-12 text-[#f3c96b]" />
        </div>
        <div className="absolute -left-1 bottom-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e8b84f]/40 bg-[#07152f]/85">
          <Second className="h-7 w-7 text-[#e8b84f]" />
        </div>
        <div className="absolute -right-2 top-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e8b84f]/40 bg-[#07152f]/85">
          <Third className="h-6 w-6 text-[#e8b84f]" />
        </div>
      </div>
    </div>
  );
}
