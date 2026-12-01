import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Layers,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import type { InterviewAnswer, InterviewQuestion } from "../../../shared/interviewTypes.ts";
import {
  DEFAULT_EXPRESSION_MAPPING,
  type ExpressionMappingConfig,
  resolveInterviewerExpression,
} from "../../../shared/expressionMapping.ts";
import { DEFAULT_INTERVIEWER, type InterviewerProfile } from "../../../shared/interviewerProfile.ts";
import { InterviewerAvatar } from "./InterviewerAvatar.tsx";
import { ModuleProps } from "./ModuleProps.tsx";
import { MODULE_THEMES, type InterviewModule } from "./moduleTheme.ts";
import { SkLogo } from "../brand/SkLogo.tsx";

interface CareerInterviewExperienceProps {
  moduleTitle: string;
  /** Selects the contextual visual identity. Defaults to "career". */
  module?: InterviewModule;
  interviewer?: InterviewerProfile;
  questions: InterviewQuestion[];
  answers: Record<string, InterviewAnswer>;
  currentIndex: number;
  savingState: "IDLE" | "SAVING" | "SAVED" | "ERROR";
  expressionMapping?: ExpressionMappingConfig;
  showGroupLabel?: boolean;
  submitLabel?: string;
  onSelectAnswer: (questionId: string, selectedOption: string | null, specialState: string | null) => void;
  onIndexChange: (index: number) => void;
  onRetrySave?: () => void;
  onExitToIntro: () => void;
  onFinishToReview: () => void;
}

