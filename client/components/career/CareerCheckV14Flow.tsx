// Career Check V1.4: populasi -> aktivitas acuan -> 24 pertanyaan -> tinjau -> halaman hasil enam kartu.
// Memakai ulang CareerInterviewExperience (layar pertanyaan, Sarah, simpan otomatis). Tidak ada skor,
// persentase, peringkat, warna status, atau ringkasan lintas dimensi di halaman hasil.
import React, { useMemo, useRef } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Loader2, ShieldAlert } from "lucide-react";
import { CAREER_SPECIAL_STATES, CAREER_V2_QUESTION_SLOTS } from "../../../shared/careerConstants.ts";
import {
  V14_DIMENSIONS,
  V14_ITEM_IDS,
  V14_ITEM_TEXTS,
  V14_OPTION_LABELS,
  V14_OPTION_TO_LEGACY_KEY,
  V14_OPTIONS,
} from "../../../shared/careerV14Instrument.ts";
import {
  V14_INELIGIBLE_MESSAGE,
  V14_REFERENCE_ACTIVITIES,
  V14_REFERENCE_LOCKED_MESSAGE,
  V14_WORK_STATUS_OPTIONS,
} from "../../../shared/careerV14Eligibility.ts";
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
import { CAREER_PROVISIONAL_CONFIG } from "../../../shared/careerProvisionalConfig.ts";
import type { CareerStage } from "./CareerCheckFlow.tsx";

export interface CareerCheckV14FlowProps {
  session: CareerAssessmentSession;
  reports: CareerReport[];
  activeReport: CareerReport | null;
  stage: CareerStage;
  savingState: "IDLE" | "SAVING" | "SAVED" | "ERROR";
  submitting: boolean;
  errorMessage: string | null;
  onStageChange: (stage: CareerStage) => void;
  onUpdateResponses: (responses: CareerResponseItem[], currentQuestionIndex: number) => Promise<void>;
  onUpdateContext: (payload: { workStatusId?: string; referenceActivityId?: string }) => Promise<void>;
  onSubmitAssessment: (idempotencyKey: string) => Promise<void>;
  onSelectReportVersion: (report: CareerReport) => void;
  onDeleteSession: () => Promise<void>;
  onStartNewCareerCheck: () => void;
  onBackToDashboard: () => void;
  onOpenMyWorkLifeReport: () => void;
}

// Status khusus yang sudah ada di UI. "Tidak Relevan" tidak ditawarkan di V1.4: keputusan owner
// melarang opsi N/A. Data lama dengan status itu tetap diterima server sebagai non-substantif.
const V14_SPECIAL_STATES = CAREER_SPECIAL_STATES
  .filter((s) => s.state !== "NOT_RELEVANT")
  .map((s) => ({
    ...s,
    description:
      s.state === "SKIPPED"
        ? "Jawaban ini tidak digunakan dalam gambaran dimensi."
        : s.state === "DONT_KNOW"
          ? "Kamu belum memiliki gambaran untuk pernyataan ini."
          : "Kamu belum memikirkan hal ini; jawaban tidak dianggap sebagai nilai rendah.",
  }));

const CARD_CLASS = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3";

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
    >
      <ArrowLeft className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

