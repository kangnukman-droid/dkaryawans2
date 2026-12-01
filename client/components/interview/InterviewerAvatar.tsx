import React, { useState } from "react";
import type { ExpressionCatalogEntry } from "../../../shared/interviewTypes.ts";
import { resolveExpressionAsset } from "../../../shared/expressionMapping.ts";
import { DEFAULT_INTERVIEWER, type InterviewerProfile } from "../../../shared/interviewerProfile.ts";

interface InterviewerAvatarProps {
  expression: ExpressionCatalogEntry;
  interviewer?: InterviewerProfile;
  /**
   * portrait — tall scene portrait with nameplate (interview scene)
   * compact  — small round-cornered portrait used beside a speech bubble
   */
  variant?: "portrait" | "compact";
  /** Hide the visible nameplate (e.g. when the name is shown elsewhere). */
  hideNameplate?: boolean;
  className?: string;
}

/**
 * Shows the interviewer from the supplied official reference crops.
 * Expressions without an official asset fall back to the neutral EX-01 portrait;
 * this is flagged via `data-expression-fallback` (never presented as a final asset).
 */
export function InterviewerAvatar({
  expression,
  interviewer = DEFAULT_INTERVIEWER,
  variant = "portrait",
  hideNameplate = false,
  className = "",
}: InterviewerAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const asset = resolveExpressionAsset(expression);
  const showImage = Boolean(asset.url) && !imgError;

  const frame =
    variant === "portrait"
      ? "aspect-[3/5] w-full rounded-3xl"
      : "aspect-[3/4] w-full rounded-2xl";

  return (
    <figure
      className={`relative m-0 ${className}`}
      data-expression-id={expression.id}
      data-expression-shown={asset.shownId}
      data-expression-fallback={asset.isFallback ? "true" : "false"}
    >
      <div
        className={`relative overflow-hidden border border-[#e8b84f]/50 bg-[#10264b] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)] ${frame}`}
      >
        {showImage ? (
          <img
            src={asset.url!}
            alt={`${interviewer.name}, ${interviewer.role} — ${expression.meaning}`}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
            decoding="async"
          />
        ) : (
          <div
            role="img"
            aria-label={`${interviewer.name}, ${interviewer.role}`}
            className="flex h-full w-full items-center justify-center text-5xl font-bold text-[#e8b84f]"
          >
            {interviewer.name.charAt(0)}
          </div>
        )}
        {/* soft warm vignette so the nameplate stays legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#07152f]/70 to-transparent"
        />
      </div>

      {!hideNameplate && (
        <figcaption
          className={`absolute left-2 right-2 flex items-center gap-2 rounded-full border border-[#e8b84f]/70 bg-[#07152f]/95 px-2.5 py-1.5 text-[#fff7ec] shadow-lg ${
            variant === "portrait" ? "bottom-3 sm:left-3 sm:right-3 sm:gap-2.5 sm:px-3 sm:py-2" : "bottom-1.5 justify-center"
          }`}
        >
          <span
            aria-hidden="true"
            className={`${variant === "portrait" ? "hidden sm:flex" : "hidden"} h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e8b84f] text-[#07152f]`}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
            </svg>
          </span>
          <span className="min-w-0 leading-tight">
            <span className={`block truncate font-bold ${variant === "portrait" ? "text-sm" : "text-xs"}`}>
              {interviewer.name}
            </span>
            {variant === "portrait" && (
              <span className="hidden sm:block truncate text-[10px] text-[#e8ded0]">{interviewer.role}</span>
            )}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
