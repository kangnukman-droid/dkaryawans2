// Career Check V1.4 — validasi populasi dan aktivitas acuan (Phase 4G Draft V2 §1, §6 langkah 1–2).
// Dilakukan di luar engine. Employment Profile hanya konteks: tidak pernah memengaruhi klasifikasi/narasi.

export type V14WorkStatusId =
  | "EMPLOYEE_PRIVATE" | "CIVIL_SERVANT_OR_CONTRACT" | "INFORMAL_WORKER" | "FREELANCER"
  | "PLATFORM_WORKER" | "ACTIVE_TRADER" | "ACTIVE_BUSINESS_OWNER"
  | "NOT_WORKING" | "RESIGNED_NOT_YET_WORKING" | "LAID_OFF_SEEKING" | "CAREER_BREAK" | "NEVER_WORKED";

export interface V14WorkStatusOption {
  id: V14WorkStatusId;
  label: string;
  eligible: boolean;
}

export const V14_WORK_STATUS_OPTIONS: readonly V14WorkStatusOption[] = [
  { id: "EMPLOYEE_PRIVATE", label: "Saya bekerja sebagai pegawai swasta", eligible: true },
  { id: "CIVIL_SERVANT_OR_CONTRACT", label: "Saya bekerja sebagai ASN atau pegawai kontrak", eligible: true },
  { id: "INFORMAL_WORKER", label: "Saya bekerja di sektor informal", eligible: true },
  { id: "FREELANCER", label: "Saya bekerja lepas atau freelance", eligible: true },
  { id: "PLATFORM_WORKER", label: "Saya bekerja melalui platform (misalnya pengemudi online)", eligible: true },
  { id: "ACTIVE_TRADER", label: "Saya berdagang secara aktif", eligible: true },
  { id: "ACTIVE_BUSINESS_OWNER", label: "Saya menjalankan usaha yang aktif", eligible: true },
  { id: "NOT_WORKING", label: "Saat ini saya tidak sedang bekerja", eligible: false },
  { id: "RESIGNED_NOT_YET_WORKING", label: "Saya baru berhenti bekerja dan belum bekerja kembali", eligible: false },
  { id: "LAID_OFF_SEEKING", label: "Saya terkena PHK dan sedang mencari pekerjaan", eligible: false },
  { id: "CAREER_BREAK", label: "Saya sedang jeda dari dunia kerja", eligible: false },
  { id: "NEVER_WORKED", label: "Saya belum pernah bekerja", eligible: false },
];

// Aktivitas acuan: label/kategori tetap (bukan teks bebas), supaya kalimat ringkasan tetap kalimat tetap.
export const V14_REFERENCE_ACTIVITIES: readonly { id: string; label: string }[] = [
  { id: "MAIN_JOB", label: "Pekerjaan utama saya" },
  { id: "MAIN_BUSINESS", label: "Usaha utama saya" },
  { id: "MAIN_FREELANCE", label: "Pekerjaan lepas utama saya" },
  { id: "MAIN_PLATFORM", label: "Pekerjaan melalui platform yang utama bagi saya" },
  { id: "MAIN_TRADE", label: "Kegiatan berdagang utama saya" },
  { id: "MAIN_INFORMAL", label: "Pekerjaan informal utama saya" },
];

// Keputusan owner #7: pengguna di luar populasi mendapat penjelasan, bukan hasil.
export const V14_INELIGIBLE_MESSAGE =
  "Career Check versi ini belum dirancang untuk kondisimu saat ini. Pertanyaannya ditujukan bagi orang yang sedang aktif bekerja atau menjalankan usaha, sehingga hasilnya tidak akan menggambarkanmu dengan tepat. Ini bukan penilaian tentang dirimu, dan kamu bisa kembali kapan saja ketika kondisimu berubah.";

export const V14_REFERENCE_LOCKED_MESSAGE =
  "Aktivitas acuan tidak bisa diganti setelah kamu mulai menjawab, supaya hasil tidak tercampur antar aktivitas. Untuk memakai aktivitas lain, mulai asesmen baru.";

export function evaluateEligibility(statusId: string | null | undefined): {
  eligible: boolean | null;
  option: V14WorkStatusOption | null;
} {
  const option = V14_WORK_STATUS_OPTIONS.find((o) => o.id === statusId) ?? null;
  return { eligible: option ? option.eligible : null, option };
}

export function findReferenceActivity(id: string | null | undefined) {
  return V14_REFERENCE_ACTIVITIES.find((a) => a.id === id) ?? null;
}
