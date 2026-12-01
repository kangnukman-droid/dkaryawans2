import type {
  CandidatePatternDef,
  WorkplaceDimensionId,
  WorkplaceOptionKey,
  WorkplaceQuestionDef,
  WorkplaceReliabilityStatus,
  WorkplaceSpecialState,
} from "./workplaceTypes.ts";

export const WORKPLACE_QUESTIONNAIRE_VERSION = "draft-1.0";

export const WORKPLACE_DIMENSIONS: Record<
  WorkplaceDimensionId,
  { id: WorkplaceDimensionId; name: string; indonesianName: string; description: string }
> = {
  W1: {
    id: "W1",
    name: "Workload",
    indonesianName: "Beban Kerja",
    description: "Volume pekerjaan, realisme tenggat waktu, kejelasan prioritas, dan ketersediaan alat kerja.",
  },
  W2: {
    id: "W2",
    name: "Leadership",
    indonesianName: "Kualitas Kepemimpinan",
    description: "Kejelasan arahan atasan, konsistensi keputusan, keterbukaan komunikasi, dan dukungan saat menghadapi kendala.",
  },
  W3: {
    id: "W3",
    name: "Fairness",
    indonesianName: "Keadilan",
    description: "Pembagian kerja, transparansi keputusan, konsistensi aturan, dan keadilan peluang berkembang.",
  },
  W4: {
    id: "W4",
    name: "Recognition",
    indonesianName: "Penghargaan Kontribusi",
    description: "Apresiasi hasil kerja, kejelasan umpan balik, pengakuan usaha ekstra, dan kredit atas kontribusi.",
  },
  W5: {
    id: "W5",
    name: "Work-Life Balance",
    indonesianName: "Keseimbangan Kehidupan",
    description: "Keterkelolaan jam kerja, kecukupan waktu istirahat, batas waktu kerja–pribadi, dan dampak ke kehidupan pribadi.",
  },
  W6: {
    id: "W6",
    name: "Psychological Safety",
    indonesianName: "Rasa Aman Psikologis",
    description: "Kenyamanan menyampaikan perbedaan pendapat, mengakui kesalahan, bertanya, dan mengangkat masalah kerja.",
  },
};

// Draft option anchors (OD-WC-02: exact final scale anchors await approval; labeled neutrally without inventing unapproved agreement/frequency claims)
export const WORKPLACE_OPTION_VALUES: Record<WorkplaceOptionKey, number> = {
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};

export const WORKPLACE_OPTION_LABELS: Array<{
  key: WorkplaceOptionKey;
  label: string;
  hint: string;
}> = [
  { key: "A", label: "Opsi A · Paling Sesuai / Positif", hint: "Draf anchor tertinggi (nilai mentah 4)" },
  { key: "B", label: "Opsi B · Cukup Sesuai", hint: "Draf anchor menengah atas (nilai mentah 3)" },
  { key: "C", label: "Opsi C · Kurang Sesuai", hint: "Draf anchor menengah bawah (nilai mentah 2)" },
  { key: "D", label: "Opsi D · Tidak Sesuai / Negatif", hint: "Draf anchor terendah (nilai mentah 1)" },
];

export const WORKPLACE_SPECIAL_STATE_LABELS: Record<
  WorkplaceSpecialState,
  { label: string; description: string }
> = {
  SKIPPED: {
    label: "Lewati Dulu",
    description: "Tidak dihitung sebagai skor nol; dikeluarkan dari pembagi rata-rata.",
  },
  NOT_EXPERIENCED: {
    label: "Belum Mengalami",
    description: "Situasi ini tidak kamu alami dalam 3 bulan terakhir.",
  },
  DONT_KNOW: {
    label: "Tidak Tahu",
    description: "Belum memiliki informasi yang cukup untuk menilai.",
  },
  NOT_RELEVANT: {
    label: "Tidak Relevan",
    description: "Tidak berlaku pada peran atau model kerjamu.",
  },
  MISSING: {
    label: "Belum Dijawab",
    description: "Belum ada respons tersimpan.",
  },
  INVALID: {
    label: "Tidak Valid",
    description: "Respons tidak sesuai format yang diizinkan.",
  },
};

