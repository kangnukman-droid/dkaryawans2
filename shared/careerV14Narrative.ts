// Career Check V1.4 — Narrative Engine berbasis template deterministik (Phase 4G Draft V2 §9–§11).
// Bukan AI. Basis: Narrative Golden File (4G-V2-G1). Teks selain copy status (§10) dan kutipan butir
// adalah usulan kerja owner O-1 yang dijadikan keputusan kerja; ubah di sini bersama golden file.
import { V14_DIMENSIONS, V14_ITEM_TEXTS, type V14DimensionCode } from "./careerV14Instrument.ts";
import type { V14DimensionResult, V14EngineResult, V14Status } from "./careerV14Engine.ts";

export const STATUS_COPY: Record<V14Status, string> = {
  DOMINAN_MENGGAMBARKAN:
    "Jawabanmu cenderung menggambarkan area ini dalam pengalaman kerja yang kamu jadikan acuan.",
  DOMINAN_KURANG_MENGGAMBARKAN:
    "Jawabanmu cenderung menunjukkan area ini belum banyak terasa dalam pengalaman kerja yang kamu jadikan acuan.",
  CAMPURAN: "Jawabanmu menunjukkan pola yang beragam pada area ini.",
  BELUM_CUKUP_GAMBARAN: "Jawaban yang tersedia belum cukup untuk membaca kecenderungan area ini.",
};

const BASIS = {
  4: "Dasar pembacaan: semua pernyataan pada area ini.",
  3: "Dasar pembacaan: pernyataan yang kamu isi pada area ini. Karena sebagian belum terisi, bacaan ini lebih terbatas.",
} as const;

const FRAME = {
  DOM_PLUS: "Pernyataan yang terasa menggambarkan kondisimu, antara lain: ",
  DOM_MINUS: "Pernyataan yang belum banyak terasa dalam kondisimu, antara lain: ",
  MINOR_PLUS: "Pengalamanmu tidak sepenuhnya seragam: {q} belum terasa menggambarkan kondisimu.",
  MINOR_MINUS: "Pengalamanmu tidak sepenuhnya seragam: {q} terasa menggambarkan kondisimu.",
  MIX_A: "Sebagian pernyataan terasa menggambarkan kondisimu: {q}",
  MIX_B: "Sebagian lain belum: {q}",
} as const;

const CAUTION: Record<V14DimensionCode, { trigger: string | null; text: string }> = {
  A: { trigger: "CCQ04", text: "Catatan: pernyataan tentang gambaran arah pengembangan ke depan tidak menunjukkan apakah perkembanganmu sejauh ini sudah terjadi atau belum." },
  B: { trigger: "CCQ08", text: "Catatan: pernyataan tentang keluasan keterampilan untuk berbagai tugas bukan ukuran relevansi keterampilanmu terhadap kebutuhan pasar." },
  C: { trigger: null, text: "Catatan: area ini membahas peran atau tanggung jawab lain di bidang pekerjaan yang sama. Tidak harus berupa promosi atau kenaikan jabatan, dan berbeda dari beralih ke bidang lain." },
  D: { trigger: null, text: "Catatan: area ini membaca pengalamanmu menghadapi perubahan dan hambatan dalam pekerjaan. Ini bukan penilaian tentang kepribadian atau ketangguhanmu sebagai pribadi." },
  E: { trigger: null, text: "Catatan: area ini hanya tentang kemungkinan beralih ke pekerjaan atau bidang lain. Ia berbeda dari berganti peran di bidang yang sama, dan bukan petunjuk bahwa kamu perlu pindah." },
  F: { trigger: null, text: "Catatan: area ini membaca pemikiranmu tentang fase ketika tidak lagi menjalani pekerjaan seperti sekarang. Ini bukan audit pensiun, bukan kewajiban pensiun, dan bukan penilaian keuangan." },
};