export function CareerInterviewExperience({
  moduleTitle,
  module = "career",
  interviewer = DEFAULT_INTERVIEWER,
  questions,
  answers,
  currentIndex,
  savingState,
  expressionMapping = DEFAULT_EXPRESSION_MAPPING,
  showGroupLabel = true,
  submitLabel = "Tinjau Jawaban",
  onSelectAnswer,
  onIndexChange,
  onRetrySave,
  onExitToIntro,
  onFinishToReview,
}: CareerInterviewExperienceProps) {
  const [transitionNote, setTransitionNote] = useState<string | null>(null);
  const [transitionSensitive, setTransitionSensitive] = useState(false);
  const [showIndexDrawer, setShowIndexDrawer] = useState(false);
  // Accessibility: after the question changes, move keyboard/screen-reader focus to the new
  // question heading. Skipped on first render so the page does not steal focus on load.
  const questionHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasMountedRef = useRef(false);

  const safeIndex = Math.max(0, Math.min(currentIndex, questions.length - 1));
  const currentQuestion = questions[safeIndex];
  const currentAnswer = answers[currentQuestion.id];

  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    return Boolean(a && (a.selectedOption || a.specialState));
  }).length;
  const progressPct = Math.round(((safeIndex + 1) / questions.length) * 100);
  const isLast = safeIndex === questions.length - 1;

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    questionHeadingRef.current?.focus();
  }, [safeIndex]);

  // Dimension progress is derived from the questions' own groupLabel values
  // (never hard-coded); shown only when the data actually has several groups.
  const dimensionLabels: string[] = [];
  for (const q of questions) {
    if (!dimensionLabels.includes(q.groupLabel)) dimensionLabels.push(q.groupLabel);
  }
  const dimensionIndex = dimensionLabels.indexOf(currentQuestion.groupLabel) + 1;
  const showDimension = dimensionLabels.length > 1 && dimensionLabels.length < questions.length;
  const theme = MODULE_THEMES[module];
  const ModuleIcon = theme.icon;

  const activeExpression = resolveInterviewerExpression({
    questionContext: currentQuestion.questionContext,
    stage: transitionNote
      ? "TRANSITION"
      : isLast
        ? "CLOSING"
        : "PROMPT",
    isSpecialOrSensitiveResponse: transitionSensitive,
    mapping: expressionMapping,
  });

  function advanceAfterSelection(selectedSpecial: boolean) {
    if (currentQuestion.transitionLine) {
      setTransitionSensitive(selectedSpecial || currentQuestion.questionContext === "sensitive");
      setTransitionNote(currentQuestion.transitionLine);
    } else {
      setTransitionNote(null);
    }
  }

  function handlePickOption(optionKey: string) {
    onSelectAnswer(currentQuestion.id, optionKey, null);
    advanceAfterSelection(false);
  }

  function handlePickSpecial(specialState: string) {
    onSelectAnswer(currentQuestion.id, null, specialState);
    advanceAfterSelection(true);
  }

  function handleNext() {
    setTransitionNote(null);
    if (isLast) {
      onFinishToReview();
      return;
    }
    onIndexChange(safeIndex + 1);
  }

  function handlePrev() {
    setTransitionNote(null);
    if (safeIndex > 0) {
      onIndexChange(safeIndex - 1);
    }
  }

  function handleSkip() {
    setTransitionNote(null);
    onSelectAnswer(currentQuestion.id, null, "SKIPPED");
    if (isLast) {
      onFinishToReview();
    } else {
      onIndexChange(safeIndex + 1);
    }
  }

  const saveLabel =
    savingState === "SAVING" ? "Menyimpan..." : savingState === "ERROR" ? "Gagal simpan" : "Tersimpan";

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Header: module identity + official SK logo */}
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <button
            type="button"
            onClick={onExitToIntro}
            className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{moduleTitle}</span>
          </button>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#07152f] text-[#f3c96b] ring-1 ring-[#e8b84f]/60"
            >
              <ModuleIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
                {theme.eyebrow}
              </p>
              <p className="font-display text-xl sm:text-2xl font-bold leading-tight text-[#07152f]">
                {theme.title}
                <span className="hidden sm:inline text-base font-semibold text-slate-600">
                  {" "}
                  — {theme.subtitle}
                </span>
              </p>
            </div>
          </div>
        </div>
        <SkLogo className="hidden md:block w-44 shrink-0" />
      </header>

      {/* Progress area */}
      <div className="rounded-2xl bg-[#07152f] px-4 py-3 text-[#fff7ec] ring-1 ring-[#e8b84f]/30">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-2 tabular-nums">
            <ClipboardList aria-hidden="true" className="h-4 w-4 text-[#e8b84f]" />
            <span>
              Pertanyaan <strong className="text-[#f3c96b]">{safeIndex + 1}</strong> dari{" "}
              {questions.length}
            </span>
          </span>
          {showDimension && (
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Layers aria-hidden="true" className="h-4 w-4 text-[#e8b84f]" />
              <span>
                Dimensi <strong className="text-[#f3c96b]">{dimensionIndex}</strong> dari{" "}
                {dimensionLabels.length}
              </span>
            </span>
          )}
          <span className="tabular-nums text-[#e8ded0]">{answeredCount} terjawab</span>
          <span
            role="status"
            aria-live="polite"
            className={`ml-auto inline-flex items-center gap-2 tabular-nums ${
              savingState === "ERROR" ? "font-semibold text-red-300" : "text-[#e8ded0]"
            }`}
          >
            <span>{saveLabel}</span>
            {savingState === "ERROR" && onRetrySave && (
              <button
                type="button"
                onClick={onRetrySave}
                className="inline-flex items-center gap-1 text-[#f3c96b] underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Coba lagi</span>
              </button>
            )}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-3">
          <div
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#1a3560]"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres wawancara ${progressPct} persen`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#e8b84f] to-[#f3c96b] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="w-10 text-right text-xs font-semibold tabular-nums text-[#f3c96b]">
            {progressPct}%
          </span>
        </div>
      </div>

      {/* Interview scene: Sarah, connected bubble, answers */}
      <section
        data-question-id={currentQuestion.id}
        data-module={module}
        className="scene-backdrop rounded-[28px] border border-[#e8b84f]/35 p-3 sm:p-6"
      >
        <div className="scene-content grid grid-cols-[92px_1fr] sm:grid-cols-[150px_1fr] lg:grid-cols-[250px_1fr] xl:grid-cols-[270px_minmax(0,1fr)_190px] gap-x-4 sm:gap-x-7 gap-y-5">
          {/* Sarah */}
          <div className="col-start-1 row-start-1 lg:row-span-2 self-start">
            <div className="lg:hidden">
              <InterviewerAvatar
                expression={activeExpression}
                interviewer={interviewer}
                variant="compact"
              />
            </div>
            <div className="hidden lg:block">
              <InterviewerAvatar
                expression={activeExpression}
                interviewer={interviewer}
                variant="portrait"
              />
            </div>
          </div>

          {/* Speech bubble (tail points to Sarah) */}
          <div className="col-start-2 row-start-1 min-w-0">
            <div className="bubble rounded-[28px] border border-white/70 bg-[#fffaf2] p-4 sm:p-6 text-[#07152f] shadow-[0_18px_38px_-16px_rgba(0,0,0,0.7)]">
              <p className="mb-2 inline-flex rounded-full bg-[#e8b84f] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#07152f]">
                {showGroupLabel ? `Interviewer · ${currentQuestion.groupLabel}` : "Interviewer · Refleksi pribadi"}
              </p>
              <h1
                ref={questionHeadingRef}
                tabIndex={-1}
                className="font-display text-base sm:text-xl font-bold leading-snug text-[#07152f] outline-none"
              >
                {currentQuestion.prompt}
              </h1>
              {currentQuestion.helperNote && (
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                  {currentQuestion.helperNote}
                </p>
              )}
            </div>
          </div>

          {/* Answers */}
          <div className="col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2 min-w-0 space-y-3">
            {/* Non-judgmental transition acknowledgment if triggered */}
            {transitionNote && (
              <div
                role="status"
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e8b84f]/60 bg-[#fbf3e4] px-4 py-3 text-sm text-[#07152f] sm:flex-row sm:items-center"
              >
                <span>{transitionNote}</span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="gold-pill inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <span>{isLast ? submitLabel : "Lanjut Pertanyaan Berikutnya"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-2.5" role="group" aria-label={`Pilihan jawaban untuk pertanyaan ${safeIndex + 1}`}>
              {currentQuestion.options.map((opt) => {
                const selected = currentAnswer?.selectedOption === opt.key && !currentAnswer?.specialState;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handlePickOption(opt.key)}
                    className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[#f3c96b] bg-gradient-to-r from-[#f3c96b] to-[#e8b84f] text-[#07152f] shadow-[0_8px_20px_-10px_rgba(232,184,79,0.9)]"
                        : "border-transparent bg-[#fff7ec] text-[#07152f] hover:border-[#e8b84f] hover:bg-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected
                          ? "border-[#07152f] bg-[#07152f] text-[#f3c96b]"
                          : "border-slate-400 bg-white text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm sm:text-[15px] font-semibold leading-snug">{opt.label}</span>
                      {opt.hint && (
                        <span className={`mt-0.5 block text-xs ${selected ? "text-[#07152f]/80" : "text-slate-600"}`}>
                          {opt.hint}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Special / Non-Numeric Response Options */}
            {currentQuestion.specialOptions && currentQuestion.specialOptions.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-[#e8ded0]">
                  Atau pilih kondisi non-numerik (tidak dihitung sebagai nilai nol):
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {currentQuestion.specialOptions.map((sp) => {
                    const selected = currentAnswer?.specialState === sp.state;
                    return (
                      <button
                        key={sp.state}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handlePickSpecial(sp.state)}
                        className={`min-h-[48px] rounded-xl border-2 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? "border-[#f3c96b] bg-[#f6e7c6] text-[#07152f]"
                            : "border-[#e8b84f]/30 bg-[#0a1b37] text-[#fff7ec] hover:border-[#e8b84f]"
                        }`}
                      >
                        <span className="flex items-center gap-2 text-xs font-semibold">
                          {selected && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
                          {sp.label}
                        </span>
                        {sp.description && (
                          <span className={`mt-0.5 block text-[11px] leading-snug ${selected ? "text-slate-700" : "text-[#e8ded0]"}`}>
                            {sp.description}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Contextual props — decorative, large screens only */}
          <div className="hidden xl:flex col-start-3 row-span-2 row-start-1 items-center justify-center">
            <ModuleProps module={module} />
          </div>
        </div>

        {/* Navigation footer */}
        <div className="scene-content mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#07152f]/90 px-3 py-2.5 ring-1 ring-[#e8b84f]/35">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={handlePrev}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-[#fff7ec] hover:bg-[#1a3560] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Pertanyaan sebelumnya</span>
            </button>

            {currentQuestion.allowSkip !== false && (
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e8b84f]/40 px-3.5 py-2 text-xs font-medium text-[#e8ded0] hover:bg-[#1a3560] cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Lewati</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="gold-pill inline-flex min-h-[48px] w-full sm:w-auto justify-center items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-[0_8px_20px_-10px_rgba(232,184,79,0.9)] hover:brightness-105 transition cursor-pointer"
          >
            <span>{isLast ? submitLabel : "Lanjutkan"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Collapsible Question Navigator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <button
          type="button"
          onClick={() => setShowIndexDrawer((prev) => !prev)}
          aria-expanded={showIndexDrawer}
          className="flex min-h-[32px] w-full items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <span>Peta Pertanyaan ({answeredCount}/{questions.length} terisi)</span>
          {showIndexDrawer ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showIndexDrawer && (
          <div className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-12">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const hasNumeric = Boolean(ans?.selectedOption);
              const hasSpecial = Boolean(ans?.specialState);
              const active = idx === safeIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Pertanyaan ${idx + 1}${
                    hasNumeric ? ", terjawab" : hasSpecial ? ", status khusus" : ", belum dijawab"
                  }${active ? ", sedang dibuka" : ""}`}
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    setTransitionNote(null);
                    onIndexChange(idx);
                  }}
                  className={`min-h-[40px] rounded-lg border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#07152f] bg-[#07152f] text-[#f3c96b] ring-2 ring-[#e8b84f]"
                      : hasNumeric
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : hasSpecial
                          ? "border-amber-300 bg-amber-50 text-amber-900"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
