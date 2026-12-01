import type { CareerDimensionId } from "./careerTypes.ts";

export interface CareerActionCatalogItem {
  id: string;
  targetDimensions: CareerDimensionId[];
  title: string;
  description: string;
  costTier: "FREE" | "LOW_COST" | "STRUCTURED";
  phase: "IMMEDIATE_2_WEEKS" | "MEDIUM_1_3_MONTHS" | "LONGER_3_12_MONTHS";
  category:
    | "PORTFOLIO_EVIDENCE"
    | "SKILL_REFRESH"
    | "ROLE_CLARITY"
    | "RESILIENCE_BUFFER"
    | "TRANSITION_PREP"
    | "POST_CAREER_DESIGN";
}

export const CAREER_PROVISIONAL_CONFIG = {
  configStatus: "V14_ACTIVE_DRAFT_INSTRUMENT" as const,
  // Implementasi V1.4 diaktifkan atas instruksi owner (fase implementasi). Instrumen V1.4 tetap berstatus draft
  // dan belum tervalidasi secara statistik; redaksi 24 butir tidak boleh diubah tanpa persetujuan owner.
  currentQuestionnaireVersion: "V1.4" as const,
  // Sesi lama yang dibuat saat bank soal masih placeholder. Tidak dapat dikirim; baca-saja.
  retiredPendingQuestionnaireVersion: "career-v2-pending-approval" as const,
  legacyQuestionnaireVersion: "career-draft-1.0" as const,
  // V1.4 masih berstatus draf; submit produksi tetap terkunci sampai owner menyetujui bank soal.
  approvedQuestionBankAvailable: false,
  externalOutlookDataConfigured: false,
  dimensionsCount: 6,
  questionsPerDimension: 4,
  totalQuestions: 24,
  minNumericPerDimensionForDescriptiveMean: 1,
  minDimensionsFullForQualified: 4,
  externalFreshnessMaxAgeDays: 365,
} as const;

export const CAREER_ACTION_LIBRARY: CareerActionCatalogItem[] = [
  {
    id: "CA-01",
    targetDimensions: ["C1", "C3"],
    title: "Catat 3 kontribusi kerja nyata 6 bulan terakhir secara ringkas",
    description:
      "Buat dokumen pribadi berisi masalah yang diselesaikan, peranmu, dan hasil yang terukur tanpa harus langsung mempublikasikannya.",
    costTier: "FREE",
    phase: "IMMEDIATE_2_WEEKS",
    category: "PORTFOLIO_EVIDENCE",
  },
  {
    id: "CA-02",
    targetDimensions: ["C1"],
    title: "Minta umpan balik terstruktur pada proyek berjalan",
    description:
      "Jadwalkan obrolan singkat dengan atasan atau rekan senior untuk memetakan area tanggung jawab yang realistis dipelajari berikutnya.",
    costTier: "FREE",
    phase: "IMMEDIATE_2_WEEKS",
    category: "ROLE_CLARITY",
  },
  {
    id: "CA-03",
    targetDimensions: ["C2"],
    title: "Petakan 1–2 alat atau metode kerja yang paling sering muncul di bidangmu",
    description:
      "Sisihkan 30–60 menit per minggu memakai sumber belajar gratis untuk menjaga pemahaman praktis terhadap perubahan alur kerja.",
    costTier: "FREE",
    phase: "MEDIUM_1_3_MONTHS",
    category: "SKILL_REFRESH",
  },
  {
    id: "CA-04",
    targetDimensions: ["C3"],
    title: "Terjemahkan tugas harian menjadi daftar keahlian lintas-industri",
    description:
      "Pisahkan keahlian spesifik kantor saat ini dari keahlian yang bisa dipakai di organisasi atau sektor lain.",
    costTier: "FREE",
    phase: "MEDIUM_1_3_MONTHS",
    category: "PORTFOLIO_EVIDENCE",
  },
  {
    id: "CA-05",
    targetDimensions: ["C4"],
    title: "Audit ketergantungan pada satu keahlian atau satu sumber penghasilan",
    description:
      "Catat skenario risiko kerja yang mungkin memengaruhi kestabilan, lalu susun opsi penopang berbiaya rendah sesuai kapasitas waktu dan tenaga.",
    costTier: "FREE",
    phase: "MEDIUM_1_3_MONTHS",
    category: "RESILIENCE_BUFFER",
  },
  {
    id: "CA-06",
    targetDimensions: ["C4", "C5"],
    title: "Siapkan dokumen kesiapan transisi (CV terbaru & daftar kontak relevan)",
    description:
      "Perbarui rangkuman pengalaman dan jaga komunikasi profesional berkala agar opsi tetap terbuka bila terjadi perubahan kerja.",
    costTier: "FREE",
    phase: "IMMEDIATE_2_WEEKS",
    category: "TRANSITION_PREP",
  },
  {
    id: "CA-07",
    targetDimensions: ["C5"],
    title: "Pelajari hak, jangka waktu kontrak, dan syarat transisi kerjamu",
    description:
      "Periksa detail perjanjian kerja saat ini agar perencanaan finansial maupun waktu transisi tidak mendadak.",
    costTier: "FREE",
    phase: "IMMEDIATE_2_WEEKS",
    category: "TRANSITION_PREP",
  },
  {
    id: "CA-08",
    targetDimensions: ["C6"],
    title: "Rancang aktivitas produktif pascakarier yang tidak bergantung pada satu format",
    description:
      "Eksplorasi peran pendampingan, pekerjaan paruh waktu, proyek komunitas, atau aktivitas bermakna lain sesuai minat dan kondisi pribadi—tanpa keharusan membuka usaha.",
    costTier: "FREE",
    phase: "LONGER_3_12_MONTHS",
    category: "POST_CAREER_DESIGN",
  },
  {
    id: "CA-09",
    targetDimensions: ["C6"],
    title: "Bedakan kesiapan aktivitas dari kepastian penghasilan pascakarier",
    description:
      "Uji asumsi kebutuhan hidup dan pelajari opsi instrumen sosial/pensiun yang memang tersedia sesuai kemampuan finansial secara bertahap.",
    costTier: "LOW_COST",
    phase: "LONGER_3_12_MONTHS",
    category: "POST_CAREER_DESIGN",
  },
];
