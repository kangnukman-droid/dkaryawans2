import type {
  CareerScoringOutput,
  PostCareerReadinessOutput,
} from "../../shared/careerTypes.ts";

export const CAREER_POST_CAREER_VERSION = "2.0.0";

export function runPostCareerEngine(params: {
  scoring: CareerScoringOutput;
  blocked: boolean;
}): PostCareerReadinessOutput {
  const { scoring, blocked } = params;

  const baseConsiderations = [
    "Opsi non-usaha: peran pendampingan/mentoring, konsultasi berbasis jam, pengajar paruh waktu, atau kontribusi komunitas tanpa harus membuka usaha.",
    "Pemisahan tujuan: aktivitas bermakna untuk kesehatan mental/sosial dapat dipisah dari aktivitas yang ditujukan untuk menambah pemasukan.",
    "Kesiapan pascakarier tidak ditentukan oleh batas usia tetap, melainkan oleh kejelasan pilihan aktivitas dan kapasitas finansial/sosial masing-masing individu.",
  ];

  if (blocked) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      ageBasedRuleUsed: false,
      nonBusinessOptionsIncluded: true,
      incomeGuaranteeClaimed: false,
      summary:
        "Refleksi kesiapan pascakarier (C6) belum dapat dievaluasi karena sesi belum lolos validasi.",
      considerations: baseConsiderations,
      limitations: [
        "Hasil pascakarier menunggu pengiriman sesi yang valid.",
      ],
    };
  }

  const c6 = scoring.dimensions.find((d) => d.dimension === "C6");
  if (!c6) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      ageBasedRuleUsed: false,
      nonBusinessOptionsIncluded: true,
      incomeGuaranteeClaimed: false,
      summary:
        "Dimensi Kesiapan Pascakarier (C6) tidak termasuk pada struktur instrumen arsip lama.",
      considerations: baseConsiderations,
      limitations: [
        "Instrumen versi arsip belum memisahkan dimensi Kesiapan Pascakarier (C6).",
      ],
    };
  }

  if (c6.meanScore === null) {
    if (c6.specialStateCounts.NOT_THINKING_ABOUT_YET > 0) {
      return {
        status: "NOT_YET_CONSIDERED",
        ageBasedRuleUsed: false,
        nonBusinessOptionsIncluded: true,
        incomeGuaranteeClaimed: false,
        summary:
          "Kamu menandai bahwa tahap pascakarier belum menjadi fokus pikiran saat ini. Status ini dicatat apa adanya tanpa dihitung sebagai skor nol.",
        considerations: baseConsiderations,
        limitations: [
          "Pilihan 'Belum Memikirkan Tahap Ini' diperlakukan sebagai konteks wajar, bukan kekurangan skor.",
        ],
      };
    }

    return {
      status: "INSUFFICIENT_EVIDENCE",
      ageBasedRuleUsed: false,
      nonBusinessOptionsIncluded: true,
      incomeGuaranteeClaimed: false,
      summary:
        "Dimensi Kesiapan Pascakarier (C6) belum memiliki cukup respons numerik untuk diringkas.",
      considerations: baseConsiderations,
      limitations: [
        "Dimensi C6 berstatus NOT_SCORABLE pada sesi ini.",
      ],
    };
  }

  const summary =
    c6.meanScore >= 3.0
      ? `Rata-rata deskriptif Kesiapan Pascakarier (C6) sebesar ${c6.meanScore.toFixed(2)}/4.00 menunjukkan kamu sudah mulai memikirkan opsi peran produktif dan penyangga jangka panjang secara realistis.`
      : c6.meanScore >= 2.25
        ? `Rata-rata deskriptif Kesiapan Pascakarier (C6) sebesar ${c6.meanScore.toFixed(2)}/4.00 menunjukkan gambaran pascakarier masih berada pada tahap eksplorasi awal.`
        : `Rata-rata deskriptif Kesiapan Pascakarier (C6) sebesar ${c6.meanScore.toFixed(2)}/4.00 menunjukkan area pascakarier belum banyak dipetakan saat ini—dan itu wajar untuk dieksplorasi bertahap tanpa tekanan.`;

  return {
    status: "DESCRIPTIVE",
    ageBasedRuleUsed: false,
    nonBusinessOptionsIncluded: true,
    incomeGuaranteeClaimed: false,
    summary,
    considerations: baseConsiderations,
    limitations: [
      "Ringkasan C6 bukan nasihat keuangan berizin dan tidak menjamin kecukupan pendapatan masa depan.",
    ],
  };
}
