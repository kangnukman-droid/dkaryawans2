import React from "react";
import {
  DEFAULT_EXPRESSION_MAPPING,
  resolveInterviewerExpression,
} from "../../../shared/expressionMapping.ts";
import type { InterviewStage, QuestionContext } from "../../../shared/interviewTypes.ts";
import { DEFAULT_INTERVIEWER, type InterviewerProfile } from "../../../shared/interviewerProfile.ts";
import { InterviewerAvatar } from "./InterviewerAvatar.tsx";
import { MODULE_THEMES, type InterviewModule } from "./moduleTheme.ts";

interface InterviewerGuideBannerProps {
  questionContext: QuestionContext;
  stage?: InterviewStage;
  isSpecialOrSensitiveResponse?: boolean;
  eyebrow: string;
  message: string;
  module?: InterviewModule;
  interviewer?: InterviewerProfile;
}

/**
 * Sarah + connected speech bubble. Used by the Salary Check wizard steps
 * (data-entry forms), where the content is a form rather than a Q&A scene.
 */
export function InterviewerGuideBanner({
  questionContext,
  stage = "PROMPT",
  isSpecialOrSensitiveResponse = false,
  eyebrow,
  message,
  module = "salary",
  interviewer = DEFAULT_INTERVIEWER,
}: InterviewerGuideBannerProps) {
  const expression = resolveInterviewerExpression({
    questionContext,
    stage,
    isSpecialOrSensitiveResponse,
    mapping: DEFAULT_EXPRESSION_MAPPING,
  });
  const Icon = MODULE_THEMES[module].icon;

  return (
    <div className="scene-backdrop rounded-3xl border border-[#e8b84f]/30 p-4 sm:p-5">
      <div className="scene-content grid grid-cols-[96px_1fr] sm:grid-cols-[132px_1fr] items-start gap-4 sm:gap-6">
        <InterviewerAvatar expression={expression} interviewer={interviewer} variant="compact" />
        <div className="bubble rounded-3xl bg-[#fff7ec] p-4 sm:p-5 text-[#07152f] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)]">
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e8b84f] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#07152f]">
            <Icon className="h-3 w-3" />
            <span>{eyebrow}</span>
          </p>
          <p className="text-sm sm:text-base font-medium leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
}
