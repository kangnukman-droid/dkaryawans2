import React, { useMemo, useRef } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Compass,
  FileCheck2,
  Loader2,
  Lock,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  CAREER_DIMENSIONS,
  CAREER_OPTION_LABELS,
  CAREER_RELIABILITY_LABELS,
  CAREER_SPECIAL_STATES,
  CAREER_V2_QUESTION_SLOTS,
  LEGACY_CAREER_V1_DIMENSIONS,
  LEGACY_CAREER_V1_QUESTIONS,
  LEGACY_CAREER_V1_VERSION,
  isArchivedCareerVersion,
} from "../../../shared/careerConstants.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../../../shared/careerProvisionalConfig.ts";
import type {
  CareerAssessmentSession,
  CareerOptionKey,
  CareerReport,
  CareerResponseItem,
  CareerSpecialState,
} from "../../../shared/careerTypes.ts";
import type { InterviewAnswer, InterviewQuestion } from "../../../shared/interviewTypes.ts";
import { CareerInterviewExperience } from "../interview/CareerInterviewExperience.tsx";
import { formatShortDate } from "../../formatters.ts";
import { CareerCheckV14Flow } from "./CareerCheckV14Flow.tsx";

export type CareerStage = "INTRO" | "QUESTIONS" | "REVIEW" | "PROCESSING" | "RESULT";

export interface CareerCheckFlowProps {
  onUpdateContext: (payload: { workStatusId?: string; referenceActivityId?: string }) => Promise<void>;
  onStartNewCareerCheck: () => void;
  session: CareerAssessmentSession;
  reports: CareerReport[];
  activeReport: CareerReport | null;
  stage: CareerStage;
  savingState: "IDLE" | "SAVING" | "SAVED" | "ERROR";
  submitting: boolean;
  errorMessage: string | null;
  onStageChange: (stage: CareerStage) => void;
  onUpdateResponses: (
    responses: CareerResponseItem[],
    currentQuestionIndex: number
  ) => Promise<void>;
  onSubmitAssessment: (idempotencyKey: string) => Promise<void>;
  onSelectReportVersion: (report: CareerReport) => void;
  onDeleteSession: () => Promise<void>;
  onBackToDashboard: () => void;
  onOpenMyWorkLifeReport: () => void;
}

const PHASE_LABELS: Record<"IMMEDIATE_2_WEEKS" | "MEDIUM_1_3_MONTHS" | "LONGER_3_12_MONTHS", string> = {
  IMMEDIATE_2_WEEKS: "0–2 Minggu",
  MEDIUM_1_3_MONTHS: "1–3 Bulan",
  LONGER_3_12_MONTHS: "3–12 Bulan",
};

const COST_LABELS: Record<"FREE" | "LOW_COST" | "STRUCTURED", string> = {
  FREE: "Gratis",
  LOW_COST: "Biaya Rendah",
  STRUCTURED: "Terstruktur",
};

