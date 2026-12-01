import React from "react";
import { ArrowRight, BarChart3, Lock, Scale } from "lucide-react";

interface WelcomeViewProps {
  onStartSalaryCheck: () => void;
  onStartSyntheticDemo: () => void;
  onGoDashboard: () => void;
  busyDemo?: boolean;
}

export function WelcomeView({
  onStartSalaryCheck,
  onStartSyntheticDemo,
  onGoDashboard,
  busyDemo,
}: WelcomeViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Personal Workplace Intelligence · Karyawan Indonesia
          </p>
          <h1
            className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
            style={{ textWrap: "balance" }}
          >
            Let&apos;s talk about your salary.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            D&apos;karyawans membantumu membedah struktur kompensasi secara jernih—mulai dari gaji
            pokok, tunjangan tetap, variabel, hingga referensi pembanding—tanpa menebak-nebak
            angka dan tanpa jargon HR yang kaku.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartSalaryCheck}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer"
            >
              <span>Mulai Cek Gaji</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onStartSyntheticDemo}
              disabled={busyDemo}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              <span>{busyDemo ? "Menyiapkan Demo..." : "Coba Data Demo Sintetis"}</span>
            </button>
            <button
              type="button"
              onClick={onGoDashboard}
              className="min-h-[48px] px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              Buka My Work Life Dashboard
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Isi yang kamu tahu. Yang belum tahu, skip dulu aja. Nama perusahaan dan slip gaji tidak
            perlu diunggah.
          </p>
        </div>

        {/* Right Preview Card: Clean single-elevation architectural panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 pb-4 border-b border-slate-100">
              <span>Arsitektur Laporan</span>
              <span className="font-mono tabular-nums">Salary Check · v1.0</span>
            </div>
            <h2 className="mt-5 font-display text-xl font-bold text-slate-900">
              Bukan situs pencari gaji, bukan kalkulator tebak-tebakan
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Setiap angka dihitung oleh mesin deterministik di server. Gemini hanya membantu
              menjelaskan temuan dalam bahasa yang ramah—tanpa mengubah satu pun angka hasilmu.
            </p>
          </div>

          <dl className="mt-6 space-y-4 pt-5 border-t border-slate-100">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-sm font-medium text-slate-700">Gaji Pokok &amp; Tetap</dt>
              <dd className="text-xs font-mono text-slate-500 tabular-nums">FIXED_CASH</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-sm font-medium text-slate-700">Pemisahan Sumber Referensi</dt>
              <dd className="text-xs font-mono text-slate-500 tabular-nums">6 Kelompok Terpisah</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-sm font-medium text-slate-700">Evaluasi Keandalan</dt>
              <dd className="text-xs font-mono text-slate-500 tabular-nums">5 Dimensi Independen</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Three Core Principles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Scale className="h-5 w-5 text-blue-600 mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Jujur pada Batas Data
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Gross dan Net tidak pernah dicampur. Iklan lowongan tidak disamakan dengan gaji aktual.
            Nilai kosong tetap dicatat kosong, bukan nol.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <BarChart3 className="h-5 w-5 text-blue-600 mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Tetap Jalan Tanpa Pembanding
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Belum punya data pembanding? Kamu tetap bisa mendapat Compensation Snapshot yang rapi
            untuk memetakan struktur gaji tunai dan benefitmu.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Lock className="h-5 w-5 text-blue-600 mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Privat &amp; Bisa Dihapus Kapan Saja
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Tidak ada kontribusi otomatis ke database publik. Kamu memegang kendali penuh atas
            draf, versi laporan, persetujuan, dan penghapusan data.
          </p>
        </div>
      </section>
    </div>
  );
}
