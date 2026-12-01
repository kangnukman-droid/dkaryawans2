import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  FileCheck2,
  Loader2,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  WORKPLACE_DIMENSIONS,
  WORKPLACE_OPEN_DECISIONS,
  WORKPLACE_OPTION_LABELS,
  WORKPLACE_QUESTIONS,
  WORKPLACE_RELIABILITY_LABELS,
  WORKPLACE_SPECIAL_STATE_LABELS,
} from "../../../shared/workplaceConstants.ts";
import type {
  WorkplaceAssessmentSession,
  WorkplaceAuditEntry,
  WorkplaceOptionKey,
  WorkplaceReport,
  WorkplaceResponseItem,
  WorkplaceSpecialState,
} from "../../../shared/workplaceTypes.ts";
import type { InterviewAnswer, InterviewQuestion } from "../../../shared/interviewTypes.ts";
import { CareerInterviewExperience } from "../interview/CareerInterviewExperience.tsx";
import { formatShortDate } from "../../formatters.ts";

export type WorkplaceStage = "INTRO" | "QUESTIONS" | "REVIEW" | "PROCESSING" | "RESULT";

interface WorkplaceCheckFlowProps {
  session: WorkplaceAssessmentSession;
  reports: WorkplaceReport[];
  activeReport: WorkplaceReport | null;
  auditLogs: WorkplaceAuditEntry[];
  stage: WorkplaceStage;
  savingState: "IDLE" | "SAVING" | "SAVED" | "ERROR";
  submitting: boolean;
  errorMessage: string | null;
  onStageChange: (stage: WorkplaceStage) => void;
  onUpdateResponses: (
    responses: WorkplaceResponseItem[],
    currentQuestionIndex: number
  ) => Promise<void>;
  onSubmitAssessment: (idempotencyKey: string) => Promise<void>;
  onSelectReportVersion: (report: WorkplaceReport) => void;
  onDeleteSession: () => Promise<void>;
  onBackToDashboard: () => void;
}

const WORKPLACE_SPECIAL_OPTIONS = (
  ["SKIPPED", "NOT_EXPERIENCED", "DONT_KNOW", "NOT_RELEVANT"] as WorkplaceSpecialState[]
).map((state) => ({
  state,
  label: WORKPLACE_SPECIAL_STATE_LABELS[state].label,
  description: WORKPLACE_SPECIAL_STATE_LABELS[state].description,
}));

