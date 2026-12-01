import React from "react";
import { ArrowRight, CheckCircle2, Clock, FileText, Lock, Trash2 } from "lucide-react";
import type { AssessmentRecord } from "../../shared/types.ts";
import type { WorkplaceAssessmentSession } from "../../shared/workplaceTypes.ts";
import type { CareerAssessmentSession } from "../../shared/careerTypes.ts";
import { POSITION_LABELS, RELIABILITY_LABELS } from "../../shared/constants.ts";
import { WORKPLACE_RELIABILITY_LABELS } from "../../shared/workplaceConstants.ts";
import {
  CAREER_RELIABILITY_LABELS,
  LEGACY_CAREER_V1_VERSION,
  isArchivedCareerVersion,
} from "../../shared/careerConstants.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../../shared/careerProvisionalConfig.ts";
import { evaluateMyWorkLifeCompletion } from "../../shared/myWorkLifeEvaluator.ts";
import { formatShortDate } from "../formatters.ts";

interface DashboardViewProps {
  assessments: AssessmentRecord[];
  workplaceSessions: WorkplaceAssessmentSession[];
  careerSessions: CareerAssessmentSession[];
  onStartSalaryCheck: () => void;
  onStartWorkplaceCheck: () => void;
  onStartCareerCheck: () => void;
  onOpenMyWorkLifeReport: () => void;
  onOpenAssessment: (assessment: AssessmentRecord) => void;
  onDeleteAssessment: (id: string) => void;
  onOpenWorkplaceSession: (session: WorkplaceAssessmentSession) => void;
  onDeleteWorkplaceSession: (id: string) => void;
  onOpenCareerSession: (session: CareerAssessmentSession) => void;
  onDeleteCareerSession: (id: string) => void;
  onOpenHistory: () => void;
}

