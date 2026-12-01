import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Info,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  AssessmentRecord,
  ComparabilityDecision,
  ReliabilityDimensionAssessment,
  SalaryReport,
  SourceGroup,
  SourceGroupCalculation,
} from "../../shared/types.ts";
import {
  BENEFIT_OPTIONS,
  CAREER_LEVEL_LABELS,
  FACILITY_OPTIONS,
  METRIC_LABELS,
  POSITION_LABELS,
  RELIABILITY_LABELS,
  SOURCE_GROUP_LABELS,
  SOURCE_TYPE_LABELS,
} from "../../shared/constants.ts";
import { formatIDR, formatPercentDiff, formatShortDate } from "../formatters.ts";

interface SalaryReportViewProps {
  assessment: AssessmentRecord;
  reports: SalaryReport[];
  activeReport: SalaryReport;
  onSelectReportVersion: (report: SalaryReport) => void;
  onEditAssessment: () => void;
  onEditReferences: () => void;
  onRecalculate: () => void;
  onDeleteAssessment: () => void;
  recalculating: boolean;
}

const COMPARABILITY_LABELS: Record<ComparabilityDecision, string> = {
  DIRECTLY_COMPARABLE: "Sebanding Langsung",
  COMPARABLE_WITH_ADJUSTMENTS: "Sebanding dengan Catatan",
  CONTEXTUAL_REFERENCE: "Referensi Kontekstual",
  NOT_COMPARABLE: "Tidak Sebanding",
  INSUFFICIENT_INFORMATION: "Informasi Belum Cukup",
};