// 24 Draft Questions preserving exact IDs Q1-Q24 and construct intent from Master Build Pack V1.0
export const WORKPLACE_QUESTIONS: WorkplaceQuestionDef[] = [
  // W1: Workload
  {
    id: "Q1",
    dimension: "W1",
    constructIntent: "Volume of work experienced",
    draftPromptId: "Selama 3 bulan terakhir, bagaimana kamu menggambarkan volume beban kerja harian yang kamu jalani?",
    auditNote: "Draft (OD-WC-01)",
    polarity: "POSITIVE",
    questionContext: "opening",
    transitionLine: "Oke, tercatat. Kita lihat juga soal tenggat waktunya ya.",
  },
  {
    id: "Q2",
    dimension: "W1",
    constructIntent: "Realism of deadlines",
    draftPromptId: "Selama 3 bulan terakhir, sejauh mana tenggat waktu (deadline) yang diberikan terasa realistis untuk diselesaikan?",
    auditNote: "Draft; final wording review",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q3",
    dimension: "W1",
    constructIntent: "Clarity of work priorities",
    draftPromptId: "Selama 3 bulan terakhir, seberapa jelas prioritas mana yang harus kamu kerjakan lebih dulu saat tugas menumpuk?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q4",
    dimension: "W1",
    constructIntent: "Availability of tools, information, and resources needed to work",
    draftPromptId: "Selama 3 bulan terakhir, apakah alat kerja, akses informasi, dan sumber daya yang kamu butuhkan tersedia memadai?",
    auditNote: "Revised to distinguish resources from managerial support",
    polarity: "POSITIVE",
    questionContext: "transition_preparation",
    transitionLine: "Makasih sudah berbagi soal beban kerja. Sekarang kita bahas soal kepemimpinan ya.",
  },

  // W2: Leadership
  {
    id: "Q5",
    dimension: "W2",
    constructIntent: "Clarity of direction from manager",
    draftPromptId: "Selama 3 bulan terakhir, seberapa jelas arahan kerja yang kamu terima dari atasan langsungmu?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q6",
    dimension: "W2",
    constructIntent: "Consistency of managerial decisions",
    draftPromptId: "Selama 3 bulan terakhir, apakah keputusan dari atasanmu terasa konsisten dari waktu ke waktu?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q7",
    dimension: "W2",
    constructIntent: "Openness of leadership communication",
    draftPromptId: "Selama 3 bulan terakhir, seberapa terbuka komunikasi atasan atau pimpinan terkait hal penting di tim?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q8",
    dimension: "W2",
    constructIntent: "Support received when facing work difficulties",
    draftPromptId: "Selama 3 bulan terakhir, ketika kamu menghadapi hambatan kerja, apakah kamu mendapat dukungan yang membantu dari atasan?",
    auditNote: "Draft; final wording review",
    polarity: "POSITIVE",
    questionContext: "sensitive",
    transitionLine: "Oke, aku paham. Lanjut ke aspek keadilan dan transparansi di tempat kerja, ya.",
  },

  // W3: Fairness
  {
    id: "Q9",
    dimension: "W3",
    constructIntent: "Fairness of work allocation",
    draftPromptId: "Selama 3 bulan terakhir, apakah pembagian beban tugas di timmu terasa adil dan proporsional?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "sensitive",
  },
  {
    id: "Q10",
    dimension: "W3",
    constructIntent: "Openness and transparency of decisions affecting work",
    draftPromptId: "Selama 3 bulan terakhir, apakah keputusan yang memengaruhi pekerjaanmu disampaikan dengan cukup transparan?",
    auditNote: "Revised to distinguish decision transparency from work allocation",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q11",
    dimension: "W3",
    constructIntent: "Consistency in applying workplace rules",
    draftPromptId: "Selama 3 bulan terakhir, apakah aturan kerja diterapkan secara konsisten untuk semua anggota tim?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q12",
    dimension: "W3",
    constructIntent: "Fairness of development opportunities",
    draftPromptId: "Selama 3 bulan terakhir, apakah kamu melihat peluang belajar atau berkembang diberikan secara adil?",
    auditNote: "Draft; final wording review",
    polarity: "POSITIVE",
    questionContext: "transition_preparation",
    transitionLine: "Sip. Berikutnya kita bahas tentang bagaimana kontribusimu dihargai.",
  },

  // W4: Recognition
  {
    id: "Q13",
    dimension: "W4",
    constructIntent: "Recognition of work results",
    draftPromptId: "Selama 3 bulan terakhir, apakah hasil kerjamu mendapat pengakuan atau apresiasi yang semestinya?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "achievement",
  },
  {
    id: "Q14",
    dimension: "W4",
    constructIntent: "Usefulness and clarity of feedback",
    draftPromptId: "Selama 3 bulan terakhir, apakah umpan balik (feedback) yang kamu terima cukup jelas dan berguna untuk pekerjaanmu?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q15",
    dimension: "W4",
    constructIntent: "Recognition of extra effort",
    draftPromptId: "Selama 3 bulan terakhir, ketika kamu memberi usaha ekstra di luar rutinitas, apakah usaha tersebut diperhatikan?",
    auditNote: "Revised to distinguish effort from output recognition",
    polarity: "POSITIVE",
    questionContext: "achievement",
  },
  {
    id: "Q16",
    dimension: "W4",
    constructIntent: "Recognition/credit for one's contribution",
    draftPromptId: "Selama 3 bulan terakhir, apakah kontribusi dan ide yang kamu sampaikan diakui sebagai hasil kerjamu?",
    auditNote: "Draft; final wording review",
    polarity: "POSITIVE",
    questionContext: "transition_preparation",
    transitionLine: "Terima kasih sudah terbuka. Sekarang kita cek keseimbangan waktu kerja dan istirahatmu.",
  },

  // W5: Work-Life Balance
  {
    id: "Q17",
    dimension: "W5",
    constructIntent: "Manageability of working hours",
    draftPromptId: "Selama 3 bulan terakhir, apakah jam kerjamu masih terasa terkendali dan sesuai kesepakatan?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q18",
    dimension: "W5",
    constructIntent: "Adequacy of rest time",
    draftPromptId: "Selama 3 bulan terakhir, apakah kamu punya waktu istirahat dan pemulihan energi yang cukup di luar jam kerja?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "sensitive",
  },
  {
    id: "Q19",
    dimension: "W5",
    constructIntent: "Boundaries between work time and personal time",
    draftPromptId: "Selama 3 bulan terakhir, seberapa terjaga batas antara waktu kerja dan waktu pribadimu?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "sensitive",
  },
  {
    id: "Q20",
    dimension: "W5",
    constructIntent: "Impact of work on personal life",
    draftPromptId: "Selama 3 bulan terakhir, bagaimana kondisi pekerjaanmu memengaruhi kualitas kehidupan pribadimu sehari-hari?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "transition_preparation",
    transitionLine: "Satu bagian lagi ya—kita bahas soal rasa aman dalam berkomunikasi di tempat kerja.",
  },

  // W6: Psychological Safety
  {
    id: "Q21",
    dimension: "W6",
    constructIntent: "Comfort expressing a different opinion",
    draftPromptId: "Selama 3 bulan terakhir, seberapa nyaman kamu menyampaikan pendapat yang berbeda dalam diskusi kerja?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "sensitive",
  },
  {
    id: "Q22",
    dimension: "W6",
    constructIntent: "Comfort admitting a mistake",
    draftPromptId: "Selama 3 bulan terakhir, apakah kamu merasa aman mengakui kesalahan kerja agar bisa segera diperbaiki bersama?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "sensitive",
  },
  {
    id: "Q23",
    dimension: "W6",
    constructIntent: "Comfort asking questions",
    draftPromptId: "Selama 3 bulan terakhir, seberapa nyaman kamu bertanya saat ada hal atau instruksi yang belum jelas?",
    auditNote: "Draft",
    polarity: "POSITIVE",
    questionContext: "reflective",
  },
  {
    id: "Q24",
    dimension: "W6",
    constructIntent: "Comfort raising a workplace problem",
    draftPromptId: "Selama 3 bulan terakhir, apakah kamu merasa cukup aman untuk mengangkat masalah kerja yang perlu dibenahi?",
    auditNote: "Revised to distinguish raising problems from expressing differing opinions",
    polarity: "POSITIVE",
    questionContext: "closing",
  },
];

