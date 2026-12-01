import type {
  CareerDimensionId,
  CareerOptionKey,
  CareerQuestionSlotDef,
  CareerReliabilityStatus,
  CareerSpecialState,
  LegacyCareerV1DimensionId,
  LegacyCareerV1QuestionDef,
} from "./careerTypes.ts";
import { CAREER_PROVISIONAL_CONFIG } from "./careerProvisionalConfig.ts";

// Current approved architecture version (6 dimensions C1-C6, 24 question slots).
// Note: Approved 24-item Indonesian question texts are pending product-owner input (OD-CC-01).
export const CAREER_QUESTIONNAIRE_VERSION = CAREER_PROVISIONAL_CONFIG.currentQuestionnaireVersion;
export const LEGACY_CAREER_V1_VERSION = CAREER_PROVISIONAL_CONFIG.legacyQuestionnaireVersion;

/** Hanya sesi V1.4 yang aktif. Versi lain (draf lama, placeholder v2) bersifat arsip baca-saja. */
export function isCurrentCareerVersion(version: string): boolean {
  return version === CAREER_QUESTIONNAIRE_VERSION;
}
export function isArchivedCareerVersion(version: string): boolean {
  return !isCurrentCareerVersion(version);
}

export const CAREER_DIMENSIONS: Record<
  CareerDimensionId,
  { id: CareerDimensionId; name: string; indonesianName: string; description: string }
> = {
  C1: {
    id: "C1",
    name: "Career Growth",
    indonesianName: "Pertumbuhan Karier",
    description: "Pengembangan kapabilitas, pengalaman, dan lingkup tanggung jawab dari waktu ke waktu.",
  },
  C2: {
    id: "C2",
    name: "Skill Relevance",
    indonesianName: "Relevansi Keahlian",
    description: "Ketahanan keahlian terhadap perubahan cara kerja, teknologi, dan adaptabilitas.",
  },
  C3: {
    id: "C3",
    name: "Career Mobility",
    indonesianName: "Mobilitas Karier",
    description: "Keterampilan yang dapat dipindahkan dan ketersediaan opsi pekerjaan alternatif.",
  },
  C4: {
    id: "C4",
    name: "Career Resilience",
    indonesianName: "Ketahanan Karier",
    description: "Kesiapan menghadapi pergeseran kerja, dinamika industri, kompetisi, atau risiko pendapatan.",
  },
  C5: {
    id: "C5",
    name: "Career Transition Readiness",
    indonesianName: "Kesiapan Transisi Karier",
    description: "Persiapan praktis sebelum terjadi perubahan besar atau berakhirnya pekerjaan utama.",
  },
  C6: {
    id: "C6",
    name: "Post-Career Readiness",
    indonesianName: "Kesiapan Pascakarier",
    description:
      "Persiapan aktivitas produktif, peran bermakna, dan opsi penyangga hidup setelah karier utama selesai.",
  },
};

