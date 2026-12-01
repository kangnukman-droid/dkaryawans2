import { CAREER_ACTION_LIBRARY } from "../../shared/careerProvisionalConfig.ts";
import type {
  CareerActionRecommendation,
  CareerDimensionScore,
  CareerScoringOutput,
  PostCareerReadinessOutput,
} from "../../shared/careerTypes.ts";

export const CAREER_ACTION_SELECTOR_VERSION = "2.0.0";

const FORBIDDEN_DIRECTIVE_PATTERN =
  /\b(resign|change profession|ganti profesi|open a school|buka sekolah|start a business|wajib buka usaha)\b/i;

export function runCareerActionSelector(params: {
  scoring: CareerScoringOutput;
  postCareer: PostCareerReadinessOutput;
  blocked: boolean;
}): CareerActionRecommendation[] {
  const { scoring, postCareer, blocked } = params;

  const scorableSorted: CareerDimensionScore[] = scoring.dimensions
    .filter((d) => d.meanScore !== null)
    .sort((a, b) => (a.meanScore ?? 0) - (b.meanScore ?? 0));

  const selected: CareerActionRecommendation[] = [];
  const usedIds = new Set<string>();

  const pushCatalogItem = (itemId: string, groundedReason: string) => {
    if (usedIds.has(itemId) || selected.length >= 4) return;
    const item = CAREER_ACTION_LIBRARY.find((entry) => entry.id === itemId);
    if (!item) return;

    const candidateText = `${item.title} ${item.description}`;
    if (FORBIDDEN_DIRECTIVE_PATTERN.test(candidateText)) {
      return;
    }

    usedIds.add(item.id);
    selected.push({
      id: item.id,
      title: item.title,
      description: item.description,
      targetDimensions: item.targetDimensions,
      costTier: item.costTier,
      phase: item.phase,
      groundedReason,
    });
  };

  if (blocked || scorableSorted.length === 0) {
    pushCatalogItem(
      "CA-01",
      "Langkah aman berbiaya nol sambil menunggu kelengkapan data atau persetujuan bank soal."
    );
    pushCatalogItem(
      "CA-06",
      "Menjaga kesiapan dokumen inti dapat dilakukan bertahap tanpa keputusan karier ekstrem."
    );
    return selected;
  }

  for (const dim of scorableSorted.slice(0, 3)) {
    const match = CAREER_ACTION_LIBRARY.find(
      (item) =>
        item.targetDimensions.includes(dim.dimension) && !usedIds.has(item.id)
    );
    if (match) {
      pushCatalogItem(
        match.id,
        `Dipilih karena dimensi ${dim.indonesianName} (${dim.dimension}) mencatat skor deskriptif ${dim.meanScore?.toFixed(2)}/4.00.`
      );
    }
  }

  if (postCareer.status === "DESCRIPTIVE" && selected.length < 4) {
    pushCatalogItem(
      "CA-08",
      "Menyediakan opsi aktivitas pascakarier yang fleksibel termasuk jalur non-usaha."
    );
  }

  if (selected.length < 2) {
    pushCatalogItem(
      "CA-01",
      "Dokumentasi kontribusi kerja relevan untuk memperkuat mobilitas dan kejelasan karier."
    );
    pushCatalogItem(
      "CA-06",
      "Persiapan transisi dasar menjaga opsi tetap terbuka dengan biaya rendah."
    );
  }

  return selected;
}