export function WorkplaceCheckFlow({
  session,
  reports,
  activeReport,
  auditLogs,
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
}: WorkplaceCheckFlowProps) {
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const submitKeyRef = useRef<string | null>(null);

  const interviewQuestions: InterviewQuestion[] = useMemo(
    () =>
      WORKPLACE_QUESTIONS.map((q) => ({
        id: q.id,
        groupLabel: `${WORKPLACE_DIMENSIONS[q.dimension].indonesianName}`,
        prompt: q.draftPromptId,
        helperNote: "Refleksikan pengalaman kerjamu dalam 3 bulan terakhir.",
        questionContext: q.questionContext,
        transitionLine: q.transitionLine,
        options: WORKPLACE_OPTION_LABELS,
        allowSkip: true,
        specialOptions: WORKPLACE_SPECIAL_OPTIONS,
      })),
    []
  );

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
    const now = new Date().toISOString();
    const filtered = session.responses.filter((r) => r.questionId !== questionId);
    const nextItem: WorkplaceResponseItem = {
      questionId,
      option: (selectedOption as WorkplaceOptionKey | null) ?? null,
      specialState: (specialState as WorkplaceSpecialState | null) ?? null,
      updatedAt: now,
    };
    onUpdateResponses([...filtered, nextItem], session.currentQuestionIndex);
  }

  function handleIndexChange(nextIndex: number) {
    onUpdateResponses(session.responses, nextIndex);
  }

  async function handleFinalSubmit() {
    if (submitting) return;
    if (!submitKeyRef.current) {
      submitKeyRef.current = `wc-${session.id}-${Date.now()}`;
    }
    try {
      await onSubmitAssessment(submitKeyRef.current);
      submitKeyRef.current = null;
    } catch {
      // Keep error surfaced; allow retry with fresh key if payload changes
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
            <p className="text-xs font-medium text-blue-700 mb-2">
              Workplace Check · Modul 02 ({session.questionnaireVersion})
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Apakah Tempat Kerjaku Sehat?
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Kita akan refleksikan pengalaman kerjamu selama <strong>3 bulan terakhir</strong>{" "}
              lewat 24 pertanyaan singkat di 6 dimensi: beban kerja, kepemimpinan, keadilan,
              penghargaan, keseimbangan hidup, dan rasa aman psikologis.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-100">
            <div className="space-y-1.5">
              <EyeOff className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Tanpa Nama Perusahaan</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Fokus pada pengalaman kerjamu. Tidak ada kewajiban menyebut nama kantor.
              </p>
            </div>
            <div className="space-y-1.5">
              <FileCheck2 className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Boleh Skip &amp; Non-Numerik</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Opsi Lewati, Belum Mengalami, atau Tidak Relevan tidak pernah dihitung sebagai skor
                nol.
              </p>
            </div>
            <div className="space-y-1.5">
              <ShieldAlert className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">Deskriptif, Bukan Diagnosis</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hasil bukan diagnosis medis/psikologis, bukan vonis hukum, dan bukan saran resign
                otomatis.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 leading-relaxed">
            <strong>Transparansi Versi Draft:</strong> Instrumen {session.questionnaireVersion}{" "}
            masih memakai konstruk draft dan konfigurasi ambang sementara (belum divalidasi secara
            psikometrik empiris). Candidate patterns (P01–P10) tetap dinonaktifkan.
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Tidak ada batas waktu. Progresmu tersimpan otomatis di setiap jawaban.
            </p>
            <button
              type="button"
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>
                {session.responses.length > 0
                  ? `Lanjutkan (${session.responses.length}/24 Terisi)`
                  : "Mulai Wawancara Refleksi"}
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
      <CareerInterviewExperience
        moduleTitle="Workplace Check · Pengantar"
        module="workplace"
        questions={interviewQuestions}
        answers={answersRecord}
        currentIndex={session.currentQuestionIndex}
        savingState={savingState}
        submitLabel="Tinjau & Kirim"
        onSelectAnswer={handleSelectAnswer}
        onIndexChange={handleIndexChange}
        onRetrySave={() => onUpdateResponses(session.responses, session.currentQuestionIndex)}
        onExitToIntro={() => onStageChange("INTRO")}
        onFinishToReview={() => onStageChange("REVIEW")}
      />
    );
  }

  if (stage === "REVIEW") {
    const responseMap = new Map(session.responses.map((r) => [r.questionId, r]));
    const numericCount = session.responses.filter((r) => r.option !== null).length;
    const specialCount = session.responses.filter(
      (r) => r.option === null && r.specialState !== null
    ).length;
    const unansweredCount = WORKPLACE_QUESTIONS.length - (numericCount + specialCount);

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <button
          type="button"
          onClick={() => onStageChange("QUESTIONS")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Pertanyaan</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-blue-700">Tinjau Sebelum Diproses</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Ringkasan Respons Workplace Check
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Periksa kelengkapan per dimensi sebelum mengirim ke mesin scoring &amp; reliability
              gate.
            </p>
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Skor Numerik</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {numericCount}/24
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Skip / Khusus</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {specialCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Belum Diisi</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-700 tabular-nums">
                {unansweredCount}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {(["W1", "W2", "W3", "W4", "W5", "W6"] as const).map((dimId) => {
              const dimQs = WORKPLACE_QUESTIONS.filter((q) => q.dimension === dimId);
              const dimNumeric = dimQs.filter((q) => responseMap.get(q.id)?.option).length;
              return (
                <div
                  key={dimId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {dimId} · {WORKPLACE_DIMENSIONS[dimId].indonesianName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {WORKPLACE_DIMENSIONS[dimId].description}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {dimNumeric}/4 numerik
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const firstIdx = WORKPLACE_QUESTIONS.findIndex(
                          (q) => q.dimension === dimId
                        );
                        onUpdateResponses(session.responses, Math.max(0, firstIdx));
                        onStageChange("QUESTIONS");
                      }}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      Ubah
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {numericCount < 2 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                Saat ini kurang dari 2 pertanyaan yang memiliki jawaban numerik. Kamu tetap bisa
                mengirim, namun Reliability Gate akan menandai hasil sebagai{" "}
                <strong>Bukti Belum Memadai (INSUFFICIENT_EVIDENCE)</strong> dan membatasi
                interpretasi.
              </span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Lengkapi Jawaban Lagi
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? "Memproses..." : "Kirim & Hitung Hasil"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "PROCESSING") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Menjalankan Workplace Orchestrator...
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Memvalidasi 24 item, menghitung skor deskriptif per dimensi tanpa mengimputasi item yang
          dilewati, memeriksa Reliability Gate R1–R6, serta menyiapkan penjelasan terstruktur.
        </p>
      </div>
    );
  }

  // Stage: RESULT
  if (!activeReport) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-sm text-slate-600">Laporan Workplace Check belum tersedia.</p>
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

  const scoring = activeReport.scoring.result;
  const reliability = activeReport.reliability.result;
  const patterns = activeReport.patterns.result;
  const interp = activeReport.interpretation.result;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Top Action Bar */}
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
              aria-label="Pilih versi laporan Workplace Check"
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
            onClick={() => onStageChange("QUESTIONS")}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Ubah Jawaban
          </button>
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

      {/* Section 1: Snapshot & Reliability Gate Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span className="font-semibold text-blue-700">
            Workplace Check · Laporan v{activeReport.reportVersion}
          </span>
          <span className="font-mono tabular-nums">
            {WORKPLACE_RELIABILITY_LABELS[reliability.status]} · Kelengkapan Numerik{" "}
            {scoring.overallCompletenessPct}%
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Gambaran Kesehatan Lingkungan Kerja
        </h1>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{interp.snapshot}</p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <strong>Gate Keputusan:</strong> {reliability.gateDecision.reason}
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            Tanpa skor gabungan tunggal (OD-WC-06)
          </span>
        </div>
      </section>

      {/* Section 2: 6-Dimension Overview */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Ringkasan 6 Dimensi Tempat Kerja
          </h2>
          <p className="text-sm text-slate-600">
            Skor dihitung terpisah per dimensi pada skala deskriptif 1.00–4.00. Dimensi tanpa
            jawaban numerik tampil sebagai NOT_SCORABLE.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scoring.dimensions.map((dim) => {
            const dimInterp = interp.dimensionInterpretations.find(
              (d) => d.dimension === dim.dimension
            );
            return (
              <div
                key={dim.dimension}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-slate-500">{dim.dimension}</p>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {dim.indonesianName}
                    </h3>
                    <p className="text-xs text-slate-500">{dim.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {dim.meanScore !== null ? (
                      <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {dim.meanScore.toFixed(2)}
                        <span className="text-xs font-normal text-slate-500"> / 4.00</span>
                      </p>
                    ) : (
                      <p className="font-mono text-xs font-semibold text-amber-700">
                        NOT_SCORABLE
                      </p>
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

                {dimInterp && (
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {dimInterp.summary}
                  </p>
                )}

                {dim.notes.length > 0 && (
                  <p className="text-[11px] text-slate-500 leading-snug">{dim.notes[0]}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Sections 3 & 4: Strengths & Attention Areas */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Sisi yang Terasa Mendukung (Strengths)</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            {interp.strengths.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Area yang Perlu Dicermati</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            {interp.attentionAreas.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section 5: Workplace Patterns (Transparently Gated per OD-WC-07/08) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Pola Lingkungan Kerja (Workplace Patterns)
          </h2>
          <span className="font-mono text-xs text-amber-700 font-semibold">
            Dinonaktifkan (OD-WC-07 / OD-WC-08)
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">{patterns.suppressedReason}</p>
        <p className="text-xs text-slate-500">
          {patterns.registeredCandidateCount} kandidat pola terdaftar di spesifikasi, namun sengaja
          tidak diaktifkan hingga ambang batas dan aturan tumpang tindih disetujui.
        </p>
      </section>

      {/* Sections 6 & 7: Reflection & Next Moves */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Refleksi</h2>
          <p className="text-sm text-slate-700 leading-relaxed">{interp.reflection}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Langkah Berikutnya</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            {interp.nextMoves.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section 8: Limitations, Reliability R1-R6, Open Decisions & Audit Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Batasan, Reliability R1–R6 &amp; Open Decisions
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Sumber interpretasi:{" "}
            {interp.source === "GEMINI"
              ? "Gemini AI (berdasarkan output deterministik)"
              : `Fallback Deterministik (${interp.fallbackReason ?? "AI tidak aktif"})`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {Object.entries(reliability.components).map(([key, comp]) => (
            <div key={key} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="font-mono font-semibold text-slate-900">{comp.status}</p>
              <p className="mt-1 text-slate-600 leading-relaxed">{comp.detail}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Batasan Penting
          </h3>
          <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-5">
            {interp.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Catatan Open Decisions Aktif
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {WORKPLACE_OPEN_DECISIONS.map((od) => (
              <div
                key={od.id}
                className="rounded-lg border border-slate-200 px-3 py-2 flex justify-between gap-3"
              >
                <span className="font-mono font-semibold text-slate-800">{od.id}</span>
                <span className="text-slate-600 text-right">{od.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowAuditTrail((v) => !v)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            {showAuditTrail
              ? "Sembunyikan Jejak Audit Sesi"
              : `Lihat Jejak Audit & Versi Engine (${auditLogs.length} catatan)`}
          </button>

          {showAuditTrail && (
            <div className="mt-3 space-y-2 text-xs text-slate-600">
              <p className="font-mono text-[11px] text-slate-500">
                Versions: Q={activeReport.versions.questionnaireVersion} · Scoring=
                {activeReport.versions.scoringEngineVersion} · Reliability=
                {activeReport.versions.reliabilityEngineVersion} · Pattern=
                {activeReport.versions.patternEngineVersion} · Orchestrator=
                {activeReport.versions.orchestratorVersion}
              </p>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {auditLogs.map((log) => (
                  <div key={log.id} className="px-3 py-2 flex justify-between gap-4">
                    <span>
                      <strong className="font-mono">{log.action}</strong> — {log.detail}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {formatShortDate(log.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
