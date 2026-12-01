import React from "react";
import { ArrowRight, BarChart3, Lock, Scale, Sparkles } from "lucide-react";
import { EXPRESSION_CATALOG } from "../../shared/expressionMapping.ts";
import { InterviewerAvatar } from "./interview/InterviewerAvatar.tsx";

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

        <div className="scene-backdrop lg:col-span-5 rounded-[28px] border border-[#e8b84f]/35 p-5 sm:p-7">
          <div className="scene-content grid grid-cols-[128px_1fr] items-center gap-5 sm:grid-cols-[160px_1fr]">
            <InterviewerAvatar
              expression={EXPRESSION_CATALOG["EX-01"]}
              variant="portrait"
              className="w-full"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f3c96b]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Teman refleksi</span>
              </div>
              <h2 className="mt-3 font-display text-xl font-bold leading-tight text-[#fff7ec]">
                Hai, aku Sarah.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#e8ded0]">
                Kita ngobrol pelan-pelan tentang perjalanan kerjamu. Tidak ada jawaban yang dihakimi.
              </p>
            </div>
          </div>
          <div className="scene-content mt-6 border-t border-[#e8b84f]/25 pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f3c96b]">
              D&apos;karyawans · Personal Workplace Intelligence
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#e8ded0]">
              Data tetap terstruktur, penjelasannya terasa manusiawi, dan kamu selalu punya kendali atas draf serta laporanmu.
            </p>
          </div>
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
