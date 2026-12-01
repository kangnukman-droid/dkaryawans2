import type {
  CareerResilienceOutput,
  CareerScoringOutput,
} from "../../shared/careerTypes.ts";

export const CAREER_RESILIENCE_VERSION = "2.0.0";

const STANDARD_ASSUMPTIONS_AVOIDED = [
  "Keahlian tinggi tidak otomatis menjamin kestabilan penghasilan apabila permintaan pasar bergeser.",
  "Aktivitas sampingan atau keahlian kedua tidak otomatis membentuk ketahanan penuh tanpa kesiapan transisi.",
  "Relasi profesional membantu akses informasi, namun tidak otomatis menjamin penempatan kerja baru.",
];

export function runCareerResilienceEngine(params: {
  scoring: CareerScoringOutput;
  blocked: boolean;
}): CareerResilienceOutput {
  const { scoring, blocked } = params;

  if (blocked) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      summary:
        "Penilaian ketahanan karier belum dapat disimpulkan karena pengajuan asesmen belum tervalidasi lengkap.",
      preparednessSignals: [],
      assumptionsAvoided: STANDARD_ASSUMPTIONS_AVOIDED,
      limitations: [
        "Hasil ketahanan karier membutuhkan respons yang lolos validasi dan tidak diblokir.",
      ],
    };
  }

  const c4 = scoring.dimensions.find((d) => d.dimension === "C4");
  const c5 = scoring.dimensions.find((d) => d.dimension === "C5");

  const c4Score = c4?.meanScore ?? null;
  const c5Score = c5?.meanScore ?? null;

  if (c4Score === null && c5Score === null) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      summary:
        "Dimensi Ketahanan Karier (C4) dan Kesiapan Transisi (C5) belum memiliki respons numerik yang cukup untuk dievaluasi.",
      preparednessSignals: [],
      assumptionsAvoided: STANDARD_ASSUMPTIONS_AVOIDED,
      limitations: [
        "Dimensi C4 dan C5 berstatus NOT_SCORABLE pada sesi ini.",
      ],
    };
  }

  const preparednessSignals: string[] = [];
  if (c4Score !== null) {
    preparednessSignals.push(
      `Ketahanan Karier (C4) mencatat rata-rata deskriptif ${c4Score.toFixed(2)}/4.00 (${c4?.eligibleNumericCount ?? 0}/${c4?.activeQuestions ?? 4} item).`
    );
  }
  if (c5Score !== null) {
    preparednessSignals.push(
      `Kesiapan Transisi Karier (C5) mencatat rata-rata deskriptif ${c5Score.toFixed(2)}/4.00 (${c5?.eligibleNumericCount ?? 0}/${c5?.activeQuestions ?? 4} item).`
    );
  }

  const combined = [c4Score, c5Score].filter((v): v is number => v !== null);
  const avg = combined.reduce((a, b) => a + b, 0) / combined.length;

  const summary =
    avg >= 3.0
      ? "Secara deskriptif, kesiapan menghadapi dinamika industri dan persiapan transisi praktis menunjukkan fondasi awal yang relatif terjaga."
      : avg >= 2.25
        ? "Secara deskriptif, ketahanan dan kesiapan transisi berada di tingkat menengah—ada kesadaran risiko, tetapi persiapan langkah praktis masih bisa diperkuat."
        : "Secara deskriptif, area ketahanan terhadap perubahan kerja dan kesiapan dokumen/rencana transisi masih rentan jika terjadi perubahan mendadak.";

  const limitations: string[] = [
    "Evaluasi ketahanan karier ini mengukur kesiapan pribadi yang kamu laporkan, bukan perlindungan hukum atau finansial formal.",
  ];
  if (c4Score === null || c5Score === null) {
    limitations.push(
      "Salah satu dimensi pendukung ketahanan (C4 atau C5) berstatus NOT_SCORABLE sehingga gambaran bersifat parsial."
    );
  }

  return {
    status: "DESCRIPTIVE",
    summary,
    preparednessSignals,
    assumptionsAvoided: STANDARD_ASSUMPTIONS_AVOIDED,
    limitations,
  };
}