const REFLECT: Record<V14DimensionCode, { question: string; step: string }> = {
  A: { question: "Pengalaman apa dalam pekerjaanmu belakangan ini yang paling membuatmu ingin belajar lebih jauh?", step: "Jika kamu mau, catat satu hal yang ingin kamu pelajari dalam sebulan ke depan." },
  B: { question: "Kemampuan apa yang paling sering kamu pakai dalam pekerjaanmu saat ini?", step: "Jika kamu mau, tanyakan kepada satu rekan yang kamu percaya tentang kemampuan apa yang sedang banyak dibutuhkan di bidangmu." },
  C: { question: "Peran atau tanggung jawab lain apa di bidangmu yang menarik perhatianmu?", step: "Jika kamu mau, cari tahu satu hal tentang peran itu, misalnya apa yang dikerjakan sehari-hari." },
  D: { question: "Ketika pekerjaan tidak berjalan sesuai harapan, apa yang biasanya membantumu menata langkah?", step: "Jika kamu mau, tuliskan satu hal yang pernah membantumu supaya mudah diingat." },
  E: { question: "Pekerjaan atau bidang lain apa yang pernah terlintas di pikiranmu, dan apa yang membuatnya menarik?", step: "Jika kamu mau, catat satu hal yang ingin kamu ketahui lebih dulu tentang bidang itu." },
  F: { question: "Kegiatan seperti apa yang terasa bermakna bagimu pada fase kehidupan yang akan datang?", step: "Jika kamu mau, tuliskan satu hal yang ingin kamu pikirkan lebih lanjut, tanpa harus memutuskannya sekarang." },
};

export const PAGE_SUMMARY =
  "Hasil ini membaca kecenderungan dari jawabanmu untuk aktivitas kerja yang kamu pilih: {label}. Ini bahan untuk berefleksi, bukan vonis atau prediksi.";
export const PAGE_CLOSING =
  "Kamu tetap pemegang keputusan atas perjalanan kariermu. Hasil ini adalah salah satu bahan pertimbangan.";
export const PAGE_BOUNDARY =
  "Career Check adalah alat refleksi dan pemetaan kecenderungan, bukan tes psikologi, diagnosis, prediksi pasti, atau penilaian objektif kompetensi. Instrumen ini belum divalidasi secara statistik.";

export type V14BlockType =
  | "status" | "basis" | "dominant" | "nuance" | "caution" | "reflection" | "small_step";

export interface V14NarrativeBlock { type: V14BlockType; text: string }

export interface V14Card {
  dimension_code: V14DimensionCode;
  dimension_name: string;
  indonesian_name: string;
  status: V14Status;
  n_valid: number;
  cited_item_ids: string[];
  minority_item_ids: string[];
  caution_shown: boolean;
  blocks: V14NarrativeBlock[];
}

export interface V14ResultPage {
  interpretation_version: string;
  summary: string;
  cards: V14Card[];
  closing: string;
  boundary: string;
}

const quote = (id: string) => `“${V14_ITEM_TEXTS[id]}”`;
const joinQuotes = (ids: string[]) => ids.map(quote).join(" dan ");

