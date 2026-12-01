// Career Check V1.4 — instrumen (24 butir, 6 dimensi A–F), pilihan jawaban, dan padanan UI.
// Redaksi butir disalin apa adanya dari Lampiran A Phase 4G Draft V2 (V1.4 tetap draft). JANGAN diubah
// tanpa persetujuan owner; tes memeriksa SHA-256 snapshot (CAREER_V14_ITEM_SHA256).

export const CAREER_V14_VERSION = "V1.4" as const;
export const CAREER_V14_INTERPRETATION_VERSION = "4G-R1-draft" as const;
export const CAREER_V14_ITEM_SHA256 =
  "3006c32367d31c560eaf5c4727997b3a8f63838435a056d20d0a3efa48feff14";

export type V14DimensionCode = "A" | "B" | "C" | "D" | "E" | "F";
export type V14Option = "SANGAT" | "CUKUP" | "KURANG" | "TIDAK";
export type V14Group = "MENGGAMBARKAN" | "KURANG_MENGGAMBARKAN";

export const V14_OPTIONS: readonly V14Option[] = ["SANGAT", "CUKUP", "KURANG", "TIDAK"];

export const V14_GROUP_OF: Record<V14Option, V14Group> = {
  SANGAT: "MENGGAMBARKAN",
  CUKUP: "MENGGAMBARKAN",
  KURANG: "KURANG_MENGGAMBARKAN",
  TIDAK: "KURANG_MENGGAMBARKAN",
};

// Label UI persis (spec §4). Tidak ada angka di label.
export const V14_OPTION_LABELS: Record<V14Option, string> = {
  SANGAT: "Sangat menggambarkan kondisi saya",
  CUKUP: "Cukup menggambarkan kondisi saya",
  KURANG: "Kurang menggambarkan kondisi saya",
  TIDAK: "Tidak menggambarkan kondisi saya",
};

// Adapter: kunci opsi lama pada kontrak API/penyimpanan (A–D) -> kode V1.4. Kontrak API tidak diubah.
export const LEGACY_KEY_TO_V14_OPTION: Record<string, V14Option> = {
  A: "SANGAT",
  B: "CUKUP",
  C: "KURANG",
  D: "TIDAK",
};
export const V14_OPTION_TO_LEGACY_KEY: Record<V14Option, "A" | "B" | "C" | "D"> = {
  SANGAT: "A",
  CUKUP: "B",
  KURANG: "C",
  TIDAK: "D",
};

export interface V14DimensionDef {
  code: V14DimensionCode;
  key: string;
  name: string;
  indonesianName: string;
  itemIds: readonly [string, string, string, string];
}

// Tabel pencarian tetap (Lampiran B), bukan aritmetika nomor butir.
export const V14_DIMENSIONS: readonly V14DimensionDef[] = [
  { code: "A", key: "CAREER_GROWTH", name: "Career Growth", indonesianName: "Pertumbuhan Karier", itemIds: ["CCQ01", "CCQ02", "CCQ03", "CCQ04"] },
  { code: "B", key: "SKILL_RELEVANCE", name: "Skill Relevance", indonesianName: "Relevansi Keahlian", itemIds: ["CCQ05", "CCQ06", "CCQ07", "CCQ08"] },
  { code: "C", key: "CAREER_MOBILITY", name: "Career Mobility", indonesianName: "Mobilitas Karier", itemIds: ["CCQ09", "CCQ10", "CCQ11", "CCQ12"] },
  { code: "D", key: "CAREER_RESILIENCE", name: "Career Resilience", indonesianName: "Ketahanan Karier", itemIds: ["CCQ13", "CCQ14", "CCQ15", "CCQ16"] },
  { code: "E", key: "CAREER_TRANSITION_READINESS", name: "Career Transition Readiness", indonesianName: "Kesiapan Transisi Karier", itemIds: ["CCQ17", "CCQ18", "CCQ19", "CCQ20"] },
  { code: "F", key: "POST_CAREER_READINESS", name: "Post-Career Readiness", indonesianName: "Kesiapan Pascakarier", itemIds: ["CCQ21", "CCQ22", "CCQ23", "CCQ24"] },
];