export const CAREER_V2_QUESTION_SLOTS: CareerQuestionSlotDef[] = [
  // C1 Career Growth (4 slots)
  {
    id: "CCQ01",
    dimension: "C1",
    constructIntent: "Penguasaan keterampilan praktis dan pembelajaran baru yang terpakai",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "6–12 bulan terakhir",
    applicabilityRule: "REQUIRED_IF_WORKING",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "opening",
  },
  {
    id: "CCQ02",
    dimension: "C1",
    constructIntent: "Peluang mengerjakan tugas menantang untuk memperluas kapabilitas",
    promptText: null,
    responseScaleType: "FREQUENCY",
    referencePeriod: "6–12 bulan terakhir",
    applicabilityRule: "REQUIRED_IF_WORKING",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ03",
    dimension: "C1",
    constructIntent: "Pertumbuhan lingkup tanggung jawab atau kepercayaan kerja",
    promptText: null,
    responseScaleType: "EXPERIENCE",
    referencePeriod: "12 bulan terakhir",
    applicabilityRule: "REQUIRED_IF_WORKING",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "achievement",
  },
  {
    id: "CCQ04",
    dimension: "C1",
    constructIntent: "Ketersediaan dukungan belajar atau pembinaan yang mendukung kemajuan",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "6–12 bulan terakhir",
    applicabilityRule: "REQUIRED_IF_WORKING",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  // C2 Skill Relevance (4 slots)
  {
    id: "CCQ05",
    dimension: "C2",
    constructIntent: "Kesesuaian keahlian saat ini dengan kebutuhan kerja terkini",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ06",
    dimension: "C2",
    constructIntent: "Kebiasaan memperbarui cara kerja atau teknologi pendukung peran",
    promptText: null,
    responseScaleType: "BEHAVIOR",
    referencePeriod: "6–12 bulan terakhir",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ07",
    dimension: "C2",
    constructIntent: "Kemampuan menyesuaikan diri ketika proses atau alat kerja berubah",
    promptText: null,
    responseScaleType: "BEHAVIOR",
    referencePeriod: "12 bulan terakhir",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ08",
    dimension: "C2",
    constructIntent: "Pemahaman atas dampak otomasi/pergeseran tugas terhadap pekerjaan sehari-hari",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "sensitive",
  },
  // C3 Career Mobility (4 slots)
  {
    id: "CCQ09",
    dimension: "C3",
    constructIntent: "Keterpakaian keterampilan utama lintas organisasi atau lintas sektor",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ10",
    dimension: "C3",
    constructIntent: "Ketersediaan rekam jejak atau portofolio kontribusi yang terdokumentasi",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "achievement",
  },
  {
    id: "CCQ11",
    dimension: "C3",
    constructIntent: "Pemetaan alternatif peran atau bidang kerja yang relevan dengan pengalaman",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ12",
    dimension: "C3",
    constructIntent: "Akses informasi atau relasi profesional yang relevan untuk peluang alternatif",
    promptText: null,
    responseScaleType: "EXPERIENCE",
    referencePeriod: "12 bulan terakhir",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  // C4 Career Resilience (4 slots)
  {
    id: "CCQ13",
    dimension: "C4",
    constructIntent: "Kesiapan menghadapi fluktuasi industri, kompetisi, atau restrukturisasi",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "sensitive",
  },
  {
    id: "CCQ14",
    dimension: "C4",
    constructIntent: "Diversifikasi kemampuan atau opsi penopang saat pekerjaan utama terganggu",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ15",
    dimension: "C4",
    constructIntent: "Kebiasaan meninjau sinyal perubahan di industri secara berkala",
    promptText: null,
    responseScaleType: "BEHAVIOR",
    referencePeriod: "12 bulan terakhir",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ16",
    dimension: "C4",
    constructIntent: "Kesiapan menghadapi potensi penurunan permintaan pada spesialisasi saat ini",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "sensitive",
  },
  // C5 Career Transition Readiness (4 slots)
  {
    id: "CCQ17",
    dimension: "C5",
    constructIntent: "Kesiapan dokumen dan ringkasan pencapaian sebelum transisi mendadak",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "transition_preparation",
  },
  {
    id: "CCQ18",
    dimension: "C5",
    constructIntent: "Kejelasan rencana langkah bertahap apabila kontrak atau peran berakhir",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "transition_preparation",
  },
  {
    id: "CCQ19",
    dimension: "C5",
    constructIntent: "Pemahaman batasan waktu, kontrak, dan kesiapan logistik saat berpindah peran",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "transition_preparation",
  },
  {
    id: "CCQ20",
    dimension: "C5",
    constructIntent: "Kesadaran terhadap langkah pemeliharaan pendapatan selama jeda transisi",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Saat ini",
    applicabilityRule: "GENERAL",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "sensitive",
  },
  // C6 Post-Career Readiness (4 slots)
  {
    id: "CCQ21",
    dimension: "C6",
    constructIntent: "Gambaran aktivitas produktif atau peran bermakna setelah karier utama selesai",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Persiapan jangka panjang",
    applicabilityRule: "ALLOW_NOT_THINKING_YET",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ22",
    dimension: "C6",
    constructIntent: "Kesiapan membedakan aktivitas bermakna non-finansial dan aktivitas berpenghasilan",
    promptText: null,
    responseScaleType: "PERCEPTION",
    referencePeriod: "Persiapan jangka panjang",
    applicabilityRule: "ALLOW_NOT_THINKING_YET",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ23",
    dimension: "C6",
    constructIntent: "Eksplorasi realistis terhadap kapabilitas yang dapat dipertahankan jangka panjang",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Persiapan jangka panjang",
    applicabilityRule: "ALLOW_NOT_THINKING_YET",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "reflective",
  },
  {
    id: "CCQ24",
    dimension: "C6",
    constructIntent: "Kesiapan dasar memahami opsi jaminan sosial atau penopang pascakarier tanpa paksaan usaha",
    promptText: null,
    responseScaleType: "READINESS",
    referencePeriod: "Persiapan jangka panjang",
    applicabilityRule: "ALLOW_NOT_THINKING_YET",
    approvalStatus: "PENDING_QUESTION_BANK_APPROVAL",
    questionContext: "closing",
  },
];

export const CAREER_OPTION_VALUES: Record<CareerOptionKey, number> = {
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};

export const CAREER_OPTION_LABELS: Array<{ key: CareerOptionKey; label: string; hint: string }> = [
  { key: "A", label: "Opsi A · Sangat Siap / Terasa", hint: "Anchor draf tertinggi (nilai 4)" },
  { key: "B", label: "Opsi B · Cukup Siap / Terasa", hint: "Anchor draf menengah atas (nilai 3)" },
  { key: "C", label: "Opsi C · Kurang Siap / Terasa", hint: "Anchor draf menengah bawah (nilai 2)" },
  { key: "D", label: "Opsi D · Belum Siap / Tidak Terasa", hint: "Anchor draf terendah (nilai 1)" },
];

export const CAREER_SPECIAL_STATES: Array<{
  state: CareerSpecialState;
  label: string;
  description: string;
}> = [
  { state: "SKIPPED", label: "Lewati Dulu", description: "Tidak dihitung ke skor rata-rata" },
  { state: "DONT_KNOW", label: "Belum Tahu", description: "Belum memiliki gambaran yang pasti" },
  { state: "NOT_RELEVANT", label: "Tidak Relevan", description: "Tidak berlaku pada konteks kerjamu" },
  {
    state: "NOT_THINKING_ABOUT_YET",
    label: "Belum Memikirkan Tahap Ini",
    description: "Wajar bila belum dipikirkan sekarang; dicatat terpisah dan bukan nol",
  },
];

export const CAREER_RELIABILITY_LABELS: Record<CareerReliabilityStatus, string> = {
  DESCRIPTIVE_RESULT: "Hasil Deskriptif",
  QUALIFIED_INTERPRETATION: "Interpretasi Terkualifikasi",
  INSUFFICIENT_EVIDENCE: "Bukti Belum Memadai",
  INVALID_RESULT: "Hasil Tidak Valid",
};

// ============================================================================
// LEGACY ARCHIVE READ-ONLY SUPPORT (career-draft-1.0: 4 dims, 12 questions)
// Retained ONLY to display historical sessions/reports transparently.
// NEVER use for new Career Check sessions.
// ============================================================================
export const LEGACY_CAREER_V1_DIMENSIONS: Record<
  LegacyCareerV1DimensionId,
  { id: LegacyCareerV1DimensionId; name: string; indonesianName: string; description: string }
> = {
  C1: {
    id: "C1",
    name: "Skill & Learning Growth (Legacy v1)",
    indonesianName: "Pertumbuhan Skill & Pembelajaran (Arsip v1)",
    description: "Dimensi draf lama (career-draft-1.0).",
  },
  C2: {
    id: "C2",
    name: "Role & Scope Progression (Legacy v1)",
    indonesianName: "Perkembangan Peran & Tanggung Jawab (Arsip v1)",
    description: "Dimensi draf lama (career-draft-1.0).",
  },
  C3: {
    id: "C3",
    name: "Market Readiness & Adaptability (Legacy v1)",
    indonesianName: "Kesiapan Pasar & Adaptabilitas (Arsip v1)",
    description: "Dimensi draf lama (career-draft-1.0).",
  },
  C4: {
    id: "C4",
    name: "Career Clarity & Direction (Legacy v1)",
    indonesianName: "Kejelasan Arah Karier (Arsip v1)",
    description: "Dimensi draf lama (career-draft-1.0).",
  },
};

export const LEGACY_CAREER_V1_QUESTIONS: LegacyCareerV1QuestionDef[] = [
  {
    id: "CQ1",
    dimension: "C1",
    constructIntent: "Acquisition of new practical skills",
    draftPromptId:
      "Dalam 6 bulan terakhir, apakah pekerjaanmu membantumu menguasai keterampilan baru yang benar-benar terpakai?",
    questionContext: "opening",
  },
  {
    id: "CQ2",
    dimension: "C1",
    constructIntent: "Access to challenging or stretching tasks",
    draftPromptId:
      "Seberapa sering kamu mendapat tugas yang menantang untuk naik level secara kemampuan, bukan sekadar rutinitas berulang?",
    questionContext: "reflective",
  },
  {
    id: "CQ3",
    dimension: "C1",
    constructIntent: "Mentorship, learning budget, or constructive coaching",
    draftPromptId:
      "Apakah di lingkungan kerjamu tersedia dukungan belajar (mentoring, pelatihan, atau diskusi teknis) yang membantu perkembanganmu?",
    questionContext: "transition_preparation",
  },
  {
    id: "CQ4",
    dimension: "C2",
    constructIntent: "Evolution of scope and ownership",
    draftPromptId:
      "Dibanding setahun lalu (atau sejak awal masuk), apakah cakupan tanggung jawab dan kepercayaan yang kamu pegang ikut bertumbuh?",
    questionContext: "achievement",
  },
  {
    id: "CQ5",
    dimension: "C2",
    constructIntent: "Clarity of promotion or role progression criteria",
    draftPromptId:
      "Seberapa jelas kriteria atau langkah yang perlu kamu capai jika ingin naik peran atau tanggung jawab di tempat kerjamu saat ini?",
    questionContext: "sensitive",
  },
  {
    id: "CQ6",
    dimension: "C2",
    constructIntent: "Visibility of work impact",
    draftPromptId:
      "Apakah hasil kerjamu memberi dampak yang terlihat pada proyek, tim, atau tujuan bisnis sehingga layak jadi rekam jejak karier?",
    questionContext: "transition_preparation",
  },
  {
    id: "CQ7",
    dimension: "C3",
    constructIntent: "Transferability of current experience",
    draftPromptId:
      "Seberapa relevan pengalaman dan keahlian yang kamu bangun saat ini jika suatu hari kamu melamar ke peran serupa di industri lain?",
    questionContext: "reflective",
  },
  {
    id: "CQ8",
    dimension: "C3",
    constructIntent: "Portfolio or evidence readiness",
    draftPromptId:
      "Apakah kamu sudah memiliki catatan pencapaian atau portofolio hasil kerja yang siap ditunjukkan bila ada peluang baru?",
    questionContext: "reflective",
  },
  {
    id: "CQ9",
    dimension: "C3",
    constructIntent: "Adaptability to industry changes",
    draftPromptId:
      "Seberapa siap kamu beradaptasi dengan perubahan alat kerja, teknologi, atau kebutuhan pasar di bidangmu saat ini?",
    questionContext: "transition_preparation",
  },
  {
    id: "CQ10",
    dimension: "C4",
    constructIntent: "Clarity of 1-2 year career target",
    draftPromptId:
      "Seberapa jelas gambaranmu tentang peran atau jalur karier yang ingin kamu tuju dalam 1–2 tahun ke depan?",
    questionContext: "reflective",
  },
  {
    id: "CQ11",
    dimension: "C4",
    constructIntent: "Alignment between current role and target direction",
    draftPromptId:
      "Apakah pekerjaan yang kamu jalani sekarang terasa mendekatkanmu ke arah karier yang kamu inginkan tersebut?",
    questionContext: "sensitive",
  },
  {
    id: "CQ12",
    dimension: "C4",
    constructIntent: "Confidence in making intentional career decisions",
    draftPromptId:
      "Apakah kamu merasa punya kendali dan informasi yang cukup untuk mengambil langkah karier berikutnya secara sadar?",
    questionContext: "closing",
  },
];