export function SalaryReportView({
  assessment,
  reports,
  activeReport,
  onSelectReportVersion,
  onEditAssessment,
  onEditReferences,
  onRecalculate,
  onDeleteAssessment,
  recalculating,
}: SalaryReportViewProps) {
  const { pipeline } = activeReport;
  const norm = pipeline.normalization.output;
  const job = pipeline.jobClassification.output;
  const calc = pipeline.calculation.output;
  const comp = pipeline.comparability.output;
  const rel = pipeline.reliability.output;
  const interp = pipeline.interpretation.output;

  const [selectedGroup, setSelectedGroup] = useState<SourceGroup | null>(
    calc.primaryGroup ?? calc.groups[0]?.sourceGroup ?? null
  );
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const activeGroupCalc: SourceGroupCalculation | undefined =
    calc.groups.find((g) => g.sourceGroup === selectedGroup) ?? calc.groups[0];

  const benefitMap = new Map(BENEFIT_OPTIONS.map((b) => [b.value, b.label]));
  const facilityMap = new Map(FACILITY_OPTIONS.map((f) => [f.value, f.label]));

  const primaryAmount =
    norm.primaryMetric === "EFFECTIVE_HOURLY_INCOME"
      ? norm.effectiveHourlyIncome?.amount ?? null
      : norm.primaryMetric === "REGULAR_CASH"
        ? norm.regularCash.amount
        : norm.fixedCash.amount;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Synthetic Demo Notice */}
      {activeReport.isSyntheticDemo && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">DATA DEMO SINTETIS — BUKAN BENCHMARK PASAR NYATA</p>
            <p className="text-xs text-amber-900 mt-0.5">
              Angka referensi di laporan ini hanyalah simulasi uji coba sistem untuk memperlihatkan
              cara kerja mesin kalkulasi dan pemisahan kelompok sumber.
            </p>
          </div>
        </div>
      )}

      {/* Report Header & Actions */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
            <span>Salary Check Report</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Versi {activeReport.reportVersion}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(activeReport.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {interp.source === "GEMINI" ? "Penjelasan AI + Mesin Deterministik" : "Ringkasan Deterministik"}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {job.standardizedTitle || assessment.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {CAREER_LEVEL_LABELS[job.careerLevel]} · Jalur{" "}
            {job.careerTrack === "IC"
              ? "Individual Contributor"
              : job.careerTrack === "MANAGEMENT"
                ? "Manajemen"
                : "Belum Terklasifikasi"}
            {job.industry ? ` · ${job.industry}` : ""}
            {assessment.profile.city ? ` · ${assessment.profile.city}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {reports.length > 1 && (
            <select
              aria-label="Pilih versi laporan"
              value={activeReport.id}
              onChange={(e) => {
                const found = reports.find((r) => r.id === e.target.value);
                if (found) onSelectReportVersion(found);
              }}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  Versi {r.reportVersion} ({formatShortDate(r.createdAt)})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onEditAssessment}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Data</span>
          </button>
          <button
            type="button"
            onClick={onRecalculate}
            disabled={recalculating}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? "animate-spin" : ""}`} />
            <span>{recalculating ? "Menghitung..." : "Hitung Ulang"}</span>
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={onDeleteAssessment}
                className="min-h-[40px] rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Konfirmasi Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 1. Compensation Snapshot & 2. Salary Position */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 1: Compensation Snapshot */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-500">01. Compensation Snapshot</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Struktur Kompensasimu
            </h2>
          </div>

          <div className="pb-4 border-b border-slate-100">
            <p className="text-xs text-slate-500">
              {norm.primaryMetric ? METRIC_LABELS[norm.primaryMetric] : "Kompensasi Utama"} ·{" "}
              {norm.basis} · {norm.primaryPeriod}
            </p>
            <p className="mt-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {formatIDR(primaryAmount)}
            </p>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Fixed Cash (Pokok + Tunj. Tetap)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatIDR(norm.fixedCash.amount)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Regular Cash (+ Variabel Rutin)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatIDR(norm.regularCash.amount)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Annual Cash (Aktual 12 Bln)</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {norm.annualCashActual.amount !== null
                  ? formatIDR(norm.annualCashActual.amount)
                  : "Belum ada aktual"}
              </dd>
            </div>
            {norm.annualCashProjectedTotal !== null && (
              <div className="flex items-baseline justify-between gap-4 text-xs">
                <dt className="text-amber-700">Estimasi / Ekspektasi Tahunan (Terpisah)</dt>
                <dd className="font-mono font-medium text-amber-800 tabular-nums">
                  {formatIDR(norm.annualCashProjectedTotal)}
                </dd>
              </div>
            )}
            {norm.freelanceNetWorkIncome !== null && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-600">Net Work Income (Freelance)</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatIDR(norm.freelanceNetWorkIncome)}
                </dd>
              </div>
            )}
            {norm.effectiveHourlyIncome && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-600">Tarif Efektif per Jam</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatIDR(norm.effectiveHourlyIncome.amount)}
                </dd>
              </div>
            )}
          </dl>

          {/* Benefits & Facilities strictly separated */}
          <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
            <div>
              <p className="font-semibold text-slate-800">Benefit Non-Tunai (Terpisah):</p>
              <p className="mt-1 text-slate-600">
                {norm.nonCashBenefits.length > 0
                  ? norm.nonCashBenefits.map((b) => benefitMap.get(b) ?? b).join(" · ")
                  : assessment.profile.benefits.status === "NONE"
                    ? "Tidak ada benefit tambahan"
                    : "Belum diketahui / tidak diisi"}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-800">Fasilitas Kerja (Terpisah):</p>
              <p className="mt-1 text-slate-600">
                {norm.workFacilities.length > 0
                  ? norm.workFacilities.map((f) => facilityMap.get(f) ?? f).join(" · ")
                  : assessment.profile.facilities.status === "NONE"
                    ? "Tidak ada fasilitas kerja"
                    : "Belum diketahui / tidak relevan"}
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Salary Position */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">02. Salary Position</p>
              <span className="text-xs font-medium text-slate-600">
                Bukti: {RELIABILITY_LABELS[rel.level]}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              {POSITION_LABELS[calc.primaryPositionLabel]}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{interp.salaryPosition}</p>
          </div>

          {activeGroupCalc && activeGroupCalc.statistics.n > 0 ? (
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Kelompok Utama:{" "}
                  <strong className="text-slate-900">
                    {SOURCE_GROUP_LABELS[activeGroupCalc.sourceGroup]}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">
                  n = {activeGroupCalc.statistics.n} referensi kompatibel
                </span>
              </div>

              <SalaryRangeBar calc={activeGroupCalc} />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <StatCell label="Minimum" value={formatIDR(activeGroupCalc.statistics.min)} />
                <StatCell
                  label="Median (Acuan)"
                  value={formatIDR(activeGroupCalc.statistics.median)}
                  highlight
                />
                <StatCell label="Rata-rata (Mean)" value={formatIDR(activeGroupCalc.statistics.mean)} />
                <StatCell label="Maksimum" value={formatIDR(activeGroupCalc.statistics.max)} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs">
                <span className="text-slate-600">Selisih terhadap Median Kelompok Ini</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {activeGroupCalc.difference !== null
                    ? `${activeGroupCalc.difference >= 0 ? "+" : ""}${formatIDR(activeGroupCalc.difference)} (${formatPercentDiff(activeGroupCalc.percentageDifference)})`
                    : "Belum dapat dihitung"}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                Belum ada referensi yang sepadan untuk dibandingkan
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Data belum cukup bukan berarti gajimu buruk. Artinya kita belum punya referensi
                dengan basis (Gross/Net), periode, dan metrik yang cocok untuk menyimpulkannya.
              </p>
              <button
                type="button"
                onClick={onEditReferences}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Tambah / Sesuaikan Referensi Pembanding
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. What The Numbers Tell You */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <p className="text-xs font-medium text-slate-500">03. What The Numbers Tell You</p>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Apa Arti Angka-Angka Ini?
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">{interp.compensationSnapshot}</p>
        <ul className="space-y-2.5 pt-2">
          {interp.whatNumbersTellYou.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Market Reference (Strictly Separated by Source Group) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">04. Market Reference</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Referensi Pembanding (Dipisahkan per Sumber)
            </h2>
            <p className="mt-1 text-xs text-slate-600">{calc.crossGroupNotice}</p>
          </div>
          <button
            type="button"
            onClick={onEditReferences}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kelola Referensi ({assessment.comparisonReferences.length})
          </button>
        </div>

        {calc.groups.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
            Belum ada referensi pembanding yang dimasukkan pada asesmen ini.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Group Selector Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
              {calc.groups.map((grp) => {
                const active = activeGroupCalc?.sourceGroup === grp.sourceGroup;
                return (
                  <button
                    key={grp.sourceGroup}
                    type="button"
                    onClick={() => setSelectedGroup(grp.sourceGroup)}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {SOURCE_GROUP_LABELS[grp.sourceGroup]} ({grp.statistics.n})
                  </button>
                );
              })}
            </div>

            {activeGroupCalc && (
              <div className="space-y-4">
                {activeGroupCalc.notes.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-xs text-slate-700">
                    {activeGroupCalc.notes.map((note, idx) => (
                      <p key={idx}>{note}</p>
                    ))}
                  </div>
                )}

                {activeGroupCalc.outliers.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1 text-xs text-amber-900">
                    <p className="font-semibold">Deteksi Potensi Outlier (Tetap Dipertahankan):</p>
                    {activeGroupCalc.outliers.map((o) => (
                      <p key={o.recordId}>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatIDR(o.amount)}
                        </span>{" "}
                        — {o.reason}
                      </p>
                    ))}
                  </div>
                )}

                {/* Records table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Referensi</th>
                        <th className="py-3 px-4 font-semibold">Basis &amp; Periode</th>
                        <th className="py-3 px-4 font-semibold text-right">Nominal</th>
                        <th className="py-3 px-4 font-semibold">Keputusan Komparabilitas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assessment.comparisonReferences
                        .filter((r) => r.sourceGroup === activeGroupCalc.sourceGroup)
                        .map((ref) => {
                          const compDecision = comp.assessments.find(
                            (a) => a.recordId === ref.recordId
                          );
                          const isRange =
                            ref.salaryMin !== null &&
                            ref.salaryMin !== undefined &&
                            ref.salaryMax !== null &&
                            ref.salaryMax !== undefined;
                          const nominalText = isRange
                            ? `${formatIDR(ref.salaryMin)} – ${formatIDR(ref.salaryMax)}`
                            : formatIDR(ref.amount);
                          return (
                            <tr key={ref.recordId} className="hover:bg-slate-50/60">
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-900">
                                  {ref.jobTitle || SOURCE_TYPE_LABELS[ref.sourceType]}
                                </div>
                                <div className="text-slate-500">
                                  {ref.location || "Lokasi tidak diisi"}
                                  {ref.sourceDate ? ` · ${ref.sourceDate}` : " · Tanpa tanggal"}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-slate-700">
                                {ref.basis} · {ref.period}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                {nominalText}
                                {isRange && (
                                  <div className="text-[11px] font-normal text-slate-500">
                                    Midpoint:{" "}
                                    {formatIDR(((ref.salaryMin ?? 0) + (ref.salaryMax ?? 0)) / 2)}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <div
                                  className={`font-semibold ${
                                    compDecision?.compatibleForCalculation
                                      ? "text-emerald-700"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {compDecision
                                    ? COMPARABILITY_LABELS[compDecision.decision]
                                    : "—"}
                                </div>
                                <div className="text-slate-500 mt-0.5 max-w-xs">
                                  {compDecision?.explanation}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. Data Reliability (Five Separate Dimensions) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">05. Data Reliability</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Keandalan Bukti: {RELIABILITY_LABELS[rel.level]}
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            5 dimensi terpisah · Tanpa skor 0–100 sembarang
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <ReliabilityDimCard title="Kualitas Data" dim={rel.dimensions.dataQuality} />
          <ReliabilityDimCard title="Relevansi Pembanding" dim={rel.dimensions.benchmarkRelevance} />
          <ReliabilityDimCard title="Keandalan Statistik" dim={rel.dimensions.statisticalReliability} />
          <ReliabilityDimCard title="Keandalan Sumber" dim={rel.dimensions.sourceReliability} />
          <ReliabilityDimCard title="Stabilitas Hasil" dim={rel.dimensions.resultStability} />
        </div>

        {rel.limitations.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-800">Batasan Bukti Saat Ini:</p>
            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
              {rel.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-slate-500">{rel.calibrationNotice}</p>
      </section>

      {/* 6. Compensation Insights & 7. Your Next Move */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500">06. Compensation Insights</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Poin Penting Paket Kerjamu
            </h2>
          </div>
          <ul className="space-y-3">
            {interp.compensationInsights.map((insight, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500">07. Your Next Move</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Langkah Praktis yang Bisa Diambil
            </h2>
          </div>
          <ul className="space-y-3">
            {interp.nextMoves.map((move, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="font-mono text-xs font-semibold text-blue-700 mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{move}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 8. Methodology & Disclaimer */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 space-y-4">
        <p className="text-xs font-medium text-slate-500">08. Methodology &amp; Disclaimer</p>
        <h2 className="font-display text-lg font-bold text-slate-900">
          Metodologi &amp; Penafian Penting
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">{interp.methodologySummary}</p>
        <p className="text-xs text-slate-600 leading-relaxed">
          Hasil ini merupakan indikasi berbasis input dan referensi yang kamu masukkan sendiri,
          bukan kepastian nilai pasar kerja secara menyeluruh, bukan diagnosis hukum atau HR formal,
          dan bukan jaminan hasil negosiasi gaji. Sampel kecil atau terbatas pada sumber tertentu
          tidak mewakili seluruh pasar kerja Indonesia.
        </p>

        {interp.fallbackReason && (
          <p className="text-xs text-slate-500">
            Catatan interpretasi: {interp.fallbackReason}
          </p>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowAuditTrail(!showAuditTrail)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <span>Jejak Eksekusi 8 Engine Deterministik (Orchestrator v{pipeline.orchestratorVersion})</span>
            {showAuditTrail ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAuditTrail && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Engine</th>
                    <th className="py-2.5 px-3 font-semibold">Versi</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Input Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {[
                    pipeline.input,
                    pipeline.jobClassification,
                    pipeline.normalization,
                    pipeline.sourceClassification,
                    pipeline.comparability,
                    pipeline.calculation,
                    pipeline.reliability,
                    pipeline.interpretation,
                  ].map((env) => (
                    <tr key={env.engine}>
                      <td className="py-2 px-3 font-sans font-medium text-slate-800">{env.engine}</td>
                      <td className="py-2 px-3 text-slate-600">{env.engineVersion}</td>
                      <td className="py-2 px-3 text-slate-700">{env.status}</td>
                      <td className="py-2 px-3 text-slate-500">{env.inputHash}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCell({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        highlight ? "border-blue-200 bg-blue-50/50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums truncate">
        {value}
      </div>
    </div>
  );
}

function ReliabilityDimCard({
  title,
  dim,
}: {
  title: string;
  dim: ReliabilityDimensionAssessment;
}) {
  const tone =
    dim.status === "STRONG"
      ? "text-emerald-700"
      : dim.status === "MODERATE"
        ? "text-blue-700"
        : dim.status === "LIMITED"
          ? "text-amber-700"
          : "text-red-700";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between space-y-2">
      <div>
        <div className="text-xs font-semibold text-slate-900">{title}</div>
        <div className={`mt-1 text-xs font-bold ${tone}`}>{dim.summary}</div>
      </div>
      <ul className="space-y-1 text-[11px] text-slate-600 leading-relaxed">
        {dim.factors.map((f, idx) => (
          <li key={idx}>{f}</li>
        ))}
      </ul>
    </div>
  );
}

function SalaryRangeBar({ calc }: { calc: SourceGroupCalculation }) {
  const { min, max, median } = calc.statistics;
  const user = calc.userValue;
  if (min === null || max === null || median === null || user === null) return null;

  const low = Math.min(min, user);
  const high = Math.max(max, user);
  const span = high - low || 1;
  const pct = (v: number) => Math.max(2, Math.min(98, ((v - low) / span) * 100));

  return (
    <div className="space-y-2 py-2">
      <div className="relative h-8 flex items-center">
        <div className="w-full h-2 rounded-full bg-slate-100 relative">
          {/* Reference min..max bar */}
          <div
            className="absolute top-0 h-2 rounded-full bg-slate-300"
            style={{
              left: `${pct(min)}%`,
              width: `${Math.max(4, pct(max) - pct(min))}%`,
            }}
          />
          {/* Median marker */}
          <div
            title={`Median: ${formatIDR(median)}`}
            className="absolute -top-1.5 h-5 w-0.5 bg-slate-700"
            style={{ left: `${pct(median)}%` }}
          />
          {/* User marker */}
          <div
            title={`Posisimu: ${formatIDR(user)}`}
            className="absolute -top-2 h-6 w-6 -ml-3 rounded-full border-2 border-white bg-blue-600 shadow-sm"
            style={{ left: `${pct(user)}%` }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>Titik biru: Kompensasimu ({formatIDR(user)})</span>
        <span>Garis gelap: Median ({formatIDR(median)})</span>
      </div>
    </div>
  );
}
