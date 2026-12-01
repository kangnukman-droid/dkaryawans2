import React, { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import type {
  EmploymentProfile,
  EmploymentStatus,
  FieldKnowledgeState,
  JobFamily,
  OptionalSelectionState,
} from "../../shared/types.ts";
import {
  BENEFIT_OPTIONS,
  EMPLOYMENT_STATUSES,
  FACILITY_OPTIONS,
  INDUSTRIES,
  JOB_FAMILIES,
} from "../../shared/constants.ts";
import { InterviewerGuideBanner } from "./interview/InterviewerGuideBanner.tsx";

interface StepEmploymentProfileProps {
  profile: EmploymentProfile;
  onChange: (next: EmploymentProfile) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepEmploymentProfile({
  profile,
  onChange,
  onNext,
  onBack,
}: StepEmploymentProfileProps) {
  const [showResponsibilities, setShowResponsibilities] = useState(
    Boolean(
      profile.responsibilities &&
        !profile.responsibilities.skipped &&
        (profile.responsibilities.summary ||
          profile.responsibilities.teamSize !== null ||
          profile.responsibilities.directReports !== null)
    )
  );
  const [showBenefits, setShowBenefits] = useState(profile.benefits.status === "SELECTED");
  const [showFacilities, setShowFacilities] = useState(profile.facilities.status === "SELECTED");

  function updateField<K extends keyof EmploymentProfile>(key: K, value: EmploymentProfile[K]) {
    onChange({ ...profile, [key]: value });
  }

  function toggleSelectionItem(
    field: "benefits" | "facilities",
    itemCode: string
  ) {
    const current = profile[field];
    const exists = current.items.includes(itemCode);
    const nextItems = exists
      ? current.items.filter((i) => i !== itemCode)
      : [...current.items, itemCode];
    onChange({
      ...profile,
      [field]: {
        ...current,
        status: nextItems.length > 0 ? "SELECTED" : "NOT_SURE",
        items: nextItems,
      },
    });
  }

  function setSelectionMode(
    field: "benefits" | "facilities",
    status: OptionalSelectionState["status"]
  ) {
    onChange({
      ...profile,
      [field]: {
        ...profile[field],
        status,
        items: status === "SELECTED" ? profile[field].items : [],
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
        <div>
          <p className="text-xs font-medium text-blue-700">Langkah 01 · Profil Pekerjaan</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Ceritakan konteks kerjamu
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Isi yang kamu tahu. Yang belum tahu, skip dulu aja. Kami tidak meminta nama perusahaan
            atau slip gaji.
          </p>
        </div>

        <InterviewerGuideBanner
          questionContext="reflective"
          eyebrow="Langkah 1 · Profil Pekerjaan"
          message="Konteks peran, lokasi, serta benefit dan fasilitas tetap dicatat terpisah supaya nilai gajimu tidak bercampur dengan perkiraan."
        />

        {/* Core Role & Location */}
        <section className="space-y-5 pt-6 border-t border-slate-100">
          <h2 className="font-display text-lg font-bold text-slate-900">Peran &amp; Lokasi</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                Jabatan / Posisi
              </label>
              <input
                type="text"
                value={profile.jobTitle ?? ""}
                onChange={(e) =>
                  updateField("jobTitle", e.target.value === "" ? null : e.target.value)
                }
                placeholder="Contoh: Staff Administrasi, Backend Engineer"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Kosongkan jika belum yakin ingin menyebut jabatan spesifik.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                Rumpun Pekerjaan (Job Family)
              </label>
              <select
                value={profile.jobFamily ?? ""}
                onChange={(e) =>
                  updateField(
                    "jobFamily",
                    e.target.value === "" ? null : (e.target.value as JobFamily)
                  )
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="">Pilih rumpun pekerjaan (opsional)</option>
                {JOB_FAMILIES.map((jf) => (
                  <option key={jf.value} value={jf.value}>
                    {jf.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                Industri Perusahaan
              </label>
              <select
                value={profile.industry ?? ""}
                onChange={(e) =>
                  updateField("industry", e.target.value === "" ? null : e.target.value)
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="">Pilih industri / skip dulu</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  value={profile.city ?? ""}
                  onChange={(e) =>
                    updateField("city", e.target.value === "" ? null : e.target.value)
                  }
                  placeholder="Contoh: Bandung"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  Provinsi
                </label>
                <input
                  type="text"
                  value={profile.province ?? ""}
                  onChange={(e) =>
                    updateField("province", e.target.value === "" ? null : e.target.value)
                  }
                  placeholder="Jawa Barat"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Experience & Employment Status */}
        <section className="space-y-5 pt-6 border-t border-slate-100">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Pengalaman &amp; Status Kerja
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-medium text-slate-800">
                  Total Pengalaman Kerja (Tahun)
                </label>
                <KnowledgeSwitch
                  state={profile.experienceYearsStatus}
                  onSelect={(st) =>
                    onChange({
                      ...profile,
                      experienceYearsStatus: st,
                      experienceYears: st === "KNOWN" ? profile.experienceYears ?? 0 : null,
                    })
                  }
                />
              </div>
              {profile.experienceYearsStatus === "KNOWN" ? (
                <input
                  type="number"
                  min={0}
                  max={70}
                  step="0.5"
                  value={profile.experienceYears ?? ""}
                  onChange={(e) =>
                    updateField(
                      "experienceYears",
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  placeholder="Contoh: 4"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              ) : (
                <div className="min-h-[44px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                  {profile.experienceYearsStatus === "UNKNOWN"
                    ? "Dicatat sebagai Belum Tahu / Skip"
                    : "Dicatat sebagai Tidak Berlaku"}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-medium text-slate-800">
                  Masa Kerja di Peran Ini (Bulan)
                </label>
                <KnowledgeSwitch
                  state={profile.currentTenureStatus}
                  onSelect={(st) =>
                    onChange({
                      ...profile,
                      currentTenureStatus: st,
                      currentTenureMonths: st === "KNOWN" ? profile.currentTenureMonths ?? 0 : null,
                    })
                  }
                />
              </div>
              {profile.currentTenureStatus === "KNOWN" ? (
                <input
                  type="number"
                  min={0}
                  max={840}
                  value={profile.currentTenureMonths ?? ""}
                  onChange={(e) =>
                    updateField(
                      "currentTenureMonths",
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  placeholder="Contoh: 18"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              ) : (
                <div className="min-h-[44px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                  {profile.currentTenureStatus === "UNKNOWN"
                    ? "Dicatat sebagai Belum Tahu / Skip"
                    : "Dicatat sebagai Tidak Berlaku"}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">
              Status Kepegawaian
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {EMPLOYMENT_STATUSES.map((st) => {
                const selected = profile.employmentStatus === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...profile,
                        employmentStatus: st.value,
                        underlyingAgreement:
                          st.value === "PROBATION" ? profile.underlyingAgreement ?? null : null,
                      })
                    }
                    className={`min-h-[56px] rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-blue-600 bg-blue-50/70 text-blue-950"
                        : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-sm font-semibold">{st.label}</div>
                    <div className="text-xs text-slate-500 line-clamp-1">{st.hint}</div>
                  </button>
                );
              })}
            </div>

            {profile.employmentStatus === "PROBATION" && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  Perjanjian Kerja Dasar di Balik Masa Percobaan (Opsional)
                </label>
                <p className="text-xs text-slate-600 mb-2">
                  Probation bukan jenis hubungan kerja terpisah. Jika tahu, pilih kontrak dasarnya
                  (umumnya PKWTT atau PKWT).
                </p>
                <select
                  value={profile.underlyingAgreement ?? ""}
                  onChange={(e) =>
                    updateField(
                      "underlyingAgreement",
                      e.target.value === "" ? null : (e.target.value as EmploymentStatus)
                    )
                  }
                  className="w-full sm:w-72 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Belum yakin / Skip</option>
                  <option value="PKWTT">PKWTT (Karyawan Tetap)</option>
                  <option value="PKWT">PKWT (Kontrak)</option>
                  <option value="OUTSOURCING">Outsourcing / Agensi</option>
                  <option value="OTHER">Lainnya</option>
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Progressive Optional Section 1: Responsibilities */}
        <section className="pt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowResponsibilities(!showResponsibilities)}
            className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Lingkup Tanggung Jawab (Opsional)
              </h2>
              <p className="text-xs text-slate-500">
                Membantu menentukan level karier lebih akurat daripada lama kerja saja.
              </p>
            </div>
            {showResponsibilities ? (
              <ChevronUp className="h-5 w-5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-500 shrink-0" />
            )}
          </button>

          {showResponsibilities && (
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  Ringkasan Tanggung Jawab Utama
                </label>
                <textarea
                  rows={3}
                  value={profile.responsibilities?.summary ?? ""}
                  onChange={(e) =>
                    updateField("responsibilities", {
                      summary: e.target.value === "" ? null : e.target.value,
                      teamSize: profile.responsibilities?.teamSize ?? null,
                      directReports: profile.responsibilities?.directReports ?? null,
                      decisionMaking: profile.responsibilities?.decisionMaking ?? null,
                      budgetResponsibility: profile.responsibilities?.budgetResponsibility ?? null,
                      projectOwnership: profile.responsibilities?.projectOwnership ?? null,
                      skipped: false,
                    })
                  }
                  placeholder="Contoh: Menangani operasional harian, koordinasi vendor, dan pelaporan bulanan."
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">
                    Ukuran Tim
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={profile.responsibilities?.teamSize ?? ""}
                    onChange={(e) =>
                      updateField("responsibilities", {
                        summary: profile.responsibilities?.summary ?? null,
                        teamSize: e.target.value === "" ? null : Number(e.target.value),
                        directReports: profile.responsibilities?.directReports ?? null,
                        decisionMaking: profile.responsibilities?.decisionMaking ?? null,
                        budgetResponsibility: profile.responsibilities?.budgetResponsibility ?? null,
                        projectOwnership: profile.responsibilities?.projectOwnership ?? null,
                        skipped: false,
                      })
                    }
                    placeholder="Kosongkan jika tidak tahu"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">
                    Bawahan Langsung (Direct Reports)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={profile.responsibilities?.directReports ?? ""}
                    onChange={(e) =>
                      updateField("responsibilities", {
                        summary: profile.responsibilities?.summary ?? null,
                        teamSize: profile.responsibilities?.teamSize ?? null,
                        directReports: e.target.value === "" ? null : Number(e.target.value),
                        decisionMaking: profile.responsibilities?.decisionMaking ?? null,
                        budgetResponsibility: profile.responsibilities?.budgetResponsibility ?? null,
                        projectOwnership: profile.responsibilities?.projectOwnership ?? null,
                        skipped: false,
                      })
                    }
                    placeholder="0 jika individu"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">
                    Kewenangan Keputusan
                  </label>
                  <select
                    value={profile.responsibilities?.decisionMaking ?? ""}
                    onChange={(e) =>
                      updateField("responsibilities", {
                        summary: profile.responsibilities?.summary ?? null,
                        teamSize: profile.responsibilities?.teamSize ?? null,
                        directReports: profile.responsibilities?.directReports ?? null,
                        decisionMaking:
                          e.target.value === ""
                            ? null
                            : (e.target.value as NonNullable<
                                EmploymentProfile["responsibilities"]
                              >["decisionMaking"]),
                        budgetResponsibility: profile.responsibilities?.budgetResponsibility ?? null,
                        projectOwnership: profile.responsibilities?.projectOwnership ?? null,
                        skipped: false,
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Belum yakin / Skip</option>
                    <option value="INDIVIDUAL">Eksekusi Tugas Individu</option>
                    <option value="TEAM_ADVISORY">Memberi Masukan di Tim</option>
                    <option value="DEPARTMENT">Keputusan Tingkat Departemen</option>
                    <option value="STRATEGIC">Keputusan Strategis Perusahaan</option>
                    <option value="NOT_APPLICABLE">Tidak Berlaku</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-2 min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.responsibilities?.budgetResponsibility)}
                    onChange={(e) =>
                      updateField("responsibilities", {
                        summary: profile.responsibilities?.summary ?? null,
                        teamSize: profile.responsibilities?.teamSize ?? null,
                        directReports: profile.responsibilities?.directReports ?? null,
                        decisionMaking: profile.responsibilities?.decisionMaking ?? null,
                        budgetResponsibility: e.target.checked,
                        projectOwnership: profile.responsibilities?.projectOwnership ?? null,
                        skipped: false,
                      })
                    }
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span>Mengelola Anggaran (Budget)</span>
                </label>

                <label className="inline-flex items-center gap-2 min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.responsibilities?.projectOwnership)}
                    onChange={(e) =>
                      updateField("responsibilities", {
                        summary: profile.responsibilities?.summary ?? null,
                        teamSize: profile.responsibilities?.teamSize ?? null,
                        directReports: profile.responsibilities?.directReports ?? null,
                        decisionMaking: profile.responsibilities?.decisionMaking ?? null,
                        budgetResponsibility: profile.responsibilities?.budgetResponsibility ?? null,
                        projectOwnership: e.target.checked,
                        skipped: false,
                      })
                    }
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span>Memegang Kepemilikan Proyek (Project Owner)</span>
                </label>
              </div>
            </div>
          )}
        </section>

        {/* Progressive Optional Section 2: Benefits (strictly separated from Facilities) */}
        <section className="pt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowBenefits(!showBenefits)}
            className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Benefit Kerja (Terpisah dari Gaji Tunai)
              </h2>
              <p className="text-xs text-slate-500">
                BPJS, asuransi, cuti berbayar, pensiun, dan tunjangan non-pokok. Tidak dimonetisasi
                otomatis.
              </p>
            </div>
            {showBenefits ? (
              <ChevronUp className="h-5 w-5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-500 shrink-0" />
            )}
          </button>

          {showBenefits && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { status: "SELECTED", label: "Pilih Benefit" },
                    { status: "NONE", label: "Tidak Ada Benefit" },
                    { status: "NOT_SURE", label: "Belum Yakin" },
                    { status: "NOT_APPLICABLE", label: "Tidak Berlaku" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setSelectionMode("benefits", opt.status)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      profile.benefits.status === opt.status
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {profile.benefits.status === "SELECTED" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {BENEFIT_OPTIONS.map((b) => {
                    const checked = profile.benefits.items.includes(b.value);
                    return (
                      <button
                        key={b.value}
                        type="button"
                        onClick={() => toggleSelectionItem("benefits", b.value)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? "border-blue-600 bg-blue-50/70 text-blue-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {checked ? "✓ " : ""}
                        {b.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Progressive Optional Section 3: Facilities (strictly separated from Benefits) */}
        <section className="pt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowFacilities(!showFacilities)}
            className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Fasilitas Kerja (Terpisah dari Benefit)
              </h2>
              <p className="text-xs text-slate-500">
                Alat kerja seperti laptop, HP, internet kantor, kendaraan operasional, atau ruang
                kerja.
              </p>
            </div>
            {showFacilities ? (
              <ChevronUp className="h-5 w-5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-500 shrink-0" />
            )}
          </button>

          {showFacilities && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { status: "SELECTED", label: "Pilih Fasilitas" },
                    { status: "NONE", label: "Tidak Ada Fasilitas" },
                    { status: "NOT_APPLICABLE", label: "Tidak Relevan" },
                    { status: "NOT_SURE", label: "Belum Yakin" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setSelectionMode("facilities", opt.status)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      profile.facilities.status === opt.status
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {profile.facilities.status === "SELECTED" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {FACILITY_OPTIONS.map((f) => {
                    const checked = profile.facilities.items.includes(f.value);
                    return (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => toggleSelectionItem("facilities", f.value)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? "border-blue-600 bg-blue-50/70 text-blue-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {checked ? "✓ " : ""}
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Footer Nav */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <span>Lanjut ke Kompensasi</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function KnowledgeSwitch({
  state,
  onSelect,
}: {
  state: FieldKnowledgeState;
  onSelect: (next: FieldKnowledgeState) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
      {(
        [
          { val: "KNOWN", label: "Isi" },
          { val: "UNKNOWN", label: "Skip" },
          { val: "NOT_APPLICABLE", label: "N/A" },
        ] as const
      ).map((opt) => (
        <button
          key={opt.val}
          type="button"
          onClick={() => onSelect(opt.val)}
          className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
            state === opt.val ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
