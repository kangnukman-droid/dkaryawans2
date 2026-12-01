import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Play,
  XCircle,
} from "lucide-react";
import type {
  AssessmentRecord,
  EngineEnvelope,
  InputEngineOutput,
  InputValidationStatus,
} from "../../shared/types.ts";
import { api } from "../api.ts";
import { formatIDR } from "../formatters.ts";
import type { AppRoute } from "./TopBarAndNav.tsx";
import { InterviewerGuideBanner } from "./interview/InterviewerGuideBanner.tsx";

interface StepDataReviewProps {
  assessment: AssessmentRecord;
  onJumpToStep: (route: AppRoute) => void;
  onAnalyze: () => void;
  analyzing: boolean;
}

const STATUS_DISPLAY: Record<
  InputValidationStatus,
  { label: string; colorClass: string }
> = {
  VALID: { label: "Valid", colorClass: "text-emerald-700" },
  INCOMPLETE: { label: "Belum Lengkap", colorClass: "text-amber-700" },
  UNKNOWN: { label: "Belum Tahu", colorClass: "text-slate-600" },
  NOT_APPLICABLE: { label: "Tidak Berlaku", colorClass: "text-slate-500" },
  NEEDS_REVIEW: { label: "Perlu Ditinjau", colorClass: "text-amber-700" },
  INVALID: { label: "Tidak Valid", colorClass: "text-red-700" },
};

export function StepDataReview({
  assessment,
  onJumpToStep,
  onAnalyze,
  analyzing,
}: StepDataReviewProps) {
  const [review, setReview] = useState<EngineEnvelope<InputEngineOutput> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .reviewAssessment(assessment.id)
      .then((res) => {
        if (active) setReview(res.inputReview);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Gagal memeriksa data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [assessment]);

  const canProceed = review ? review.output.canProceedToSnapshot : false;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-blue-700">Langkah 04 · Tinjau Data</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Cek kelengkapan sebelum dianalisis
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Pastikan informasi utamamu sudah benar. Nilai yang kamu biarkan kosong tetap dicatat
            sebagai Belum Tahu dan tidak pernah diubah menjadi nol.
          </p>
        </div>

        <InterviewerGuideBanner
          questionContext="closing"
          stage="CLOSING"
          eyebrow="Langkah 4 · Siap Dianalisis"
          message="Periksa kembali ringkasan datamu sebelum menjalankan kalkulasi deterministik. Kalau semua angka inti sudah sesuai, kita bisa langsung menyusun laporan."
        />

        {/* Summary Snapshot */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-500">Profil Kerja</span>
              <button
                type="button"
                onClick={() => onJumpToStep("WIZARD_PROFILE")}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate">
              {assessment.profile.jobTitle || "Jabatan belum diisi"}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {assessment.profile.city || "Kota belum diisi"} ·{" "}
              {assessment.profile.employmentStatus || "Status belum diisi"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-500">Kompensasi Utama</span>
              <button
                type="button"
                onClick={() => onJumpToStep("WIZARD_COMPENSATION")}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <p className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
              {assessment.compensation.basicSalary !== null
                ? formatIDR(assessment.compensation.basicSalary)
                : assessment.compensation.freelance?.projectRevenue !== null &&
                    assessment.compensation.freelance?.projectRevenue !== undefined
                  ? formatIDR(assessment.compensation.freelance.projectRevenue)
                  : "Belum diisi"}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Basis: {assessment.compensation.basis} · {assessment.compensation.paymentFrequency}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-500">Referensi Pembanding</span>
              <button
                type="button"
                onClick={() => onJumpToStep("WIZARD_REFERENCES")}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <p className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
              {assessment.comparisonReferences.length} Referensi
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {assessment.comparisonReferences.length === 0
                ? "Mode Compensation Snapshot"
                : "Dikelompokkan per sumber"}
            </p>
          </div>
        </div>

        {/* Deterministic Validation Results */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Status Validasi Input Engine
          </h2>

          {loading && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Memeriksa kelengkapan dan konsistensi data di server...
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {review && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                {review.output.canProceedToSnapshot ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600 shrink-0" />
                )}
                <span className="font-semibold text-slate-900">
                  Status Keseluruhan: {STATUS_DISPLAY[review.output.overallStatus].label}
                </span>
              </div>

              {review.errors.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-1.5">
                  {review.errors.map((errMsg, idx) => (
                    <p key={idx} className="text-sm text-red-800">
                      {errMsg}
                    </p>
                  ))}
                </div>
              )}

              {review.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1.5">
                  {review.warnings.map((w, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {review.output.findings.length > 0 && (
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {review.output.findings.map((f, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        {f.status === "VALID" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        ) : f.status === "INVALID" ? (
                          <XCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                        ) : (
                          <HelpCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        )}
                        <span className="text-slate-700">{f.message}</span>
                      </div>
                      <span
                        className={`font-semibold shrink-0 ${STATUS_DISPLAY[f.status].colorClass}`}
                      >
                        {STATUS_DISPLAY[f.status].label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onJumpToStep("WIZARD_REFERENCES")}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          disabled={!canProceed || analyzing}
          onClick={onAnalyze}
          className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4" />
          <span>{analyzing ? "Sedang Menganalisis..." : "Jalankan Analisis Salary Check"}</span>
        </button>
      </div>
    </div>
  );
}
