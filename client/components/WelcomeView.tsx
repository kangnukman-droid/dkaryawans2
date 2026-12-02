import React from "react";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Coins,
  Lock,
  Scale,
  Sparkles,
  Users,
} from "lucide-react";
import { EXPRESSION_CATALOG, resolveExpressionAsset } from "../../shared/expressionMapping.ts";

interface WelcomeViewProps {
  onStartSalaryCheck: () => void;
  onStartSyntheticDemo: () => void;
  onStartWorkplaceCheck: () => void;
  onStartCareerCheck: () => void;
  onGoDashboard: () => void;
  onOpenMyWorkLifeReport: () => void;
  busyDemo?: boolean;
}

export function WelcomeView({
  onStartSalaryCheck,
  onStartSyntheticDemo,
  onStartWorkplaceCheck,
  onStartCareerCheck,
  onGoDashboard,
  onOpenMyWorkLifeReport,
  busyDemo,
}: WelcomeViewProps) {
  const sarahAsset = resolveExpressionAsset(EXPRESSION_CATALOG["EX-01"]);

  const modules = [
    {
      title: "Salary Check",
      description: "Apakah kompensasiku sudah layak?",
      icon: Coins,
      onClick: onStartSalaryCheck,
      className: "border-[#e8b84f]/45 bg-[#fff8eb]",
      iconClassName: "bg-[#f7d98c]/50 text-[#9a6b0a]",
    },
    {
      title: "Workplace Check",
      description: "Apakah tempat kerjaku sehat?",
      icon: Users,
      onClick: onStartWorkplaceCheck,
      className: "border-[#8eb9d9]/55 bg-[#f2f8fc]",
      iconClassName: "bg-[#cfe5f3] text-[#173b67]",
    },
    {
      title: "Career Check",
      description: "Apakah karierku berkembang dan tangguh?",
      icon: Briefcase,
      onClick: onStartCareerCheck,
      className: "border-[#b9a5df]/55 bg-[#faf7ff]",
      iconClassName: "bg-[#e7ddfa] text-[#503c82]",
    },
  ];

  return (
    <div className="home-page mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-10 xl:px-8">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)] lg:items-center lg:gap-12">
        <div className="home-hero-copy min-w-0 py-4 lg:py-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a06c0a] sm:text-xs">
            Personal Workplace Intelligence · Karyawan Indonesia
          </p>
          <h1
            className="mt-5 max-w-[650px] font-display text-[2.8rem] font-extrabold leading-[1.04] tracking-[-0.045em] text-[#07152f] sm:text-6xl xl:text-[4.35rem]"
            style={{ textWrap: "balance" }}
          >
            Let&apos;s talk about
            <br />
            your salary.
          </h1>
          <p className="mt-6 max-w-[620px] text-base leading-[1.7] text-[#3f4b61] sm:text-lg">
            D&apos;karyawans membantumu membedah struktur kompensasi secara jernih—mulai dari gaji pokok,
            tunjangan tetap, variabel, hingga referensi pembanding—tanpa menebak-nebak angka dan tanpa
            jargon HR yang kaku.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartSalaryCheck}
              className="home-primary-cta inline-flex min-h-[52px] items-center gap-3 rounded-2xl bg-[#07152f] px-6 py-3.5 text-sm font-bold text-[#fff7ec] shadow-[0_16px_28px_-18px_rgba(7,21,47,0.9)] transition-all hover:-translate-y-0.5 hover:bg-[#10264b] active:translate-y-0 cursor-pointer"
            >
              Mulai Cek Gaji
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onStartSyntheticDemo}
              disabled={busyDemo}
              className="inline-flex min-h-[52px] items-center gap-3 rounded-2xl border border-[#aeb5bd] bg-white/65 px-6 py-3.5 text-sm font-bold text-[#07152f] transition-all hover:-translate-y-0.5 hover:border-[#07152f] hover:bg-white active:translate-y-0 disabled:opacity-60 cursor-pointer"
            >
              {busyDemo ? "Menyiapkan Demo..." : "Coba Data Demo Sintetis"}
            </button>
          </div>

          <button
            type="button"
            onClick={onGoDashboard}
            className="mt-5 inline-flex min-h-[32px] items-center gap-2 text-sm font-bold text-[#173b67] underline decoration-[#e8b84f] decoration-2 underline-offset-4 transition-colors hover:text-[#9a6b0a] cursor-pointer"
          >
            Buka My WorkLife Dashboard
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="home-sarah-card scene-backdrop relative min-h-[390px] overflow-hidden rounded-[32px] border border-[#e8b84f]/45 shadow-[0_28px_60px_-34px_rgba(7,21,47,0.85)] sm:min-h-[500px] lg:min-h-[540px]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(255,247,236,0.45),transparent_30%)]" />
          {sarahAsset.url && (
            <img
              src={sarahAsset.url}
              alt="Sarah, teman refleksi D'karyawans"
              className="absolute inset-y-0 left-0 h-full w-[62%] object-cover object-top sm:w-[58%]"
              decoding="async"
            />
          )}
          <div className="absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-transparent via-transparent to-[#07152f]/65" />
          <div className="scene-content absolute inset-x-5 top-5 flex items-center justify-between sm:inset-x-7 sm:top-7">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f3c96b]">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              Teman refleksi
            </div>
            <span className="rounded-full border border-[#f3c96b]/35 bg-[#07152f]/45 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fff7ec]">
              Sarah
            </span>
          </div>
          <div className="bubble scene-content absolute right-4 top-[24%] w-[53%] rounded-[24px] border border-white/70 bg-[#fffaf3] p-5 text-[#07152f] shadow-[0_20px_44px_-24px_rgba(0,0,0,0.7)] sm:right-7 sm:w-[48%] sm:p-6">
            <p className="font-display text-lg font-extrabold leading-tight sm:text-2xl">Hai, aku Sarah.</p>
            <p className="mt-3 text-xs leading-[1.65] text-[#3f4b61] sm:text-sm">
              Kita ngobrol pelan-pelan tentang pengalaman dan perjalanan kerjamu. Tidak ada jawaban yang
              dihakimi.
            </p>
          </div>
          <div className="scene-content absolute bottom-5 right-5 max-w-[230px] text-right sm:bottom-7 sm:right-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#f3c96b]">
              D&apos;karyawans
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#e8ded0]">
              Personal Workplace Intelligence yang terasa manusiawi.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3 lg:mt-14">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <button
              key={module.title}
              type="button"
              onClick={module.onClick}
              className={`soft-lift group flex min-h-[142px] items-center gap-4 rounded-[22px] border p-5 text-left shadow-[0_18px_35px_-28px_rgba(7,21,47,0.8)] transition-all hover:-translate-y-1 ${module.className} cursor-pointer`}
            >
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${module.iconClassName}`}>
                <Icon aria-hidden="true" className="h-7 w-7" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-extrabold text-[#07152f]">
                  {module.title}
                </span>
                <span className="mt-1 block max-w-[220px] text-sm leading-relaxed text-[#3f4b61]">
                  {module.description}
                </span>
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f7d98c] text-[#07152f] transition-transform group-hover:translate-x-1">
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </span>
            </button>
          );
        })}
      </section>

      <section className="home-report-panel scene-backdrop mt-6 flex flex-col gap-6 overflow-hidden rounded-[24px] border border-white/70 p-6 shadow-[0_24px_50px_-34px_rgba(7,21,47,0.8)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="scene-content flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#f7d98c] text-[#07152f] shadow-[0_10px_22px_-12px_rgba(232,184,79,0.9)]">
            <BarChart3 aria-hidden="true" className="h-8 w-8" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#fff7ec] sm:text-2xl">
              My WorkLife Report
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#e8ded0]">
              Lihat rangkuman hasil refleksimu dari setiap modul dalam satu laporan yang utuh, jernih,
              dan mudah dipahami.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMyWorkLifeReport}
          className="scene-content inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#f3c96b] bg-[#fffaf3] px-5 py-3 text-sm font-bold text-[#07152f] transition-all hover:bg-[#f3c96b] cursor-pointer"
        >
          Buka Laporan Saya
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </section>

      <section className="mt-10 grid gap-8 border-t border-[#d8cdbd] pt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#d8cdbd] lg:mt-12 lg:pt-10">
        <div className="md:px-7 md:first:pl-0">
          <Scale aria-hidden="true" className="h-7 w-7 text-[#b47b12]" />
          <h3 className="mt-3 font-display text-lg font-extrabold text-[#07152f]">Jujur pada Batas Data</h3>
          <p className="mt-2 text-sm leading-[1.65] text-[#3f4b61]">
            Gross dan Net tidak pernah dicampur. Jika lowongan tidak mencantumkan angka, nilai kosong tetap
            dicatat sebagai kosong, bukan nol.
          </p>
        </div>
        <div className="md:px-7">
          <BarChart3 aria-hidden="true" className="h-7 w-7 text-[#b47b12]" />
          <h3 className="mt-3 font-display text-lg font-extrabold text-[#07152f]">Tetap Jalan Tanpa Pembanding</h3>
          <p className="mt-2 text-sm leading-[1.65] text-[#3f4b61]">
            Belum punya data pembanding? Kamu tetap bisa mendapatkan pemetaan berdasarkan snapshot yang tersedia.
          </p>
        </div>
        <div className="md:px-7 md:last:pr-0">
          <Lock aria-hidden="true" className="h-7 w-7 text-[#b47b12]" />
          <h3 className="mt-3 font-display text-lg font-extrabold text-[#07152f]">Privat &amp; Bisa Dihapus Kapan Saja</h3>
          <p className="mt-2 text-sm leading-[1.65] text-[#3f4b61]">
            Data tetap milikmu. Kamu punya kendali atas penyimpanan, laporan, persetujuan, dan penghapusan data.
          </p>
        </div>
      </section>

      <section className="mt-10 flex flex-col gap-3 rounded-2xl border border-[#e8ded0] bg-white/55 px-5 py-4 text-xs text-[#596579] sm:flex-row sm:items-center sm:justify-between lg:mt-12">
        <div className="flex items-center gap-2">
          <Lock aria-hidden="true" className="h-4 w-4 text-[#b47b12]" />
          <span>Refleksi ini aman, bertahap, dan tidak menghakimi.</span>
        </div>
        <button
          type="button"
          onClick={onStartSyntheticDemo}
          disabled={busyDemo}
          className="inline-flex min-h-[36px] items-center gap-2 self-start rounded-lg border border-[#d3c6b2] bg-white px-3 py-2 font-semibold text-[#173b67] transition-colors hover:border-[#173b67] disabled:opacity-60 sm:self-auto cursor-pointer"
        >
          {busyDemo ? "Menyiapkan Demo..." : "Coba Data Demo Sintetis"}
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </section>
    </div>
  );
}