export function DashboardView({
  assessments,
  workplaceSessions,
  careerSessions,
  onStartSalaryCheck,
  onStartWorkplaceCheck,
  onStartCareerCheck,
  onOpenMyWorkLifeReport,
  onOpenAssessment,
  onDeleteAssessment,
  onOpenWorkplaceSession,
  onDeleteWorkplaceSession,
  onOpenCareerSession,
  onDeleteCareerSession,
  onOpenHistory,
}: DashboardViewProps) {
  const completion = evaluateMyWorkLifeCompletion({
    assessments,
    workplaceSessions,
    careerSessions,
  });

  const {
    completedCount: completedModules,
    completedModules: { salary: hasRealSalary, workplace: hasValidWorkplace, career: hasValidCareer },
    moduleSummaries,
  } = completion;

  const combinedFeed = [
    ...assessments.map((a) => ({
      kind: "SALARY" as const,
      id: a.id,
      title: a.title,
      updatedAt: a.updatedAt,
      isCompleted: a.status === "COMPLETED",
      statusText: a.status === "COMPLETED" ? "Selesai" : "Draf",
      subtitle: a.latestPositionLabel
        ? `${POSITION_LABELS[a.latestPositionLabel]}${
            a.latestReliabilityLevel ? ` · ${RELIABILITY_LABELS[a.latestReliabilityLevel]}` : ""
          }`
        : null,
      isSyntheticDemo: Boolean(a.isSyntheticDemo),
      isLegacyArchive: false,
      raw: a,
    })),
    ...workplaceSessions.map((w) => ({
      kind: "WORKPLACE" as const,
      id: w.id,
      title: w.title,
      updatedAt: w.updatedAt,
      isCompleted: w.status === "COMPLETED" || w.status === "PARTIALLY_COMPLETED",
      statusText:
        w.status === "COMPLETED"
          ? "Selesai"
          : w.status === "PARTIALLY_COMPLETED"
            ? "Selesai Parsial"
            : w.status === "NEEDS_REVIEW"
              ? "Perlu Tinjauan"
              : "Draf",
      subtitle: w.latestReliabilityStatus
        ? WORKPLACE_RELIABILITY_LABELS[w.latestReliabilityStatus]
        : `${w.responses.length}/24 pertanyaan terisi`,
      isSyntheticDemo: false,
      isLegacyArchive: false,
      raw: w,
    })),
    ...careerSessions.map((c) => {
      const isLegacy = isArchivedCareerVersion(c.questionnaireVersion);
      const totalQ = c.questionnaireVersion === LEGACY_CAREER_V1_VERSION ? 12 : 24;
      return {
        kind: "CAREER" as const,
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
        isCompleted: c.status === "COMPLETED" || c.status === "PARTIALLY_COMPLETED",
        statusText: isLegacy
          ? "Arsip v1"
          : c.status === "BLOCKED_PENDING_APPROVAL"
            ? "Menunggu Bank Soal"
            : c.status === "COMPLETED"
              ? "Selesai"
              : c.status === "PARTIALLY_COMPLETED"
                ? "Selesai Parsial"
                : "Draf",
        subtitle: c.latestReliabilityStatus
          ? CAREER_RELIABILITY_LABELS[c.latestReliabilityStatus]
          : `${c.responses.length}/${totalQ} slot terisi`,
        isSyntheticDemo: false,
        isLegacyArchive: isLegacy,
        raw: c,
      };
    }),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Header & My Work Life Report Progress */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">My Work Life Report</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Peta Kehidupan Kerjamu
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            Tiga asesmen saling melengkapi untuk melihat kesehatan kompensasi, lingkungan kerja,
            dan perkembangan kariermu secara mandiri tanpa saling menebak.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 min-w-[280px] space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Progres Laporan Utuh</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {completedModules} / 3 Modul
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${(completedModules / 3) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {completedModules === 3
                ? "Semua modul selesai. Laporan utuh siap ditinjau."
                : "Laporan gabungan hanya lengkap jika ketiga modul aktif selesai."}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMyWorkLifeReport}
            className="w-full min-h-[38px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Buka My Work Life Report
          </button>
        </div>
      </section>

      {/* Three Assessment Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. Salary Check */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="font-medium text-blue-700">
                {hasRealSalary ? "Sudah Ada Laporan" : "Tersedia Sekarang"}
              </span>
              <span className="font-mono tabular-nums">Modul 01</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">Salary Check</h2>
            <p className="mt-1 text-sm font-medium text-slate-700">
              &ldquo;Apakah gajiku sudah layak?&rdquo;
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Pahami struktur gaji tunai dan non-tunai, bandingkan dengan referensi yang terpisah
              per jenis sumber, dan lihat tingkat keandalan datanya.
            </p>
            {moduleSummaries.salary.stale && (
              <p className="mt-2 text-xs text-amber-700">{moduleSummaries.salary.staleReason}</p>
            )}
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onStartSalaryCheck}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>{hasRealSalary ? "Mulai Salary Check Baru" : "Mulai Salary Check"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 2. Workplace Check */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="font-medium text-blue-700">
                {hasValidWorkplace ? "Sudah Ada Laporan" : "Tersedia Sekarang"}
              </span>
              <span className="font-mono tabular-nums">Modul 02</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">Workplace Check</h2>
            <p className="mt-1 text-sm font-medium text-slate-700">
              &ldquo;Apakah tempat kerjaku sehat?&rdquo;
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Refleksi 3 bulan terakhir di 6 dimensi: beban kerja, kepemimpinan, keadilan,
              penghargaan, work-life balance, dan keamanan psikologis.
            </p>
            {moduleSummaries.workplace.stale && (
              <p className="mt-2 text-xs text-amber-700">{moduleSummaries.workplace.staleReason}</p>
            )}
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onStartWorkplaceCheck}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>
                {hasValidWorkplace ? "Mulai Workplace Check Baru" : "Mulai Workplace Check"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3. Career Check */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                {!CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable && (
                  <Lock className="h-3 w-3" />
                )}
                {hasValidCareer
                  ? "Sudah Ada Laporan"
                  : CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable
                    ? "Tersedia Sekarang"
                    : "Menunggu Bank 24 Soal"}
              </span>
              <span className="font-mono tabular-nums">Modul 03</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">Career Check</h2>
            <p className="mt-1 text-sm font-medium text-slate-700">
              &ldquo;Apakah karierku berkembang &amp; tangguh?&rdquo;
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Model 6 dimensi (C1–C6): Pertumbuhan, Relevansi Skill, Mobilitas, Ketahanan, Kesiapan
              Transisi, dan Pascakarier—terpisah dari gaji.
            </p>
            {moduleSummaries.career.state === "LEGACY_ARCHIVE_ONLY" && (
              <p className="mt-2 text-xs text-amber-700">
                Arsip v1 tersimpan sebagai baca-saja; tidak dihitung sebagai kelengkapan v2.
              </p>
            )}
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onStartCareerCheck}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>
                {hasValidCareer
                  ? "Mulai Career Check Baru"
                  : CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable
                    ? "Mulai Career Check"
                    : "Pratinjau Struktur Career Check"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Recent Assessments across all 3 modules */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Aktivitas Terbaru</h2>
            <p className="text-sm text-slate-600">
              Lanjutkan draf tersimpan atau tinjau ulang laporan Salary, Workplace, dan Career
              Check.
            </p>
          </div>
          {combinedFeed.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
            >
              Lihat Semua ({combinedFeed.length})
            </button>
          )}
        </div>

        {combinedFeed.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <FileText className="h-8 w-8 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Belum ada asesmen tersimpan
            </h3>
            <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
              Mulai dari modul mana saja—Salary Check, Workplace Check, atau Career Check—untuk
              membangun My Work Life Report milikmu.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onStartSalaryCheck}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Mulai Salary Check
              </button>
              <button
                type="button"
                onClick={onStartWorkplaceCheck}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Mulai Workplace Check
              </button>
              <button
                type="button"
                onClick={onStartCareerCheck}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Struktur Career Check
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {combinedFeed.slice(0, 8).map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-blue-700">
                      {item.kind === "SALARY"
                        ? "Salary"
                        : item.kind === "WORKPLACE"
                          ? "Workplace"
                          : "Career"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      {item.isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      {item.statusText}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Diperbarui {formatShortDate(item.updatedAt)}</span>
                    {item.isSyntheticDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-amber-700">Data Demo Sintetis</span>
                      </>
                    )}
                    {item.isLegacyArchive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-amber-700">Arsip Lama</span>
                      </>
                    )}
                  </div>
                  <p className="font-semibold text-slate-900 truncate">{item.title}</p>
                  {item.subtitle && (
                    <p className="mt-0.5 text-xs text-slate-600">{item.subtitle}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === "SALARY") onOpenAssessment(item.raw);
                      else if (item.kind === "WORKPLACE") onOpenWorkplaceSession(item.raw);
                      else onOpenCareerSession(item.raw);
                    }}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {item.isCompleted ? "Buka Laporan" : "Lanjutkan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === "SALARY") onDeleteAssessment(item.id);
                      else if (item.kind === "WORKPLACE") onDeleteWorkplaceSession(item.id);
                      else onDeleteCareerSession(item.id);
                    }}
                    aria-label={`Hapus ${item.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
