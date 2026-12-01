import { CAREER_PROVISIONAL_CONFIG } from "../../shared/careerProvisionalConfig.ts";
import type {
  ExternalCareerEvidenceRecord,
  FutureCareerOutlookOutput,
} from "../../shared/careerTypes.ts";

export const CAREER_FUTURE_OUTLOOK_VERSION = "2.0.0";

function parseDateSafe(input: string): Date | null {
  if (!input) return null;
  const normalized = /^\d{4}-\d{2}$/.test(input.trim())
    ? `${input.trim()}-01T00:00:00.000Z`
    : /^\d{4}$/.test(input.trim())
      ? `${input.trim()}-01-01T00:00:00.000Z`
      : input.trim();
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isRecordStale(
  record: ExternalCareerEvidenceRecord,
  referenceDate: Date
): boolean {
  const maxAgeDays =
    record.staleAfterDays ?? CAREER_PROVISIONAL_CONFIG.externalFreshnessMaxAgeDays;
  const dateCandidate = parseDateSafe(record.accessDate) ?? parseDateSafe(record.dataPeriod);
  if (!dateCandidate) return true;
  const ageDays = (referenceDate.getTime() - dateCandidate.getTime()) / (1000 * 60 * 60 * 24);
  return ageDays > maxAgeDays;
}

export function runFutureOutlookEngine(params: {
  externalEvidenceCatalog?: ExternalCareerEvidenceRecord[];
  referenceDate?: Date;
}): FutureCareerOutlookOutput {
  const catalog = params.externalEvidenceCatalog ?? [];
  const referenceDate = params.referenceDate ?? new Date();

  const hasConfiguredData =
    catalog.length > 0 &&
    (CAREER_PROVISIONAL_CONFIG.externalOutlookDataConfigured ||
      params.externalEvidenceCatalog !== undefined);

  if (!hasConfiguredData) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      staleDetected: false,
      historicalDataSummary:
        "Belum ada sumber data historis pasar kerja atau statistik okupasi terverifikasi yang terhubung di sistem (OD-CC-02).",
      currentMarketConditionSummary:
        "Kondisi pasar kerja saat ini untuk peran/industrimu tidak dapat disimpulkan karena katalog bukti eksternal belum tersedia.",
      scenarioOutlook: {
        horizonSupported: false,
        horizonLabel: null,
        summary:
          "Proyeksi jangka pendek, menengah, atau panjang (termasuk dampak teknologi/otomasi) sengaja tidak diterbitkan untuk mencegah prakiraan pasar kerja fiktif.",
      },
      evidenceSources: [],
      limitations: [
        "Sumber data pasar kerja eksternal (Sakernas/BPS, publikasi ketenagakerjaan terverifikasi, atau taksonomi tugas) belum dikonfigurasi.",
        "Sistem melarang pembuatan angka pertumbuhan lapangan kerja, tren AI, atau proyeksi industri tanpa sumber bertanggal dan atribusi penerbit.",
      ],
    };
  }

  const staleRecords = catalog.filter((rec) => isRecordStale(rec, referenceDate));
  const staleDetected = staleRecords.length > 0;
  const freshRecords = catalog.filter((rec) => !isRecordStale(rec, referenceDate));
  const activeRecords = freshRecords.length > 0 ? freshRecords : catalog;

  const historicalSnippets = activeRecords
    .map(
      (r) =>
        `${r.sourceName} (${r.publisher}, periode ${r.dataPeriod}, ${r.geography}): ${r.signals?.demandOutlook ?? "cakupan " + r.occupationMapping}`
    )
    .slice(0, 3);

  const marketSnippets = activeRecords
    .map((r) =>
      [r.signals?.marketCompetition, r.signals?.skillEvolution, r.signals?.taskDisruption]
        .filter(Boolean)
        .join("; ")
    )
    .filter(Boolean)
    .slice(0, 3);

  const limitations: string[] = activeRecords.map(
    (r) => `${r.sourceName}: ${r.methodologyAndLimitations}`
  );
  if (staleDetected) {
    limitations.unshift(
      `${staleRecords.length} sumber bukti eksternal melewati ambang kesegaran data (${CAREER_PROVISIONAL_CONFIG.externalFreshnessMaxAgeDays} hari) dan perlu pembaruan.`
    );
  }

  const horizonSupported =
    !staleDetected &&
    activeRecords.some((r) => Boolean(r.signals?.demandOutlook || r.signals?.careerLongevity));

  return {
    status: freshRecords.length > 0 ? "EVIDENCE_AVAILABLE" : "INSUFFICIENT_EVIDENCE",
    staleDetected,
    historicalDataSummary:
      historicalSnippets.join(" | ") ||
      "Catatan historis tersedia terbatas sesuai cakupan sumber terlampir.",
    currentMarketConditionSummary:
      marketSnippets.join(" | ") ||
      "Sinyal kondisi pasar terkini bersifat deskriptif pada kelompok pekerjaan referensi.",
    scenarioOutlook: {
      horizonSupported,
      horizonLabel: horizonSupported ? "Skenario Indikatif Berbasis Sumber" : null,
      summary: staleDetected
        ? "Sebagian data eksternal telah kedaluwarsa sehingga skenario prospek ditahan sampai sumber diperbarui."
        : horizonSupported
          ? "Skenario dihitung secara deskriptif mengikuti batasan metodologi sumber terlampir—bukan ramalan pasti untuk satu individu."
          : "Sumber terlampir belum memadai untuk menyusun horizon skenario ke depan.",
    },
    evidenceSources: catalog,
    limitations,
  };
}
