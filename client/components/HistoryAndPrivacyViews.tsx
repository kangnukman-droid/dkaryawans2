import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import type {
  AssessmentRecord,
  ConsentRecord,
  ConsentType,
  EffectiveConsentMap,
  UserAccount,
} from "../../shared/types.ts";
import type { WorkplaceAssessmentSession } from "../../shared/workplaceTypes.ts";
import type { CareerAssessmentSession } from "../../shared/careerTypes.ts";
import { POSITION_LABELS, RELIABILITY_LABELS } from "../../shared/constants.ts";
import { WORKPLACE_RELIABILITY_LABELS } from "../../shared/workplaceConstants.ts";
import {
  CAREER_RELIABILITY_LABELS,
  LEGACY_CAREER_V1_VERSION,
  isArchivedCareerVersion,
} from "../../shared/careerConstants.ts";
import { formatShortDate } from "../formatters.ts";
import type { HealthResponse } from "../api.ts";

export function HistoryView({
  assessments,
  workplaceSessions = [],
  careerSessions = [],
  onOpenAssessment,
  onDeleteAssessment,
  onOpenWorkplaceSession,
  onDeleteWorkplaceSession,
  onOpenCareerSession,
  onDeleteCareerSession,
  onStartSalaryCheck,
}: {
  assessments: AssessmentRecord[];
  workplaceSessions?: WorkplaceAssessmentSession[];
  careerSessions?: CareerAssessmentSession[];
  onOpenAssessment: (a: AssessmentRecord) => void;
  onDeleteAssessment: (id: string) => void;
  onOpenWorkplaceSession?: (w: WorkplaceAssessmentSession) => void;
  onDeleteWorkplaceSession?: (id: string) => void;
  onOpenCareerSession?: (c: CareerAssessmentSession) => void;
  onDeleteCareerSession?: (id: string) => void;
  onStartSalaryCheck: () => void;
}) {
  const [filter, setFilter] = useState<"ALL" | "COMPLETED" | "DRAFT">("ALL");
  const [moduleFilter, setModuleFilter] = useState<"ALL" | "SALARY" | "WORKPLACE" | "CAREER">(
    "ALL"
  );

  const combined = [
    ...assessments.map((a) => ({
      kind: "SALARY" as const,
      id: a.id,
      title: a.title,
      updatedAt: a.updatedAt,
      isCompleted: a.status === "COMPLETED",
      statusText: a.status === "COMPLETED" ? "Selesai" : "Draf",
      metaText: `${a.comparisonReferences.length} Referensi`,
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
      metaText: `${w.responses.length}/24 Item`,
      subtitle: w.latestReliabilityStatus
        ? WORKPLACE_RELIABILITY_LABELS[w.latestReliabilityStatus]
        : null,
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
        metaText: `${c.responses.length}/${totalQ} ${isLegacy ? "Item" : "Slot"}`,
        subtitle: c.latestReliabilityStatus
          ? CAREER_RELIABILITY_LABELS[c.latestReliabilityStatus]
          : null,
        isSyntheticDemo: false,
        isLegacyArchive: isLegacy,
        raw: c,
      };
    }),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const filtered = combined.filter((item) => {
    const statusOk =
      filter === "ALL" ? true : filter === "COMPLETED" ? item.isCompleted : !item.isCompleted;
    const modOk = moduleFilter === "ALL" ? true : item.kind === moduleFilter;
    return statusOk && modOk;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">Assessment History</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Riwayat Asesmen D&apos;karyawans
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lanjutkan draf yang tersimpan, tinjau versi laporan sebelumnya, atau hapus data kapan
            saja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { val: "ALL", label: "Semua Modul" },
                { val: "SALARY", label: "Salary" },
                { val: "WORKPLACE", label: "Workplace" },
                { val: "CAREER", label: "Career" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setModuleFilter(tab.val)}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  moduleFilter === tab.val ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { val: "ALL", label: "Semua" },
                { val: "COMPLETED", label: "Selesai" },
                { val: "DRAFT", label: "Draf" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setFilter(tab.val)}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filter === tab.val ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Tidak ada asesmen pada filter ini
          </h2>
          <p className="text-sm text-slate-600">
            Mulai Salary, Workplace, atau Career Check baru untuk menyimpan catatan pertamamu.
          </p>
          <button
            type="button"
            onClick={onStartSalaryCheck}
            className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Mulai Salary Check
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {filtered.map((item) => (
            <div
              key={`${item.kind}-${item.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-mono font-semibold text-blue-700">{item.kind}</span>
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
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.metaText}</span>
                  {item.isSyntheticDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700">Data Demo Sintetis</span>
                    </>
                  )}
                  {item.isLegacyArchive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700">Arsip Baca-Saja</span>
                    </>
                  )}
                </div>
                <p className="text-base font-semibold text-slate-900 truncate">{item.title}</p>
                {item.subtitle && (
                  <p className="mt-0.5 text-xs text-slate-600">{item.subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (item.kind === "SALARY") onOpenAssessment(item.raw);
                    else if (item.kind === "WORKPLACE" && onOpenWorkplaceSession)
                      onOpenWorkplaceSession(item.raw);
                    else if (item.kind === "CAREER" && onOpenCareerSession)
                      onOpenCareerSession(item.raw);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {item.isCompleted ? "Lihat Laporan" : "Lanjutkan"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (item.kind === "SALARY") onDeleteAssessment(item.id);
                    else if (item.kind === "WORKPLACE" && onDeleteWorkplaceSession)
                      onDeleteWorkplaceSession(item.id);
                    else if (item.kind === "CAREER" && onDeleteCareerSession)
                      onDeleteCareerSession(item.id);
                  }}
                  aria-label={`Hapus ${item.title}`}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrivacyView({
  user,
  consents,
  effectiveConsents,
  health,
  onToggleConsent,
  onOpenAuthModal,
  onUpgradeGuest,
  onExportData,
  onLogout,
  onDeleteAccount,
}: {
  user: UserAccount | null;
  consents: ConsentRecord[];
  effectiveConsents?: EffectiveConsentMap;
  health: HealthResponse | null;
  onToggleConsent: (type: ConsentType, granted: boolean) => Promise<void>;
  onOpenAuthModal: () => void;
  onUpgradeGuest: (payload: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<void>;
  onExportData: () => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteAccount: (confirmPhrase: "HAPUS AKUN SAYA") => Promise<void>;
}) {
  const [upgradeEmail, setUpgradeEmail] = useState("");
  const [upgradeName, setUpgradeName] = useState("");
  const [upgradePassword, setUpgradePassword] = useState("");
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);

  const [deletePhrase, setDeletePhrase] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const resolveGranted = (type: ConsentType): boolean => {
    if (effectiveConsents && type in effectiveConsents) {
      return effectiveConsents[type];
    }
    return consents.find((c) => c.consentType === type)?.granted ?? false;
  };

  async function handleGuestUpgradeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUpgradeError(null);
    setUpgradeMessage(null);
    setUpgradeBusy(true);
    try {
      await onUpgradeGuest({
        email: upgradeEmail,
        displayName: upgradeName,
        password: upgradePassword,
      });
      setUpgradeMessage("Akun sesi lokal berhasil ditingkatkan menjadi akun terdaftar.");
      setUpgradeEmail("");
      setUpgradeName("");
      setUpgradePassword("");
    } catch (err) {
      setUpgradeError(err instanceof Error ? err.message : "Gagal meningkatkan akun.");
    } finally {
      setUpgradeBusy(false);
    }
  }

  async function handleAccountDeletionSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError(null);
    if (deletePhrase !== "HAPUS AKUN SAYA") {
      setDeleteError('Ketik persis "HAPUS AKUN SAYA" untuk melanjutkan.');
      return;
    }
    setDeleteBusy(true);
    try {
      await onDeleteAccount("HAPUS AKUN SAYA");
      setDeletePhrase("");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Gagal menghapus akun.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <p className="text-xs font-medium text-slate-500">Privasi &amp; Tata Kelola Data</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Kontrol Data Ada di Tanganmu
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          D&apos;karyawans tidak pernah memublikasikan atau menyumbangkan data gajimu ke database
          benchmark publik secara otomatis. Semua izin AI dan data dimulai dalam kondisi mati.
        </p>
      </div>

      {/* Account & Storage Adapter Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span>Identitas Sesi</span>
          </div>
          <p className="text-sm text-slate-700">
            {user ? `${user.displayName} (${user.email})` : "Belum ada sesi aktif"}
          </p>
          <p className="text-xs text-slate-500">
            Setiap asesmen dan laporan terikat pada pemilik akun dan diverifikasi di server.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Kelola Akun / Masuk
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={onExportData}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Ekspor Data JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Database className="h-4 w-4 text-blue-600" />
            <span>Adapter Penyimpanan Aktif</span>
          </div>
          <p className="text-sm font-mono text-slate-800">
            {health?.storageLabel ?? "Development File Adapter"}
          </p>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            Status Persistensi:{" "}
            <strong>{health?.persistenceMode ?? "FILE_DEV_ONLY"}</strong> (
            {health?.productionReadyPersistence
              ? "Produksi Siap"
              : "Khusus Pengembangan — belum terhubung ke database PostgreSQL/Supabase terkelola"}
            ).
          </div>
        </div>
      </div>

      {/* Upgrade Guest Session */}
      {user?.isGuest && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Simpan Riwayat ke Akun Terdaftar
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Ubah sesi lokalmu menjadi akun email permanen tanpa kehilangan laporan Salary Check,
            Workplace Check, atau draf yang sudah dibuat.
          </p>

          {upgradeMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              {upgradeMessage}
            </div>
          )}
          {upgradeError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {upgradeError}
            </div>
          )}

          <form
            onSubmit={handleGuestUpgradeSubmit}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Panggilan
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={upgradeName}
                onChange={(e) => setUpgradeName(e.target.value)}
                placeholder="Contoh: Rani"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={upgradeEmail}
                onChange={(e) => setUpgradeEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kata Sandi (min. 6 karakter)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={upgradePassword}
                onChange={(e) => setUpgradePassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={upgradeBusy}
                className="min-h-[42px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {upgradeBusy ? "Memproses..." : "Tingkatkan ke Akun Terdaftar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Explicit Consent Records */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Catatan Persetujuan Eksplisit (Consent)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Setiap izin bersifat opt-in (default mati), tercatat beserta waktu &amp; versi
            kebijakan, dan menentukan apakah Gemini server-side boleh dipanggil.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {(
            [
              {
                type: "WORK_DATA_STORAGE" as const,
                title: "Penyimpanan Riwayat Asesmen Pribadi",
                desc: "Menyimpan draf dan versi laporan kerjamu pada akun sesi agar bisa dibuka kembali.",
              },
              {
                type: "AI_INTERPRETATION" as const,
                title: "Penjelasan Naratif Gemini Server-Side (Default: Mati)",
                desc: "Mengirim ringkasan deterministik terde-identifikasi (tanpa nama perusahaan atau PII) ke Gemini untuk narasi bahasa Indonesia. Jika mati, laporan memakai template deterministik.",
              },
              {
                type: "BENCHMARK_CONTRIBUTION" as const,
                title: "Kontribusi Data Terde-identifikasi di Masa Mendatang (Default: Mati)",
                desc: "Nonaktif pada versi ini; tidak ada kontribusi otomatis ke benchmark publik.",
              },
            ]
          ).map((c) => {
            const granted = resolveGranted(c.type);
            return (
              <div
                key={c.type}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{c.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleConsent(c.type, !granted)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    granted
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {granted ? "Diizinkan (Klik untuk Cabut)" : "Tidak Diizinkan (Klik untuk Izinkan)"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Danger Zone: Account Deletion */}
      {user && (
        <div className="rounded-2xl border border-red-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-red-700">
            <ShieldAlert className="h-4 w-4" />
            <h2 className="font-display text-lg font-bold">Hapus Akun &amp; Seluruh Data</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tindakan ini menghapus akun serta seluruh asesmen Salary, Workplace, Career, laporan,
            log audit, dan catatan persetujuan yang terkait secara permanen.
          </p>
          {deleteError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {deleteError}
            </div>
          )}
          <form
            onSubmit={handleAccountDeletionSubmit}
            className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
          >
            <input
              type="text"
              value={deletePhrase}
              onChange={(e) => setDeletePhrase(e.target.value)}
              placeholder='Ketik "HAPUS AKUN SAYA"'
              className="flex-1 min-h-[42px] rounded-xl border border-red-300 px-3.5 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={deleteBusy}
              className="min-h-[42px] rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {deleteBusy ? "Menghapus..." : "Hapus Permanen"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
