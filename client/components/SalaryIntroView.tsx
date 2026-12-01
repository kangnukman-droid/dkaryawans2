import React from "react";
import { ArrowLeft, ArrowRight, EyeOff, Layers, ShieldAlert } from "lucide-react";
import { InterviewerGuideBanner } from "./interview/InterviewerGuideBanner.tsx";

interface SalaryIntroViewProps {
  onContinue: () => void;
  onBack: () => void;
}

export function SalaryIntroView({ onContinue, onBack }: SalaryIntroViewProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Dashboard</span>
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-2">Salary Check · Pengantar</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Let&apos;s Talk About Your Salary.
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Alat ini membantumu membedah kompensasi yang kamu terima saat ini dan membandingkannya
            secara terukur dengan referensi yang kamu miliki sendiri. Kita tidak menjanjikan angka
            &ldquo;gaji pasar mutlak&rdquo;, karena keandalan kesimpulan selalu bergantung pada
            kualitas bukti yang ada.
          </p>
        </div>

        <InterviewerGuideBanner
          questionContext="opening"
          eyebrow="Pendamping Sesi"
          message="Hai! Aku bantu menata struktur gajimu secara jernih—dari gaji tunai rutin, benefit, hingga referensi pembanding kalau ada. Tenang, data perusahaan tidak diminta dan yang belum tahu boleh di-skip."
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-100">
          <div className="space-y-1.5">
            <Layers className="h-5 w-5 text-blue-600" />
            <h2 className="font-semibold text-sm text-slate-900">4 Langkah Ringkas</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Profil pekerjaan, kompensasi saat ini, referensi pembanding (opsional), lalu tinjau
              data.
            </p>
          </div>
          <div className="space-y-1.5">
            <EyeOff className="h-5 w-5 text-blue-600" />
            <h2 className="font-semibold text-sm text-slate-900">Tanpa Nama Perusahaan</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kami tidak meminta nama tempat kerjamu atau unggahan slip gaji. Yang belum tahu bisa
              di-skip.
            </p>
          </div>
          <div className="space-y-1.5">
            <ShieldAlert className="h-5 w-5 text-blue-600" />
            <h2 className="font-semibold text-sm text-slate-900">Referensi Opsional</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Belum punya pembanding? Kamu tetap bisa lanjut untuk melihat Compensation Snapshot
              lengkap.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Drafmu otomatis bisa disimpan dan dilanjutkan kapan saja.
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Mulai Langkah 1: Profil Kerja</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
