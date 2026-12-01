import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Copy, Edit3, Plus, Trash2 } from "lucide-react";
import type {
  Basis,
  CareerLevel,
  ComparisonReference,
  JobFamily,
  Period,
  SourceGroup,
  SourceType,
} from "../../shared/types.ts";
import {
  BASIS_LABELS,
  CAREER_LEVEL_LABELS,
  JOB_FAMILIES,
  PAYMENT_FREQUENCIES,
  SOURCE_GROUP_LABELS,
  SOURCE_TYPE_LABELS,
  SOURCE_TYPE_TO_GROUP,
} from "../../shared/constants.ts";
import { formatIDR, formatInputDigits, parseNullableNumber } from "../formatters.ts";
import { InterviewerGuideBanner } from "./interview/InterviewerGuideBanner.tsx";

interface StepComparisonReferencesProps {
  references: ComparisonReference[];
  defaultBasis: Basis;
  defaultPeriod: Period;
  defaultJobFamily: JobFamily | null;
  onChange: (next: ComparisonReference[]) => void;
  onNext: () => void;
  onBack: () => void;
}

function createDraftRef(
  defaultBasis: Basis,
  defaultPeriod: Period,
  defaultJobFamily: JobFamily | null
): ComparisonReference {
  return {
    recordId: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
    sourceGroup: "ACTUAL_COMPENSATION",
    jobTitle: null,
    jobFamily: defaultJobFamily,
    industry: null,
    location: null,
    careerLevel: null,
    salaryMin: null,
    salaryMax: null,
    amount: null,
    basis: defaultBasis,
    period: defaultPeriod,
    metric: "FIXED_CASH",
    sourceDate: null,
    sourceName: null,
    sourceUrl: null,
    employerIdentifier: null,
    publisher: null,
    sampleSize: null,
    statisticalMeasure: null,
    methodology: null,
    licensing: null,
    notes: null,
  };
}