export function buildCard(dim: V14DimensionResult): V14Card {
  const def = V14_DIMENSIONS.find((d) => d.code === dim.dimension_code)!;
  const blocks: V14NarrativeBlock[] = [{ type: "status", text: STATUS_COPY[dim.status] }];
  let cited: string[] = [];
  let caution = false;

  if (dim.narrative_eligible) {
    blocks.push({ type: "basis", text: dim.n_valid === 4 ? BASIS[4] : BASIS[3] });
    const byGroup = (g: string) => dim.evidence.filter((e) => e.group === g).map((e) => e.item_id);
    if (dim.status === "DOMINAN_MENGGAMBARKAN") {
      const main = byGroup("MENGGAMBARKAN").slice(0, 2);
      blocks.push({ type: "dominant", text: FRAME.DOM_PLUS + joinQuotes(main) });
      const minor = byGroup("KURANG_MENGGAMBARKAN").slice(0, 2);
      if (minor.length) blocks.push({ type: "nuance", text: FRAME.MINOR_PLUS.replace("{q}", joinQuotes(minor)) });
      cited = [...main, ...minor];
    } else if (dim.status === "DOMINAN_KURANG_MENGGAMBARKAN") {
      const main = byGroup("KURANG_MENGGAMBARKAN").slice(0, 2);
      blocks.push({ type: "dominant", text: FRAME.DOM_MINUS + joinQuotes(main) });
      const minor = byGroup("MENGGAMBARKAN").slice(0, 2);
      if (minor.length) blocks.push({ type: "nuance", text: FRAME.MINOR_MINUS.replace("{q}", joinQuotes(minor)) });
      cited = [...main, ...minor];
    } else {
      const a = byGroup("MENGGAMBARKAN").slice(0, 2);
      const b = byGroup("KURANG_MENGGAMBARKAN").slice(0, 2);
      blocks.push({
        type: "nuance",
        text: FRAME.MIX_A.replace("{q}", joinQuotes(a)) + " " + FRAME.MIX_B.replace("{q}", joinQuotes(b)),
      });
      cited = [...a, ...b];
    }
    const c = CAUTION[dim.dimension_code];
    caution = c.trigger === null || cited.includes(c.trigger);
    if (caution) blocks.push({ type: "caution", text: c.text });
    blocks.push({ type: "reflection", text: "Pertanyaan refleksi: " + REFLECT[dim.dimension_code].question });
    blocks.push({ type: "small_step", text: "Langkah kecil: " + REFLECT[dim.dimension_code].step });
  }

  return {
    dimension_code: dim.dimension_code,
    dimension_name: def.name,
    indonesian_name: def.indonesianName,
    status: dim.status,
    n_valid: dim.n_valid,
    cited_item_ids: cited,
    minority_item_ids: dim.evidence.filter((e) => e.is_minority).map((e) => e.item_id),
    caution_shown: caution,
    blocks,
  };
}

/** Halaman hasil: ringkasan (hanya label aktivitas), enam kartu seragam urut A–F, penutup, batas. */
export function buildResultPage(
  result: V14EngineResult,
  referenceActivity: { id: string; label: string }
): V14ResultPage {
  return {
    interpretation_version: result.interpretation_version,
    summary: PAGE_SUMMARY.replace("{label}", referenceActivity.label),
    cards: result.dimensions.map(buildCard),
    closing: PAGE_CLOSING,
    boundary: PAGE_BOUNDARY,
  };
}

// ---- Lint narasi (§10.2): berlaku untuk teks di luar kutipan butir ----
export const NARRATIVE_BANNED: RegExp[] = [
  /\bskor\b/i, /\bnilai\b/i, /\btinggi\b/i, /\brendah\b/i, /rata-rata/i, /\bpersen\b/i, /%/,
  /\bperingkat\b/i, /\branking\b/i, /\blulus\b/i, /\bgagal\b/i, /\bterbukti\b/i, /\btervalidasi\b/i,
  /psikometrik/i, /\bdiagnosis\b/i, /\bprediksi\b/i, /secara keseluruhan/i, /kamu harus/i, /\bresign\b/i, /\d/,
];
const EXEMPT = ["bukan vonis atau prediksi", PAGE_BOUNDARY];

export function lintNarrativeText(text: string): string[] {
  let t = text.replace(/“[^”]*”/g, "");
  for (const e of EXEMPT) t = t.split(e).join("");
  return NARRATIVE_BANNED.filter((re) => re.test(t)).map(String);
}

export function lintResultPage(page: V14ResultPage): string[] {
  const texts = [PAGE_SUMMARY.replace("{label}", ""), page.closing, page.boundary];
  for (const c of page.cards) for (const b of c.blocks) texts.push(b.text);
  return texts.flatMap(lintNarrativeText);
}