function LegacyCareerCheckFlow({
  session,
  reports,
  activeReport,
  stage,
  savingState,
  submitting,
  errorMessage,
  onStageChange,
  onUpdateResponses,
  onSubmitAssessment,
  onSelectReportVersion,
  onDeleteSession,
  onBackToDashboard,
  onOpenMyWorkLifeReport,
}: CareerCheckFlowProps) {
  const submitKeyRef = useRef<string | null>(null);
  const isLegacySession = session.questionnaireVersion === LEGACY_CAREER_V1_VERSION;
  const isBankApproved = CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable;

  const interviewQuestions: InterviewQuestion[] = useMemo(() => {
    if (isLegacySession) {
      return LEGACY_CAREER_V1_QUESTIONS.map((q) => ({
        id: q.id,
        groupLabel: LEGACY_CAREER_V1_DIMENSIONS[q.dimension].indonesianName,
        prompt: q.draftPromptId,
        questionContext: q.questionContext,
        transitionLine: q.transitionLine,
        options: CAREER_OPTION_LABELS,
        allowSkip: true,
        specialOptions: CAREER_SPECIAL_STATES,
      }));
    }

    return CAREER_V2_QUESTION_SLOTS.map((slot, index) => ({
      id: slot.id,
      groupLabel: CAREER_DIMENSIONS[slot.dimension].indonesianName,
      prompt:
        slot.promptText ??
        `Slot Refleksi ${index + 1} (${slot.referencePeriod}): ${slot.constructIntent}`,
      helperNote: slot.promptText
        ? undefined
        : "Ini pratinjau struktur: redaksi final 24 pertanyaan belum disetujui. Jawabanmu tetap tersimpan sebagai catatan, tetapi hasil akhir belum bisa dikirim.",
      questionContext: slot.questionContext,
      transitionLine: slot.transitionLine,
      options: CAREER_OPTION_LABELS,
      allowSkip: true,
      specialOptions: CAREER_SPECIAL_STATES,
    }));
  }, [isLegacySession]);

  const answersRecord: Record<string, InterviewAnswer> = useMemo(() => {
    const out: Record<string, InterviewAnswer> = {};
    for (const r of session.responses) {
      out[r.questionId] = {
        questionId: r.questionId,
        selectedOption: r.option,
        specialState: r.specialState,
      };
    }
    return out;
  }, [session.responses]);

  function handleSelectAnswer(
    questionId: string,
    selectedOption: string | null,
    specialState: string | null
  ) {
    if (isLegacySession) return;
    const now = new Date().toISOString();
    const filtered = session.responses.filter((r) => r.questionId !== questionId);
    const nextItem: CareerResponseItem = {
      questionId,
      option: (selectedOption as CareerOptionKey | null) ?? null,
      specialState: (specialState as CareerSpecialState | null) ?? null,
      updatedAt: now,
    };
    onUpdateResponses([...filtered, nextItem], session.currentQuestionIndex);
  }

  function handleIndexChange(nextIndex: number) {
    onUpdateResponses(session.responses, nextIndex);
  }

  async function handleFinalSubmit() {
    if (submitting || !isBankApproved || isLegacySession) return;
    if (!submitKeyRef.current) {
      submitKeyRef.current = `cc-${session.id}-${Date.now()}`;
    }
    try {
      await onSubmitAssessment(submitKeyRef.current);
      submitKeyRef.current = null;
    } catch {
      submitKeyRef.current = null;
    }
  }

  if (stage === "INTRO") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Dashboard</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-2">
              Career Check · Modul 03
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Apakah Karierku Berkembang &amp; Tangguh?
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Career Check mengajakmu berefleksi tentang enam sisi perjalanan kariermu. Tidak ada
              jawaban benar atau salah, dan tidak ada timer. Pilih yang paling menggambarkan
              kondisimu saat ini.
            </p>
          </div>

          {!isBankApproved && !isLegacySession && (
            <div
              role="note"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3"
            >
              <Lock aria-hidden="true" className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Mode pratinjau — bank soal final belum disetujui</p>
                <p className="leading-relaxed text-amber-900">
                  Kamu tetap bisa menelusuri enam dimensi dan menyimpan jawaban sebagai catatan.
                  Pengiriman hasil akhir serta prospek pasar kerja eksternal sengaja dinonaktifkan
                  sampai bank soal dan sumber data resmi disetujui (OD-CC-01 dan OD-CC-02).
                </p>
              </div>
            </div>
          )}

          <section aria-labelledby="career-dimensions-heading" className="space-y-3">
            <h2 id="career-dimensions-heading" className="font-semibold text-sm text-slate-900">
              Enam sisi yang akan kamu jelajahi
            </h2>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(isLegacySession
                ? (["C1", "C2", "C3", "C4"] as const).map((id) => LEGACY_CAREER_V1_DIMENSIONS[id])
                : (["C1", "C2", "C3", "C4", "C5", "C6"] as const).map((id) => CAREER_DIMENSIONS[id])
              ).map((dim, idx) => (
                <li
                  key={dim.indonesianName}
                  className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#07152f] text-xs font-bold text-[#f3c96b]"
                  >
                    {idx + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">
                      {dim.indonesianName}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                      {dim.description}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-100">
            <div className="space-y-1.5">
              <TrendingUp aria-hidden="true" className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Satu pertanyaan per layar</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kamu bisa kembali ke pertanyaan sebelumnya atau melewati yang belum ingin dijawab.
              </p>
            </div>
            <div className="space-y-1.5">
              <FileCheck2 aria-hidden="true" className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Tersimpan otomatis</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Jawabanmu tersimpan sebagai draf, jadi kamu bisa berhenti dan melanjutkan nanti.
              </p>
            </div>
            <div className="space-y-1.5">
              <Compass aria-hidden="true" className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Belum dipikirkan? Tidak apa-apa</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pilihan &ldquo;Belum Memikirkan Tahap Ini&rdquo; dicatat terpisah dan tidak dihitung
                sebagai nol.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Versi kuesioner: {session.questionnaireVersion}
            </p>
            <button
              type="button"
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>
                {session.responses.length > 0
                  ? `Lanjutkan (${session.responses.length}/${interviewQuestions.length} Terisi)`
                  : isBankApproved
                    ? "Mulai Career Check"
                    : "Mulai Pratinjau"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "QUESTIONS") {
    return (
      <div className="space-y-2">
        {!isBankApproved && !isLegacySession && (
          <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-6">
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-center gap-2.5">
              <Lock aria-hidden="true" className="h-4 w-4 text-amber-700 shrink-0" />
              <span role="note">
                Mode pratinjau: redaksi final 24 pertanyaan belum disetujui, jadi hasil akhir belum
                bisa dikirim.
              </span>
            </div>
          </div>
        )}
        <CareerInterviewExperience
          moduleTitle="Career Check · Pengantar"
          module="career"
          showGroupLabel={false}
          questions={interviewQuestions}
          answers={answersRecord}
          currentIndex={session.currentQuestionIndex}
          savingState={savingState}
          submitLabel="Tinjau Jawabanku"
          onSelectAnswer={handleSelectAnswer}
          onIndexChange={handleIndexChange}
          onRetrySave={() => onUpdateResponses(session.responses, session.currentQuestionIndex)}
          onExitToIntro={() => onStageChange("INTRO")}
          onFinishToReview={() => onStageChange("REVIEW")}
        />
      </div>
    );
  }

  if (stage === "REVIEW") {
    const responseMap = new Map(session.responses.map((r) => [r.questionId, r]));
    const numericCount = session.responses.filter((r) => r.option !== null).length;
    const specialCount = session.responses.filter(
      (r) => r.option === null && r.specialState !== null
    ).length;
    const activeDims = isLegacySession
      ? (["C1", "C2", "C3", "C4"] as const)
      : (["C1", "C2", "C3", "C4", "C5", "C6"] as const);
    const totalCount = interviewQuestions.length;
    const unansweredCount = Math.max(0, totalCount - numericCount - specialCount);

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <button
          type="button"
          onClick={() => onStageChange("QUESTIONS")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Struktur Soal</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-blue-700">Tinjau Jawaban</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Ringkasan jawabanmu ({totalCount} pertanyaan)
            </h1>
          </div>

          {!isBankApproved && !isLegacySession && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
              <Lock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Hasil akhir belum bisa dikirim (OD-CC-01 &amp; OD-CC-02)
                </p>
                <p className="leading-relaxed">
                  Bank 24 soal final dan sumber bukti pasar kerja eksternal belum disetujui atau
                  tersedia. Jawabanmu tetap tersimpan sebagai draf; aplikasi sengaja tidak
                  mengeluarkan skor sementara seolah-olah itu hasil final.
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-600">Terjawab</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {numericCount}/{totalCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-600">Dilewati / pilihan khusus</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {specialCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-600">Belum diisi</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-700 tabular-nums">
                {Math.max(0, totalCount - numericCount - specialCount)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {activeDims.map((dimId) => {
              const dimQs = isLegacySession
                ? LEGACY_CAREER_V1_QUESTIONS.filter((q) => q.dimension === dimId)
                : CAREER_V2_QUESTION_SLOTS.filter((q) => q.dimension === dimId);
              const dimNumeric = dimQs.filter((q) => responseMap.get(q.id)?.option).length;
              const dimMeta = isLegacySession
                ? LEGACY_CAREER_V1_DIMENSIONS[dimId as "C1" | "C2" | "C3" | "C4"]
                : CAREER_DIMENSIONS[dimId];
              return (
                <div
                  key={dimId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {dimId} · {dimMeta.indonesianName}
                    </p>
                    <p className="text-xs text-slate-500">{dimMeta.description}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {dimNumeric}/{dimQs.length} terjawab
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const firstIdx = interviewQuestions.findIndex(
                          (q) => q.id === dimQs[0]?.id
                        );
                        onUpdateResponses(session.responses, Math.max(0, firstIdx));
                        onStageChange("QUESTIONS");
                      }}
                      className="min-h-[40px] px-2 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      Buka<span className="sr-only"> {dimMeta.indonesianName}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {unansweredCount > 0 && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-xl border border-[#e8b84f]/60 bg-[#fbf3e4] px-4 py-3 text-sm text-slate-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>
                Masih ada <strong>{unansweredCount}</strong> pertanyaan yang belum diisi. Kamu bisa
                melengkapinya sekarang atau melanjutkan nanti.
              </span>
              <button
                type="button"
                onClick={() => {
                  const firstOpen = interviewQuestions.findIndex(
                    (q) => !responseMap.has(q.id)
                  );
                  onUpdateResponses(session.responses, Math.max(0, firstOpen));
                  onStageChange("QUESTIONS");
                }}
                className="min-h-[40px] shrink-0 rounded-full bg-[#07152f] px-4 py-2 text-xs font-semibold text-[#f3c96b] cursor-pointer"
              >
                Ke pertanyaan yang belum diisi
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Kembali ke Pertanyaan
            </button>
            <button
              type="button"
              disabled={submitting || !isBankApproved || isLegacySession}
              aria-describedby={!isBankApproved ? "career-submit-blocked-note" : undefined}
              onClick={handleFinalSubmit}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>
                {!isBankApproved
                  ? "Menunggu Persetujuan Bank Soal"
                  : submitting
                    ? "Memproses..."
                    : "Kirim & Hitung Hasil"}
              </span>
              {!isBankApproved ? <Lock aria-hidden="true" className="h-4 w-4" /> : <ArrowRight aria-hidden="true" className="h-4 w-4" />}
            </button>
          </div>
          {!isBankApproved && !isLegacySession && (
            <p id="career-submit-blocked-note" className="text-xs text-slate-600 leading-relaxed">
              Tombol kirim aktif setelah pemilik produk menyetujui bank soal final. Sampai saat itu,
              kamu bisa terus mengisi dan mengubah jawaban; semuanya tersimpan sebagai draf.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (stage === "PROCESSING") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Menjalankan Mesin Career Check...
        </h1>
        <p className="text-sm text-slate-600">
          Menghitung 6 dimensi deskriptif, memeriksa bukti prospek kerja, ketahanan karier, kesiapan
          pascakarier, dan memilih aksi berbiaya rendah.
        </p>
      </div>
    );
  }

  // Stage: RESULT
  if (!activeReport) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-sm text-slate-600">Laporan Career Check belum tersedia.</p>
        <button
          type="button"
          onClick={() => onStageChange("REVIEW")}
          className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          Kembali ke Tinjauan
        </button>
      </div>
    );
  }

  const { scoring, reliability, futureOutlook, resilience, postCareer, actions, interpretation } =
    activeReport;
  const isLegacyReport =
    Boolean(activeReport.legacyReadOnly) ||
    scoring.questionnaireVersion === LEGACY_CAREER_V1_VERSION;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Dashboard</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {reports.length > 1 && (
            <select
              aria-label="Pilih versi laporan Career Check"
              value={activeReport.id}
              onChange={(e) => {
                const found = reports.find((r) => r.id === e.target.value);
                if (found) onSelectReportVersion(found);
              }}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  Versi {r.reportVersion} · {formatShortDate(r.createdAt)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onOpenMyWorkLifeReport}
            className="min-h-[40px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Lihat My Work Life Report
          </button>
          {!isLegacyReport && (
            <button
              type="button"
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Ubah Jawaban
            </button>
          )}
          <button
            type="button"
            onClick={onDeleteSession}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      </div>

      {isLegacyReport && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Arsip Baca-Saja (Instrumen Draf Lama: career-draft-1.0)</p>
            <p className="mt-1 text-amber-900">
              Laporan historis ini memakai model lama 4 dimensi / 12 item sehingga tidak dihitung
              dalam kelengkapan My Work Life Report arsitektur baru 6 dimensi (C1–C6).
            </p>
          </div>
        </div>
      )}

      {/* Snapshot */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-blue-700">
            Career Check · Laporan v{activeReport.reportVersion} ({scoring.questionnaireVersion})
          </span>
          <span className="font-mono tabular-nums">
            {CAREER_RELIABILITY_LABELS[reliability.status]} · Kelengkapan{" "}
            {scoring.overallCompletenessPct}%
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Gambaran Perkembangan &amp; Ketahanan Karier
        </h1>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {interpretation.snapshot}
        </p>
      </section>

      {/* Dimensions Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {scoring.dimensions.map((dim) => {
          const summary = interpretation.dimensionSummaries.find(
            (s) => s.dimension === dim.dimension
          );
          return (
            <div
              key={dim.dimension}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-slate-500">{dim.dimension}</p>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {dim.indonesianName}
                  </h2>
                  <p className="text-xs text-slate-500">{dim.name}</p>
                </div>
                <div className="text-right shrink-0">
                  {dim.meanScore !== null ? (
                    <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {dim.meanScore.toFixed(2)}
                      <span className="text-xs font-normal text-slate-500"> / 4.00</span>
                    </p>
                  ) : (
                    <p className="font-mono text-xs font-semibold text-amber-700">NOT_SCORABLE</p>
                  )}
                  <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {dim.eligibleNumericCount}/{dim.activeQuestions} item ({dim.status})
                  </p>
                </div>
              </div>

              {dim.meanScore !== null && (
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${(dim.meanScore / 4) * 100}%` }}
                  />
                </div>
              )}

              {summary && (
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {summary.summary}
                </p>
              )}
            </div>
          );
        })}
      </section>

      {/* Future Career Outlook, Resilience & Post-Career Blocks */}
      {futureOutlook && resilience && postCareer && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Prospek Pasar Eksternal
              </h2>
              <span className="font-mono text-[11px] font-semibold text-amber-700">
                {futureOutlook.status}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {futureOutlook.currentMarketConditionSummary}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {futureOutlook.scenarioOutlook.summary}
            </p>
            {futureOutlook.staleDetected && (
              <p className="text-[11px] font-medium text-amber-700">
                Peringatan: sebagian bukti eksternal terdeteksi kedaluwarsa.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">Ketahanan Karier</h2>
              <span className="font-mono text-[11px] font-semibold text-slate-600">
                {resilience.status}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resilience.summary}</p>
            {resilience.assumptionsAvoided.length > 0 && (
              <ul className="text-[11px] text-slate-600 list-disc pl-4 space-y-1">
                {resilience.assumptionsAvoided.slice(0, 2).map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Kesiapan Pascakarier
              </h2>
              <span className="font-mono text-[11px] font-semibold text-slate-600">
                {postCareer.status}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{postCareer.summary}</p>
            <p className="text-[11px] text-slate-500">
              Non-age-based · mencakup opsi non-usaha tanpa jaminan penghasilan.
            </p>
          </div>
        </section>
      )}

      {/* Grounded Low-Cost Actions */}
      {actions && actions.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Rekomendasi Aksi Bertahap
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {actions.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                  <span>{act.targetDimensions.join(", ")}</span>
                  <span>
                    {PHASE_LABELS[act.phase]} · {COST_LABELS[act.costTier]}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{act.title}</p>
                <p className="text-xs text-slate-700 leading-relaxed">{act.description}</p>
                <p className="text-[11px] text-slate-500">{act.groundedReason}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Strengths & Growth Areas */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Modal Kuat Karier</h2>
          {interpretation.strengths.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {interpretation.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Belum tersedia kekuatan terhitung.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Ruang Pengembangan</h2>
          </div>
          {interpretation.growthAreas.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {interpretation.growthAreas.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Belum tersedia ruang pengembangan terhitung.</p>
          )}
        </div>
      </section>

      {/* Limitations */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Batasan &amp; Keandalan Instrumen
        </h2>
        <p className="text-xs text-slate-500">
          Sumber narasi:{" "}
          {interpretation.source === "GEMINI"
            ? "Gemini AI (berdasarkan output deterministik)"
            : `Fallback Deterministik (${interpretation.fallbackReason ?? "AI tidak aktif"})`}
        </p>
        <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-5">
          {interpretation.limitations.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/**
 * Pintu masuk Career Check. Sesi V1.4 memakai alur baru; sesi arsip (draf lama / placeholder v2)
 * memakai tampilan lama yang baca-saja.
 */
export function CareerCheckFlow(props: CareerCheckFlowProps) {
  if (isArchivedCareerVersion(props.session.questionnaireVersion)) {
    return <LegacyCareerCheckFlow {...props} />;
  }
  return <CareerCheckV14Flow {...props} />;
}