export function StepComparisonReferences({
  references,
  defaultBasis,
  defaultPeriod,
  defaultJobFamily,
  onChange,
  onNext,
  onBack,
}: StepComparisonReferencesProps) {
  const [editingRef, setEditingRef] = useState<ComparisonReference | null>(null);
  const [useRange, setUseRange] = useState(false);

  function startNew(sourceType: SourceType) {
    const draft = createDraftRef(defaultBasis, defaultPeriod, defaultJobFamily);
    draft.sourceType = sourceType;
    draft.sourceGroup = SOURCE_TYPE_TO_GROUP[sourceType];
    setUseRange(sourceType === "JOB_ADVERTISEMENT");
    setEditingRef(draft);
  }

  function startEdit(ref: ComparisonReference) {
    setUseRange(
      ref.salaryMin !== null &&
        ref.salaryMin !== undefined &&
        ref.salaryMax !== null &&
        ref.salaryMax !== undefined
    );
    setEditingRef({ ...ref });
  }

  function saveEditing() {
    if (!editingRef) return;
    const normalized: ComparisonReference = {
      ...editingRef,
      sourceGroup: SOURCE_TYPE_TO_GROUP[editingRef.sourceType],
      amount: useRange ? null : editingRef.amount ?? null,
      salaryMin: useRange ? editingRef.salaryMin ?? null : null,
      salaryMax: useRange ? editingRef.salaryMax ?? null : null,
    };

    const exists = references.some((r) => r.recordId === normalized.recordId);
    if (exists) {
      onChange(references.map((r) => (r.recordId === normalized.recordId ? normalized : r)));
    } else {
      onChange([...references, normalized]);
    }
    setEditingRef(null);
  }

  function duplicateRef(ref: ComparisonReference) {
    const copy: ComparisonReference = {
      ...ref,
      recordId: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    onChange([...references, copy]);
  }

  function deleteRef(recordId: string) {
    onChange(references.filter((r) => r.recordId !== recordId));
  }

  // Group visually by SourceGroup
  const grouped = new Map<SourceGroup, ComparisonReference[]>();
  for (const ref of references) {
    const g = SOURCE_TYPE_TO_GROUP[ref.sourceType] ?? ref.sourceGroup;
    const list = grouped.get(g) ?? [];
    list.push(ref);
    grouped.set(g, list);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Langkah 03 · Referensi Pembanding (Opsional)
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Punya angka pembanding?
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Referensi bersifat opsional. Jika kamu punya informasi dari iklan lowongan,
              offering, gaji rekan, atau survei resmi, tambahkan sesuai jenis sumbernya—masing-masing
              kelompok tetap dihitung terpisah.
            </p>
          </div>
          {references.length === 0 && !editingRef && (
            <button
              type="button"
              onClick={onNext}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Skip &amp; Lihat Snapshot Saja
            </button>
          )}
        </div>

        <InterviewerGuideBanner
          questionContext="reflective"
          eyebrow="Langkah 3 · Pembanding (Opsional)"
          message="Punya angka dari offering, lowongan, gaji rekan, atau survei? Setiap jenis sumber dipisahkan agar perbandingan tetap jujur. Jika belum punya, kamu boleh langsung lanjut."
        />

        {/* Quick add buttons by source type */}
        {!editingRef && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              Tambah Referensi Berdasarkan Jenis Sumber:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(Object.keys(SOURCE_TYPE_LABELS) as SourceType[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => startNew(st)}
                  className="min-h-[48px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer"
                >
                  <span className="truncate">{SOURCE_TYPE_LABELS[st]}</span>
                  <Plus className="h-4 w-4 text-blue-600 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Editor Form */}
        {editingRef && (
          <div className="rounded-2xl border border-blue-200 bg-slate-50/80 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-blue-700">
                  Kelompok Analisis: {SOURCE_GROUP_LABELS[SOURCE_TYPE_TO_GROUP[editingRef.sourceType]]}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {SOURCE_TYPE_LABELS[editingRef.sourceType]}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingRef(null)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
            </div>

            {editingRef.sourceType === "JOB_ADVERTISEMENT" && (
              <p className="text-xs text-slate-600">
                Catatan: Iklan lowongan mencerminkan gaji yang diiklankan (bukan gaji aktual
                karyawan). Jika diisi sebagai rentang, sistem memakai 1 titik tengah rentang.
              </p>
            )}
            {editingRef.sourceType === "ACTUAL_JOB_OFFER" && (
              <p className="text-xs text-slate-600">
                Catatan: Penawaran kerja mencerminkan nilai yang ditawarkan, belum tentu sama
                dengan total kompensasi aktual jangka panjang.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis Sumber
                </label>
                <select
                  value={editingRef.sourceType}
                  onChange={(e) => {
                    const nextType = e.target.value as SourceType;
                    setEditingRef({
                      ...editingRef,
                      sourceType: nextType,
                      sourceGroup: SOURCE_TYPE_TO_GROUP[nextType],
                    });
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {(Object.keys(SOURCE_TYPE_LABELS) as SourceType[]).map((st) => (
                    <option key={st} value={st}>
                      {SOURCE_TYPE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jabatan Pembanding
                </label>
                <input
                  type="text"
                  value={editingRef.jobTitle ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      jobTitle: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Contoh: Admin Staff"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rumpun Pekerjaan
                </label>
                <select
                  value={editingRef.jobFamily ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      jobFamily: e.target.value === "" ? null : (e.target.value as JobFamily),
                    })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="">Belum diketahui</option>
                  {JOB_FAMILIES.map((jf) => (
                    <option key={jf.value} value={jf.value}>
                      {jf.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Level Karier
                </label>
                <select
                  value={editingRef.careerLevel ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      careerLevel: e.target.value === "" ? null : (e.target.value as CareerLevel),
                    })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="">Belum diketahui</option>
                  {(Object.keys(CAREER_LEVEL_LABELS) as CareerLevel[]).map((cl) => (
                    <option key={cl} value={cl}>
                      {CAREER_LEVEL_LABELS[cl]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lokasi (Kota / Provinsi)
                </label>
                <input
                  type="text"
                  value={editingRef.location ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      location: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Contoh: Bandung"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal / Periode Data (YYYY-MM)
                </label>
                <input
                  type="text"
                  value={editingRef.sourceDate ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      sourceDate: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Contoh: 2026-09"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono"
                />
              </div>
            </div>

            {/* Amount vs Range */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-slate-800">Nominal Referensi (IDR)</span>
                <div className="flex gap-1 rounded-lg bg-slate-200/70 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setUseRange(false)}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                      !useRange ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Nominal Tunggal
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseRange(true)}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                      useRange ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Rentang (Min–Max)
                  </button>
                </div>
              </div>

              {!useRange ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatInputDigits(editingRef.amount)}
                      onChange={(e) =>
                        setEditingRef({
                          ...editingRef,
                          amount: parseNullableNumber(e.target.value),
                        })
                      }
                      placeholder="Nominal"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <select
                    value={editingRef.basis}
                    onChange={(e) =>
                      setEditingRef({ ...editingRef, basis: e.target.value as Basis })
                    }
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {(Object.keys(BASIS_LABELS) as Basis[]).map((b) => (
                      <option key={b} value={b}>
                        {BASIS_LABELS[b]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editingRef.period}
                    onChange={(e) =>
                      setEditingRef({ ...editingRef, period: e.target.value as Period })
                    }
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {PAYMENT_FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatInputDigits(editingRef.salaryMin)}
                      onChange={(e) =>
                        setEditingRef({
                          ...editingRef,
                          salaryMin: parseNullableNumber(e.target.value),
                        })
                      }
                      placeholder="Minimum"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatInputDigits(editingRef.salaryMax)}
                      onChange={(e) =>
                        setEditingRef({
                          ...editingRef,
                          salaryMax: parseNullableNumber(e.target.value),
                        })
                      }
                      placeholder="Maksimum"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <select
                    value={editingRef.basis}
                    onChange={(e) =>
                      setEditingRef({ ...editingRef, basis: e.target.value as Basis })
                    }
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {(Object.keys(BASIS_LABELS) as Basis[]).map((b) => (
                      <option key={b} value={b}>
                        {BASIS_LABELS[b]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editingRef.period}
                    onChange={(e) =>
                      setEditingRef({ ...editingRef, period: e.target.value as Period })
                    }
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {PAYMENT_FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Source-specific Metadata */}
            {editingRef.sourceType === "SALARY_SURVEY" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                <input
                  type="text"
                  value={editingRef.publisher ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      publisher: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Penerbit survei (mis. Michael Page / Mercer)"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={editingRef.sampleSize ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      sampleSize: e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Jumlah sampel survei"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono"
                />
                <input
                  type="text"
                  value={editingRef.methodology ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      methodology: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Metodologi survei (jika tersedia)"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  value={editingRef.licensing ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      licensing: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Lisensi / hak penggunaan (jika relevan)"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            )}

            {editingRef.sourceType !== "SALARY_SURVEY" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                <input
                  type="text"
                  value={editingRef.sourceName ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      sourceName: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Nama sumber / portal (opsional)"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  value={editingRef.employerIdentifier ?? ""}
                  onChange={(e) =>
                    setEditingRef({
                      ...editingRef,
                      employerIdentifier: e.target.value === "" ? null : e.target.value,
                    })
                  }
                  placeholder="Label anonim perusahaan (mis. Perusahaan A)"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingRef(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveEditing}
                className="min-h-[42px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Simpan Referensi
              </button>
            </div>
          </div>
        )}

        {/* List grouped strictly by SourceGroup */}
        {references.length > 0 && (
          <div className="space-y-5 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Daftar Referensi ({references.length} catatan)</span>
              <span>Dipisahkan per kelompok sumber</span>
            </div>

            {Array.from(grouped.entries()).map(([group, list]) => (
              <div key={group} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-700">
                  {SOURCE_GROUP_LABELS[group]} ({list.length})
                </h3>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {list.map((ref) => {
                    const amountDisplay =
                      ref.salaryMin !== null &&
                      ref.salaryMin !== undefined &&
                      ref.salaryMax !== null &&
                      ref.salaryMax !== undefined
                        ? `${formatIDR(ref.salaryMin)} – ${formatIDR(ref.salaryMax)}`
                        : formatIDR(ref.amount);
                    return (
                      <div
                        key={ref.recordId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {ref.jobTitle || SOURCE_TYPE_LABELS[ref.sourceType]}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono font-medium text-slate-800 tabular-nums">
                              {amountDisplay}
                            </span>
                            {" · "}
                            {ref.basis}
                            {" · "}
                            {ref.period}
                            {ref.location ? ` · ${ref.location}` : ""}
                            {ref.sourceDate ? ` · ${ref.sourceDate}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(ref)}
                            aria-label="Edit referensi"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateRef(ref)}
                            aria-label="Duplikat referensi"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRef(ref.recordId)}
                            aria-label="Hapus referensi"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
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
          <span>
            {references.length === 0
              ? "Lanjut Tanpa Referensi"
              : "Lanjut ke Tinjau Data"}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
