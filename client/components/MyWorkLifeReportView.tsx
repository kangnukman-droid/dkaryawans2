import React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { POSITION_LABELS, RELIABILITY_LABELS } from "../../shared/constants.ts";
import { WORKPLACE_RELIABILITY_LABELS } from "../../shared/workplaceConstants.ts";
import { CAREER_RELIABILITY_LABELS } from "../../shared/careerConstants.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../../shared/careerProvisionalConfig.ts";
import type { MyWorkLifeReportResponse } from "../integratedApi.ts";
import { formatIDR, formatShortDate } from "../formatters.ts";

interface MyWorkLifeReportViewProps {
  report: MyWorkLifeReportResponse | null;
  loading: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onStartSalaryCheck: () => void;
  onOpenSalaryReport: () => void;
  onStartWorkplaceCheck: () => void;
  onOpenWorkplaceReport: () => void;
  onStartCareerCheck: () => void;
  onOpenCareerReport: () => void;
}

export function MyWorkLifeReportView({
  report,
  loading,
  onRefresh,
  onBack,
  onStartSalaryCheck,
  onOpenSalaryReport,
  onStartWorkplaceCheck,
  onOpenWorkplaceReport,
  onStartCareerCheck,
  onOpenCareerReport,
}: MyWorkLifeReportViewProps) {
  const completedCount = report?.completedCount ?? 0;
  const isComplete = report?.isComplete ?? false;
  const summaries = report?.moduleSummaries;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Dashboard</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {/* Overview Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-blue-700">Laporan Terpadu · 3 Modul</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              My Work Life Report
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Menggabungkan hasil <strong>Salary Check</strong>, <strong>Workplace Check</strong>,
              dan <strong>Career Check (6 Dimensi)</strong> dalam satu tampilan. Modul yang belum
              selesai atau masih berstatus draf lama tidak pernah ditebak dari modul lain.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 min-w-[240px]">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span>Status Kelengkapan</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {completedCount} / 3 Modul
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${(completedCount / 3) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-medium text-slate-700">
              {isComplete
                ? "Laporan Utuh Lengkap (3/3 Modul Selesai)"
                : "Laporan Belum Utuh — Selesaikan modul aktif yang tersisa"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <span>
            Prinsip Integritas D&apos;karyawans: Setiap modul berdiri di atas data dan mesin
            validasinya sendiri. Laporan gabungan ini hanya menampilkan fakta terhitung tanpa skor
            indeks tunggal buatan, tanpa diagnosis psikologis, dan tanpa dorongan resign otomatis.
          </span>
        </div>
      </section>

      {/* Three Module Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Salary Check */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-slate-500">MODUL 01 · SALARY</span>
              {report?.salary ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selesai
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  Belum Selesai
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Salary Check</h2>
              <p className="text-xs text-slate-500 mt-0.5">&ldquo;Apakah gajiku sudah layak?&rdquo;</p>
            </div>

            {summaries?.salary?.stale && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{summaries.salary.staleReason}</span>
              </div>
            )}

            {report?.salary ? (
              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                  <p className="text-xs text-slate-500">Regular Cash Terstandar</p>
                  <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatIDR(report.salary.report.pipeline.normalization.output.regularCash.amount)}
                  </p>
                  <p className="text-xs text-slate-600">
                    {POSITION_LABELS[report.salary.report.pipeline.calculation.output.primaryPositionLabel]}
                    {" · "}
                    {RELIABILITY_LABELS[report.salary.report.pipeline.reliability.output.level]}
                  </p>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {report.salary.report.pipeline.interpretation.output.compensationSnapshot}
                </p>
                <p className="text-[11px] font-mono text-slate-400">
                  Diperbarui {formatShortDate(report.salary.session.updatedAt)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                Belum ada laporan Salary Check pribadi yang selesai (data demo sintetis tidak
                dihitung). Selesaikan Salary Check untuk memetakan kelayakan kompensasimu.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            {report?.salary ? (
              <button
                type="button"
                onClick={onOpenSalaryReport}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span>Buka Detail Salary Check</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartSalaryCheck}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <span>Mulai Salary Check</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </article>

        {/* 2. Workplace Check */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-slate-500">MODUL 02 · WORKPLACE</span>
              {report?.workplace ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selesai
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  Belum Selesai
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Workplace Check</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                &ldquo;Apakah tempat kerjaku sehat?&rdquo;
              </p>
            </div>

            {summaries?.workplace?.stale && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{summaries.workplace.staleReason}</span>
              </div>
            )}

            {report?.workplace ? (
              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      {
                        WORKPLACE_RELIABILITY_LABELS[
                          report.workplace.report.reliability.result.status
                        ]
                      }
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {report.workplace.report.scoring.result.overallCompletenessPct}% terisi
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                    {report.workplace.report.scoring.result.dimensions.map((d) => (
                      <div key={d.dimension} className="rounded bg-white border border-slate-200 px-2 py-1">
                        <span className="text-slate-500">{d.dimension}: </span>
                        <span className="font-semibold text-slate-900">
                          {d.meanScore !== null ? d.meanScore.toFixed(1) : "N/A"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {report.workplace.report.interpretation.result.snapshot}
                </p>
                <p className="text-[11px] font-mono text-slate-400">
                  Diperbarui {formatShortDate(report.workplace.session.updatedAt)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                Belum ada hasil Workplace Check yang memadai. Kondisi lingkungan kerja tidak pernah
                disimpulkan dari besaran gaji semata.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            {report?.workplace ? (
              <button
                type="button"
                onClick={onOpenWorkplaceReport}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span>Buka Detail Workplace Check</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartWorkplaceCheck}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <span>Mulai Workplace Check</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </article>

        {/* 3. Career Check (6-dimension v2 only; legacy archive shown separately) */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-slate-500">MODUL 03 · CAREER (6D)</span>
              {report?.career ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selesai
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  Belum Selesai
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Career Check</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                &ldquo;Apakah karierku berkembang &amp; tangguh?&rdquo;
              </p>
            </div>

            {summaries?.career?.stale && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{summaries.career.staleReason}</span>
              </div>
            )}

            {report?.career ? (
              <div className="space-y-3 text-sm">
                {report.career.report.v14 ? (
                  // V1.4: tanpa persentase, skor, atau ringkasan lintas dimensi. Hanya teks status tiap dimensi.
                  <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {report.career.report.v14.page.cards.map((c) => (
                      <li key={c.dimension_code}>
                        <span className="font-semibold text-slate-900">{c.indonesian_name}: </span>
                        {c.blocks[0]?.text}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        {CAREER_RELIABILITY_LABELS[report.career.report.reliability.status]}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {report.career.report.scoring.overallCompletenessPct}% terisi
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                      {report.career.report.scoring.dimensions.map((d) => (
                        <div key={d.dimension} className="rounded bg-white border border-slate-200 px-2 py-1">
                          <span className="text-slate-500">{d.dimension}: </span>
                          <span className="font-semibold text-slate-900">
                            {d.meanScore !== null ? d.meanScore.toFixed(1) : "N/A"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {!report.career.report.v14 && (
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {report.career.report.interpretation.snapshot}
                  </p>
                )}
                <p className="text-[11px] font-mono text-slate-400">
                  Diperbarui {formatShortDate(report.career.session.updatedAt)}
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-slate-600 leading-relaxed">
                <p>
                  {CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable
                    ? "Belum ada hasil Career Check v2 (C1–C6) yang selesai."
                    : "Career Check v2 (6 dimensi / 24 slot) sedang menunggu persetujuan bank soal final (OD-CC-01) dan sumber prospek pasar eksternal (OD-CC-02)."}
                </p>
                {report?.legacyCareerArchive && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Ditemukan arsip draf lama (career-draft-1.0, 4 dimensi). Arsip tersebut disimpan
                    baca-saja dan tidak dihitung ke laporan utuh 6 dimensi.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            {report?.career ? (
              <button
                type="button"
                onClick={onOpenCareerReport}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span>Buka Detail Career Check</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartCareerCheck}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <span>
                  {CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable
                    ? "Mulai Career Check"
                    : "Lihat Struktur Career Check"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
