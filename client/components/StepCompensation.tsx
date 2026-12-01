import React from "react";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import type {
  AnnualPaymentItem,
  Basis,
  CompensationInput,
  EmploymentStatus,
  Period,
  ValueStatus,
  VariableCompensationItem,
} from "../../shared/types.ts";
import {
  BASIS_LABELS,
  PAYMENT_FREQUENCIES,
  VALUE_STATUS_LABELS,
} from "../../shared/constants.ts";
import { formatInputDigits, parseNullableNumber } from "../formatters.ts";
import { InterviewerGuideBanner } from "./interview/InterviewerGuideBanner.tsx";

interface StepCompensationProps {
  compensation: CompensationInput;
  employmentStatus: EmploymentStatus | null;
  onChange: (next: CompensationInput) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepCompensation({
  compensation,
  employmentStatus,
  onChange,
  onNext,
  onBack,
}: StepCompensationProps) {
  const showFreelanceSection =
    employmentStatus === "FREELANCE" ||
    compensation.paymentFrequency === "PROJECT" ||
    compensation.freelance !== null;

  function ensureFreelance() {
    return (
      compensation.freelance ?? {
        projectRevenue: null,
        workRelatedExpenses: null,
        actualHoursWorked: null,
        projectPeriod: "PER_PROJECT" as const,
        activeProjects: null,
        revenueStatus: "ACTUAL" as const,
        expensesStatus: "UNKNOWN" as const,
        hoursStatus: "UNKNOWN" as const,
      }
    );
  }

  function addVariableItem() {
    const newItem: VariableCompensationItem = {
      id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: "COMMISSION",
      label: "",
      amount: null,
      isRecurring: true,
      valueStatus: "ACTUAL",
      period: compensation.paymentFrequency,
    };
    onChange({
      ...compensation,
      variableNotApplicable: false,
      variableItems: [...compensation.variableItems, newItem],
    });
  }

  function updateVariableItem(id: string, patch: Partial<VariableCompensationItem>) {
    onChange({
      ...compensation,
      variableItems: compensation.variableItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function removeVariableItem(id: string) {
    onChange({
      ...compensation,
      variableItems: compensation.variableItems.filter((item) => item.id !== id),
    });
  }

  function addAnnualItem(category: AnnualPaymentItem["category"]) {
    const newItem: AnnualPaymentItem = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      label: category === "THR" ? "THR Keagamaan" : category === "ANNUAL_BONUS" ? "Bonus Tahunan" : "",
      amount: null,
      valueStatus: "ACTUAL",
    };
    onChange({
      ...compensation,
      annualNotApplicable: false,
      annualPayments: [...compensation.annualPayments, newItem],
    });
  }

  function updateAnnualItem(id: string, patch: Partial<AnnualPaymentItem>) {
    onChange({
      ...compensation,
      annualPayments: compensation.annualPayments.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function removeAnnualItem(id: string) {
    onChange({
      ...compensation,
      annualPayments: compensation.annualPayments.filter((item) => item.id !== id),
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
        <InterviewerGuideBanner
          questionContext="sensitive"
          eyebrow="Langkah 2 · Kompensasi"
          message="Kita pisahkan gaji pokok, tunjangan tetap, variabel, dan pembayaran tahunan aktual. Jika belum tahu status Gross atau Net, pilih Belum Tahu—nilai kosong tidak pernah dianggap nol."
        />
        <div>
          <p className="text-xs font-medium text-blue-700">Langkah 02 · Kompensasi Saat Ini</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Struktur penghasilanmu (IDR)
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Pisahkan gaji pokok, tunjangan tetap, variabel, dan pembayaran tahunan. Angka kosong
            (Belum Tahu) tidak akan dianggap Rp 0. Semua kalkulasi diproses di server.
          </p>
        </div>

        {/* Frequency & Basis */}
        <section className="space-y-5 pt-6 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                Frekuensi Pembayaran Utama
              </label>
              <select
                value={compensation.paymentFrequency}
                onChange={(e) =>
                  onChange({ ...compensation, paymentFrequency: e.target.value as Period })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {PAYMENT_FREQUENCIES.map((freq) => (
                  <option key={freq.value} value={freq.value}>
                    {freq.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                Basis Nominal (Gross / Net)
              </label>
              <select
                value={compensation.basis}
                onChange={(e) =>
                  onChange({ ...compensation, basis: e.target.value as Basis })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {(Object.keys(BASIS_LABELS) as Basis[]).map((b) => (
                  <option key={b} value={b}>
                    {BASIS_LABELS[b]}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Sistem tidak akan mengonversi Net ke Gross secara otomatis.
              </p>
            </div>
          </div>
        </section>

        {/* Basic Salary & Fixed Allowances */}
        <section className="space-y-5 pt-6 border-t border-slate-100">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Komponen Tetap (Fixed Cash)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Basic Salary */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-800">
                  Gaji Pokok (per {labelPeriod(compensation.paymentFrequency)})
                </label>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        basicSalaryStatus: "ACTUAL",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.basicSalaryStatus !== "UNKNOWN" &&
                      compensation.basicSalaryStatus !== "NOT_APPLICABLE"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Isi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        basicSalary: null,
                        basicSalaryStatus: "UNKNOWN",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.basicSalaryStatus === "UNKNOWN"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Belum Tahu
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        basicSalary: null,
                        basicSalaryStatus: "NOT_APPLICABLE",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.basicSalaryStatus === "NOT_APPLICABLE"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    N/A
                  </button>
                </div>
              </div>

              {compensation.basicSalaryStatus === "UNKNOWN" ||
              compensation.basicSalaryStatus === "NOT_APPLICABLE" ? (
                <div className="min-h-[44px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                  {compensation.basicSalaryStatus === "UNKNOWN"
                    ? "Kosong (Belum Tahu) — tidak diasumsikan Rp 0."
                    : "Tidak Berlaku (mis. kompensasi murni berbasis proyek)."}
                </div>
              ) : (
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputDigits(compensation.basicSalary)}
                    onChange={(e) =>
                      onChange({
                        ...compensation,
                        basicSalary: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Contoh: 7.000.000"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Fixed Allowances */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-800">
                  Tunjangan Tetap (Total)
                </label>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        fixedAllowancesStatus: "ACTUAL",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.fixedAllowancesStatus !== "UNKNOWN" &&
                      compensation.fixedAllowancesStatus !== "NOT_APPLICABLE"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Isi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        fixedAllowances: null,
                        fixedAllowancesStatus: "UNKNOWN",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.fixedAllowancesStatus === "UNKNOWN"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Belum Tahu
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...compensation,
                        fixedAllowances: null,
                        fixedAllowancesStatus: "NOT_APPLICABLE",
                      })
                    }
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      compensation.fixedAllowancesStatus === "NOT_APPLICABLE"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    N/A
                  </button>
                </div>
              </div>

              {compensation.fixedAllowancesStatus === "UNKNOWN" ||
              compensation.fixedAllowancesStatus === "NOT_APPLICABLE" ? (
                <div className="min-h-[44px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                  {compensation.fixedAllowancesStatus === "UNKNOWN"
                    ? "Belum Tahu (null) — tetap dibedakan dari Rp 0."
                    : "Tidak Berlaku."}
                </div>
              ) : (
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputDigits(compensation.fixedAllowances)}
                    onChange={(e) =>
                      onChange({
                        ...compensation,
                        fixedAllowances: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Isi 0 jika memang tidak ada"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Variable Compensation */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Kompensasi Variabel (Komisi, Insentif, Lembur)
              </h2>
              <p className="text-xs text-slate-500">
                Tandai apakah komponen bersifat rutin dan sudah diterima aktual atau masih
                ekspektasi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...compensation,
                    variableNotApplicable: !compensation.variableNotApplicable,
                    variableItems: !compensation.variableNotApplicable
                      ? []
                      : compensation.variableItems,
                  })
                }
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  compensation.variableNotApplicable
                    ? "border-blue-600 bg-blue-50 text-blue-800"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                {compensation.variableNotApplicable ? "✓ Tidak Ada Variabel" : "Tidak Ada Variabel"}
              </button>
              <button
                type="button"
                onClick={addVariableItem}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Variabel</span>
              </button>
            </div>
          </div>

          {compensation.variableItems.length > 0 && (
            <div className="space-y-3">
              {compensation.variableItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <select
                      value={item.category}
                      onChange={(e) =>
                        updateVariableItem(item.id, {
                          category: e.target.value as VariableCompensationItem["category"],
                        })
                      }
                      className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
                    >
                      <option value="COMMISSION">Komisi</option>
                      <option value="INCENTIVE">Insentif</option>
                      <option value="PERFORMANCE_BONUS">Bonus Kinerja</option>
                      <option value="OVERTIME">Lembur (Overtime)</option>
                      <option value="OTHER">Variabel Lainnya</option>
                    </select>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatInputDigits(item.amount)}
                        onChange={(e) =>
                          updateVariableItem(item.id, {
                            amount: parseNullableNumber(e.target.value),
                          })
                        }
                        placeholder="Nominal"
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs font-mono tabular-nums"
                      />
                    </div>

                    <select
                      value={item.valueStatus}
                      onChange={(e) =>
                        updateVariableItem(item.id, {
                          valueStatus: e.target.value as ValueStatus,
                        })
                      }
                      className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs"
                    >
                      {(Object.keys(VALUE_STATUS_LABELS) as ValueStatus[]).map((vs) => (
                        <option key={vs} value={vs}>
                          {VALUE_STATUS_LABELS[vs]}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(item.isRecurring)}
                          onChange={(e) =>
                            updateVariableItem(item.id, { isRecurring: e.target.checked })
                          }
                          className="h-4 w-4 accent-blue-600"
                        />
                        <span>Rutin tiap periode</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeVariableItem(item.id)}
                        aria-label="Hapus komponen variabel"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Annual Payments */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Pembayaran Tahunan (THR &amp; Bonus Tahunan)
              </h2>
              <p className="text-xs text-slate-500">
                Ekspektasi atau perkiraan THR/bonus tidak akan dihitung sebagai pendapatan tahunan
                aktual.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => addAnnualItem("THR")}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>THR</span>
              </button>
              <button
                type="button"
                onClick={() => addAnnualItem("ANNUAL_BONUS")}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Bonus Tahunan</span>
              </button>
            </div>
          </div>

          {compensation.annualPayments.length > 0 && (
            <div className="space-y-3">
              {compensation.annualPayments.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
                >
                  <input
                    type="text"
                    value={ann.label ?? ""}
                    onChange={(e) => updateAnnualItem(ann.id, { label: e.target.value })}
                    placeholder="Label (mis. THR Lebaran)"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  />
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatInputDigits(ann.amount)}
                      onChange={(e) =>
                        updateAnnualItem(ann.id, {
                          amount: parseNullableNumber(e.target.value),
                        })
                      }
                      placeholder="Nominal (atau kosongkan)"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs font-mono tabular-nums"
                    />
                  </div>
                  <select
                    value={ann.valueStatus}
                    onChange={(e) =>
                      updateAnnualItem(ann.id, { valueStatus: e.target.value as ValueStatus })
                    }
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  >
                    {(Object.keys(VALUE_STATUS_LABELS) as ValueStatus[]).map((vs) => (
                      <option key={vs} value={vs}>
                        {VALUE_STATUS_LABELS[vs]}
                      </option>
                    ))}
                  </select>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeAnnualItem(ann.id)}
                      aria-label="Hapus pembayaran tahunan"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Freelance Section */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Penghasilan Freelance / Proyek (Jika Berlaku)
              </h2>
              <p className="text-xs text-slate-500">
                Tarif efektif per jam hanya dihitung jika jam kerja aktual diketahui secara
                eksplisit.
              </p>
            </div>
            {!showFreelanceSection ? (
              <button
                type="button"
                onClick={() => onChange({ ...compensation, freelance: ensureFreelance() })}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Aktifkan Mode Freelance
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChange({ ...compensation, freelance: null })}
                className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
              >
                Hapus Data Freelance
              </button>
            )}
          </div>

          {showFreelanceSection && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pendapatan Proyek (Omzet Kotor)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputDigits(ensureFreelance().projectRevenue)}
                    onChange={(e) =>
                      onChange({
                        ...compensation,
                        freelance: {
                          ...ensureFreelance(),
                          projectRevenue: parseNullableNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="Contoh: 12.000.000"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Biaya Operasional Kerja (Software, Subkon, dll)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputDigits(ensureFreelance().workRelatedExpenses)}
                    onChange={(e) => {
                      const parsed = parseNullableNumber(e.target.value);
                      onChange({
                        ...compensation,
                        freelance: {
                          ...ensureFreelance(),
                          workRelatedExpenses: parsed,
                          expensesStatus: parsed === null ? "UNKNOWN" : "KNOWN",
                        },
                      });
                    }}
                    placeholder="Kosongkan jika belum tahu"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Kerja Aktual (Opsional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={ensureFreelance().actualHoursWorked ?? ""}
                  onChange={(e) => {
                    const parsed = e.target.value === "" ? null : Number(e.target.value);
                    onChange({
                      ...compensation,
                      freelance: {
                        ...ensureFreelance(),
                        actualHoursWorked: parsed,
                        hoursStatus: parsed === null ? "UNKNOWN" : "KNOWN",
                      },
                    });
                  }}
                  placeholder="Contoh: 80 jam"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jumlah Proyek Aktif Bersamaan
                </label>
                <input
                  type="number"
                  min={0}
                  value={ensureFreelance().activeProjects ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...compensation,
                      freelance: {
                        ...ensureFreelance(),
                        activeProjects: e.target.value === "" ? null : Number(e.target.value),
                      },
                    })
                  }
                  placeholder="Contoh: 2"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Footer Nav */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          <span>Lanjut ke Referensi Pembanding</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function labelPeriod(period: Period): string {
  const found = PAYMENT_FREQUENCIES.find((f) => f.value === period);
  return found ? found.label.toLowerCase() : period.toLowerCase();
}