export function CareerCheckV14Flow(props: CareerCheckV14FlowProps) {
  const {
    session, reports, activeReport, stage, savingState, submitting, errorMessage,
    onStageChange, onUpdateResponses, onUpdateContext, onSubmitAssessment, onSelectReportVersion,
    onDeleteSession, onStartNewCareerCheck, onBackToDashboard, onOpenMyWorkLifeReport,
  } = props;
  const submitKeyRef = useRef<string | null>(null);

  const bankApproved = CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable;
  const eligible = session.eligibility === "ELIGIBLE";
  const ineligible = session.eligibility === "INELIGIBLE";
  const activity = session.referenceActivity ?? null;
  const hasAnswers = session.responses.length > 0;
  const ready = eligible && Boolean(activity);

  const interviewQuestions: InterviewQuestion[] = useMemo(() => {
    const ctxById = new Map(CAREER_V2_QUESTION_SLOTS.map((s) => [s.id, s.questionContext]));
    const options = V14_OPTIONS.map((o) => ({
      key: V14_OPTION_TO_LEGACY_KEY[o] as string,
      label: V14_OPTION_LABELS[o],
      hint: "",
    }));
    return V14_DIMENSIONS.flatMap((d) =>
      d.itemIds.map((id) => ({
        id,
        groupLabel: "Refleksi karier",
        progressGroupLabel: d.indonesianName,
        prompt: V14_ITEM_TEXTS[id],
        questionContext: ctxById.get(id) ?? "reflective",
        options,
        allowSkip: true,
        specialOptions: V14_SPECIAL_STATES,
      }))
    ) as InterviewQuestion[];
  }, []);

  const answersRecord: Record<string, InterviewAnswer> = useMemo(() => {
    const out: Record<string, InterviewAnswer> = {};
    for (const r of session.responses) {
      out[r.questionId] = { questionId: r.questionId, selectedOption: r.option, specialState: r.specialState };
    }
    return out;
  }, [session.responses]);

  function handleSelectAnswer(questionId: string, selectedOption: string | null, specialState: string | null) {
    const filtered = session.responses.filter((r) => r.questionId !== questionId);
    const item: CareerResponseItem = {
      questionId,
      option: (selectedOption as CareerOptionKey | null) ?? null,
      specialState: (specialState as CareerSpecialState | null) ?? null,
      updatedAt: new Date().toISOString(),
    };
    onUpdateResponses([...filtered, item], session.currentQuestionIndex);
  }

  async function handleSubmit() {
    if (submitting || !ready || !bankApproved) return;
    if (!submitKeyRef.current) submitKeyRef.current = `cc-${session.id}-${Date.now()}`;
    try {
      await onSubmitAssessment(submitKeyRef.current);
    } catch {
      /* galat ditampilkan lewat errorMessage */
    } finally {
      submitKeyRef.current = null;
    }
  }

  const errorBanner = errorMessage ? (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 flex items-start gap-3">
      <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 mt-0.5" />
      <span>{errorMessage}</span>
    </div>
  ) : null;

  // ---------------------------------------------------------------- INTRO
  if (stage === "INTRO") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <BackButton onClick={onBackToDashboard} label="Kembali ke Dashboard" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-2">Career Check · Modul 03</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Apakah Karierku Berkembang &amp; Tangguh?
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Career Check mengajakmu berefleksi tentang enam sisi perjalanan kariermu lewat 24 pernyataan. Tidak
              ada jawaban benar atau salah, dan tidak ada timer. Hasilnya berupa gambaran kecenderungan untuk
              berefleksi, bukan skor atau vonis.
            </p>
          </div>

          {errorBanner}

          {!bankApproved && (
            <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-1">
              <p className="font-semibold">Mode pratinjau — bank soal belum disetujui</p>
              <p className="leading-relaxed">Kamu bisa menelusuri 24 pernyataan V1.4 dan menyimpan jawaban sebagai draf. Hasil akhir belum dapat diterbitkan sampai bank soal disetujui.</p>
            </div>
          )}

          <fieldset className="space-y-3">
            <legend className="font-semibold text-sm text-slate-900">1. Bagaimana kondisi kerjamu saat ini?</legend>
            <p className="text-xs text-slate-600">
              Career Check ini dirancang untuk orang yang sedang aktif bekerja atau menjalankan usaha.
            </p>
            <div className="grid gap-2">
              {V14_WORK_STATUS_OPTIONS.map((o) => (
                <label
                  key={o.id}
                  className="flex min-h-[44px] items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 cursor-pointer has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
                >
                  <input
                    type="radio"
                    name="career-work-status"
                    value={o.id}
                    checked={session.workStatusId === o.id}
                    onChange={() => onUpdateContext({ workStatusId: o.id })}
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {ineligible && (
            <div role="note" className="rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800 flex items-start gap-3">
              <ShieldAlert aria-hidden="true" className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{V14_INELIGIBLE_MESSAGE}</p>
            </div>
          )}

          {eligible && (
            <fieldset className="space-y-3">
              <legend className="font-semibold text-sm text-slate-900">2. Aktivitas mana yang jadi acuan jawabanmu?</legend>
              <p className="text-xs text-slate-600">
                Bila kamu punya lebih dari satu pekerjaan atau usaha, pilih yang paling utama. Semua pertanyaan
                dijawab untuk aktivitas ini.
              </p>
              <div className="grid gap-2">
                {V14_REFERENCE_ACTIVITIES.map((a) => (
                  <label
                    key={a.id}
                    className="flex min-h-[44px] items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 cursor-pointer has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
                  >
                    <input
                      type="radio"
                      name="career-reference-activity"
                      value={a.id}
                      checked={activity?.id === a.id}
                      disabled={hasAnswers && activity !== null && activity.id !== a.id}
                      onChange={() => onUpdateContext({ referenceActivityId: a.id })}
                    />
                    <span>{a.label}</span>
                  </label>
                ))}
              </div>
              {hasAnswers && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <p>{V14_REFERENCE_LOCKED_MESSAGE}</p>
                  <button
                    type="button"
                    onClick={onStartNewCareerCheck}
                    className="min-h-[40px] rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 cursor-pointer"
                  >
                    Mulai asesmen baru
                  </button>
                </div>
              )}
            </fieldset>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">Versi instrumen: {session.questionnaireVersion} (draf, belum divalidasi secara statistik)</p>
            <button
              type="button"
              disabled={!ready}
              onClick={() => onStageChange("QUESTIONS")}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{hasAnswers ? `Lanjutkan (${session.responses.length}/24 terisi)` : "Mulai Career Check"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Tanpa konteks yang sah, layar pertanyaan/tinjau tidak boleh dibuka.
  if ((stage === "QUESTIONS" || stage === "REVIEW") && !ready) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-sm text-slate-600">Konfirmasi kondisi kerja dan aktivitas acuan dulu sebelum menjawab.</p>
        <button type="button" onClick={() => onStageChange("INTRO")} className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer">
          Kembali ke Awal
        </button>
      </div>
    );
  }

  // ------------------------------------------------------------ QUESTIONS
  if (stage === "QUESTIONS") {
    return (
      <div className="space-y-2">
        {errorBanner && <div className="mx-auto max-w-3xl px-4 pt-6">{errorBanner}</div>}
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
          onIndexChange={(i) => onUpdateResponses(session.responses, i)}
          onRetrySave={() => onUpdateResponses(session.responses, session.currentQuestionIndex)}
          onExitToIntro={() => onStageChange("INTRO")}
          onFinishToReview={() => onStageChange("REVIEW")}
        />
      </div>
    );
  }

  // --------------------------------------------------------------- REVIEW
  if (stage === "REVIEW") {
    const byId = new Map(session.responses.map((r) => [r.questionId, r]));
    const unanswered = V14_ITEM_IDS.filter((id) => {
      const r = byId.get(id);
      return !r || (r.option === null);
    });
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <BackButton onClick={() => onStageChange("QUESTIONS")} label="Kembali ke Pertanyaan" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Tinjau Jawabanmu</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Acuan jawabanmu: <strong>{activity?.label}</strong>.{" "}
            {unanswered.length === 0
              ? "Semua pernyataan sudah kamu jawab."
              : `${V14_ITEM_IDS.length - unanswered.length} dari ${V14_ITEM_IDS.length} pernyataan sudah kamu jawab.`}
          </p>
          {unanswered.length > 0 && (
            <div role="note" className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-2">
              <p>
                Jawaban yang belum diisi akan diperlakukan sebagai bukti yang belum tersedia. Jika laporan diterbitkan,
                area terkait akan ditampilkan sebagai belum cukup gambaran, tanpa ditebak.
              </p>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {unanswered.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      className="text-left underline cursor-pointer"
                      onClick={() => {
                        onUpdateResponses(session.responses, V14_ITEM_IDS.indexOf(id));
                        onStageChange("QUESTIONS");
                      }}
                    >
                      Pernyataan {V14_ITEM_IDS.indexOf(id) + 1}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errorBanner}
          {!bankApproved && (
            <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              Jawabanmu tersimpan sebagai draf pratinjau. Pengiriman dan penerbitan laporan akan terbuka setelah bank soal V1.4 disetujui.
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={submitting || !bankApproved}
              onClick={handleSubmit}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              <span>{bankApproved ? "Lihat Hasil Career Check" : "Menunggu Persetujuan Bank Soal"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------- PROCESSING
  if (stage === "PROCESSING") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4" role="status" aria-live="polite">
        <Loader2 aria-hidden="true" className="mx-auto h-8 w-8 animate-spin text-blue-600" />
        <h1 className="font-display text-2xl font-bold text-slate-900">Menyusun gambaranmu</h1>
        <p className="text-sm text-slate-600">Sebentar ya, jawabanmu sedang dibaca.</p>
      </div>
    );
  }

  // --------------------------------------------------------------- RESULT
  const v14 = activeReport?.v14;
  if (!activeReport || !v14) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-sm text-slate-600">Hasil Career Check belum tersedia.</p>
        <button type="button" onClick={() => onStageChange("REVIEW")} className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer">
          Kembali ke Tinjauan
        </button>
      </div>
    );
  }
  const page = v14.page;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <BackButton onClick={onBackToDashboard} label="Kembali ke Dashboard" />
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
                <option key={r.id} value={r.id}>Versi {r.reportVersion} · {formatShortDate(r.createdAt)}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={onOpenMyWorkLifeReport} className="min-h-[40px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer">
            Lihat My Work Life Report
          </button>
          <button type="button" onClick={() => onStageChange("QUESTIONS")} className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
            Ubah Jawaban
          </button>
          <button type="button" onClick={onStartNewCareerCheck} className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
            Mulai Asesmen Baru
          </button>
          <button type="button" onClick={onDeleteSession} className="min-h-[40px] rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 cursor-pointer">
            Hapus
          </button>
        </div>
      </div>

      <section aria-labelledby="career-result-heading" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-3">
        <p className="text-xs font-semibold text-blue-700">
          Career Check · Laporan v{activeReport.reportVersion} ({v14.instrumentVersion})
        </p>
        <h1 id="career-result-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Gambaran Perjalanan Kariermu
        </h1>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{page.summary}</p>
      </section>

      {/* Enam kartu: urutan tetap A–F, gaya identik untuk semua status. Status hanya lewat teks. */}
      <section aria-label="Enam area" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {page.cards.map((card) => (
          <article key={card.dimension_code} className={CARD_CLASS} data-dimension={card.dimension_code}>
            <header>
              <h2 className="font-display text-base font-bold text-slate-900">{card.indonesian_name}</h2>
              <p className="text-xs text-slate-500">{card.dimension_name}</p>
            </header>
            {card.blocks.map((b, i) => (
              <p
                key={`${b.type}-${i}`}
                data-block={b.type}
                className="text-sm leading-relaxed text-slate-800"
              >
                {b.text}
              </p>
            ))}
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <p className="text-sm text-slate-800 leading-relaxed">{page.closing}</p>
        <p className="text-xs text-slate-600 leading-relaxed">{page.boundary}</p>
      </section>
    </div>
  );
}