// Candidate Pattern Library — ALL DISABLED until thresholds & overlap rules are approved (OD-WC-07, OD-WC-08)
export const WORKPLACE_CANDIDATE_PATTERNS: CandidatePatternDef[] = [
  { id: "P01", name: "The Supported Striver", dimensionCombination: "Workload negative + Leadership positive", supportingDimensions: ["W1", "W2"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P02", name: "The Overloaded Worker", dimensionCombination: "Workload negative + Work-Life Balance negative", supportingDimensions: ["W1", "W5"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P03", name: "The Invisible Contributor", dimensionCombination: "Workload negative + Recognition negative", supportingDimensions: ["W1", "W4"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P04", name: "The Silent Workplace", dimensionCombination: "Leadership negative + Psychological Safety negative", supportingDimensions: ["W2", "W6"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P05", name: "The Unrecognized Effort", dimensionCombination: "Recognition negative + Fairness negative", supportingDimensions: ["W4", "W3"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P06", name: "The Fair but Demanding Workplace", dimensionCombination: "Workload negative + Fairness positive", supportingDimensions: ["W1", "W3"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P07", name: "The Appreciated but Exhausted", dimensionCombination: "Recognition positive + Work-Life Balance negative", supportingDimensions: ["W4", "W5"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P08", name: "The Voice Without Influence", dimensionCombination: "Psychological Safety positive + Fairness negative", supportingDimensions: ["W6", "W3"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P09", name: "The Supported but Unrecognized", dimensionCombination: "Leadership positive + Recognition negative", supportingDimensions: ["W2", "W4"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
  { id: "P10", name: "The Unbalanced Leadership Experience", dimensionCombination: "Leadership, Fairness, and Psychological Safety all negative", supportingDimensions: ["W2", "W3", "W6"], enabled: false, approvalStatus: "CANDIDATE_UNVALIDATED" },
];

export const WORKPLACE_RELIABILITY_LABELS: Record<WorkplaceReliabilityStatus, string> = {
  DESCRIPTIVE_RESULT: "Hasil Deskriptif",
  QUALIFIED_INTERPRETATION: "Interpretasi Terkualifikasi",
  INSUFFICIENT_EVIDENCE: "Bukti Belum Memadai",
  INVALID_RESULT: "Hasil Tidak Valid",
};

export const WORKPLACE_OPEN_DECISIONS = [
  { id: "OD-WC-01", topic: "Redaksi final 24 pertanyaan", status: "Menggunakan draft construct intent" },
  { id: "OD-WC-02", topic: "Label skala jawaban A–D final", status: "Menggunakan anchor draft netral (4..1)" },
  { id: "OD-WC-03", topic: "Minimum jawaban numerik per dimensi", status: "Konfigurasi provisional terpisah" },
  { id: "OD-WC-05", topic: "Pita interpretasi skor dimensi", status: "Tidak membuat label band normatif" },
  { id: "OD-WC-06", topic: "Overall score gabungan", status: "Dinonaktifkan (default tanpa overall score)" },
  { id: "OD-WC-07/08", topic: "Aturan pemicu & overlap Pattern P01–P10", status: "Seluruh candidate pattern dinonaktifkan" },
  { id: "OD-WC-09", topic: "Validasi psikometrik empiris", status: "Belum tervalidasi (R4 = NOT_ESTABLISHED)" },
] as const;