export const V14_ITEM_IDS: readonly string[] = V14_DIMENSIONS.flatMap((d) => [...d.itemIds]);

export const V14_ITEM_TEXTS: Readonly<Record<string, string>> = {
  CCQ01: "Dibandingkan dengan saat saya mulai menjalani pekerjaan atau kegiatan profesional ini, kemampuan saya terasa semakin berkembang.",
  CCQ02: "Saya punya kesempatan untuk mempelajari hal baru melalui pekerjaan atau kegiatan profesional yang saya jalani.",
  CCQ03: "Saya dapat mengambil pelajaran dari pengalaman yang saya temui dalam pekerjaan atau kegiatan profesional.",
  CCQ04: "Saya punya gambaran tentang kemampuan atau pengalaman apa yang ingin saya kembangkan dalam perjalanan karier saya.",
  CCQ05: "Kemampuan yang saya miliki masih sesuai dengan kebutuhan pekerjaan atau kegiatan profesional yang saya jalani saat ini.",
  CCQ06: "Saya mengikuti perkembangan keterampilan yang dibutuhkan dalam bidang pekerjaan saya.",
  CCQ07: "Saya tahu kemampuan apa yang perlu saya tingkatkan agar tetap relevan dalam bidang pekerjaan saya.",
  CCQ08: "Saya memiliki keterampilan yang dapat saya gunakan untuk menyelesaikan lebih dari satu jenis tugas atau pekerjaan.",
  CCQ09: "Dalam bidang pekerjaan yang saya tekuni, saya punya gambaran peran atau tanggung jawab lain yang ingin saya coba.",
  CCQ10: "Pengalaman yang saya miliki dapat menjadi bekal untuk menjalankan peran atau tanggung jawab lain dalam bidang pekerjaan saya.",
  CCQ11: "Saya tahu kemampuan yang perlu saya miliki untuk menjalankan peran atau tanggung jawab yang ingin saya capai.",
  CCQ12: "Saya tahu langkah yang dapat saya lakukan untuk memperluas peluang mengambil peran atau tanggung jawab lain dalam bidang pekerjaan saya.",
  CCQ13: "Saya bisa kembali menata langkah ketika pekerjaan tidak berjalan sesuai harapan.",
  CCQ14: "Saya mampu menyesuaikan diri ketika terjadi perubahan dalam pekerjaan, usaha, atau lingkungan tempat saya mencari penghasilan.",
  CCQ15: "Ketika menghadapi ketidakpastian dalam karier, saya tetap mampu menentukan langkah yang perlu diambil.",
  CCQ16: "Ketika menghadapi hambatan dalam karier, saya dapat menentukan tindakan yang bisa saya lakukan untuk mengatasinya.",
  CCQ17: "Saya punya gambaran pekerjaan atau bidang lain yang mungkin ingin saya tekuni di luar bidang yang saya jalani sekarang.",
  CCQ18: "Saya tahu keterampilan yang saya miliki saat ini dan yang dapat digunakan jika saya beralih ke pekerjaan atau bidang lain.",
  CCQ19: "Saya punya gambaran persiapan yang perlu saya lakukan jika suatu saat ingin beralih ke pekerjaan atau bidang lain.",
  CCQ20: "Saya bersedia mempelajari keterampilan baru jika diperlukan untuk beralih ke pekerjaan atau bidang lain.",
  CCQ21: "Saya mulai memikirkan dari mana penghasilan saya akan berasal jika suatu saat tidak lagi menjalani pekerjaan seperti sekarang.",
  CCQ22: "Saya punya gambaran kegiatan bermakna yang ingin saya jalani jika suatu saat tidak lagi menjalani pekerjaan seperti sekarang.",
  CCQ23: "Saya mulai menyiapkan dana untuk memenuhi kebutuhan hidup jika suatu saat tidak lagi menjalani pekerjaan seperti sekarang.",
  CCQ24: "Saya memikirkan cara untuk tetap menjaga hubungan dengan orang-orang terdekat dan lingkungan sosial jika suatu saat tidak lagi menjalani pekerjaan seperti sekarang.",
};
