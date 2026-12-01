export type DecisionStatus = "APPROVED" | "PROVISIONAL" | "BLOCKED";

export interface DecisionRegisterEntry {
  id: string;
  module: "SALARY_CHECK" | "WORKPLACE_CHECK" | "CAREER_CHECK" | "PLATFORM_GOVERNANCE";
  decisionNeeded: string;
  currentCodeBehavior: string;
  proposedSafeBehavior: string;
  impactIfUnresolved: string;
  ownerApprovalRequired: string;
  status: DecisionStatus;
}

export const DECISION_REGISTER: DecisionRegisterEntry[] = [
  {
    id: "OD-WC-01",
    module: "WORKPLACE_CHECK",
    decisionNeeded: "Penetapan item final 24 pertanyaan Workplace Check dan anchor kata skala akhir.",
    currentCodeBehavior:
      "Menggunakan 24 pertanyaan draf pada versi draft-1.0 dengan anchor netral (Opsi A–D).",
    proposedSafeBehavior:
      "Pertahankan versi draft-1.0 secara eksplisit sebagai draf terversi sampai hasil review kognitif disetujui.",
    impactIfUnresolved: "Skor tidak boleh diklaim tervalidasi secara psikometrik.",
    ownerApprovalRequired: "Product Owner & Metodologi (ChatGPT Spec)",
    status: "PROVISIONAL",
  },
  {
    id: "OD-WC-03",
    module: "WORKPLACE_CHECK",
    decisionNeeded: "Jumlah minimum respons numerik per dimensi untuk mean deskriptif.",
    currentCodeBehavior: "WORKPLACE_PROVISIONAL_CONFIG.minNumericPerDimensionForDescriptiveMean = 1.",
    proposedSafeBehavior: "Tetap tandai dimensi dengan < 4 item sebagai PARTIALLY_COMPLETE dan catat limitasi.",
    impactIfUnresolved: "Rata-rata dimensi dengan 1–2 item lebih sensitif terhadap item yang dilewati.",
    ownerApprovalRequired: "Product Owner & Metodologi",
    status: "PROVISIONAL",
  },
  {
    id: "OD-WC-04",
    module: "WORKPLACE_CHECK",
    decisionNeeded: "Ambang kelengkapan minimum untuk QUALIFIED_INTERPRETATION.",
    currentCodeBehavior: "Minimal 4 dari 6 dimensi terisi penuh (minDimensionsWithFullNumericForQualified = 4).",
    proposedSafeBehavior: "Jika di bawah ambang, turunkan status menjadi DESCRIPTIVE_RESULT atau INSUFFICIENT_EVIDENCE.",
    impactIfUnresolved: "Interpretasi parsial harus selalu membawa qualifier ketidaklengkapan.",
    ownerApprovalRequired: "Product Owner & Metodologi",
    status: "PROVISIONAL",
  },
  {
    id: "OD-WC-06",
    module: "WORKPLACE_CHECK",
    decisionNeeded: "Kebijakan apakah skor gabungan tunggal 0–100 diizinkan.",
    currentCodeBehavior: "WORKPLACE_PROVISIONAL_CONFIG.computeOverallScore = false.",
    proposedSafeBehavior: "Dilarang menghitung skor gabungan tunggal tanpa metodologi pembobotan yang disetujui.",
    impactIfUnresolved: "Mencegah penyederhanaan berlebihan atau kesan rating perusahaan.",
    ownerApprovalRequired: "Product Owner",
    status: "APPROVED",
  },
  {
    id: "OD-WC-07",
    module: "WORKPLACE_CHECK",
    decisionNeeded: "Aturan pemicu & overlap 10 Candidate Patterns (P01–P10).",
    currentCodeBehavior: "WORKPLACE_PROVISIONAL_CONFIG.candidatePatternsEnabled = false.",
    proposedSafeBehavior: "Tetap nonaktifkan seluruh candidate patterns dan tampilkan alasan penonaktifan secara transparan.",
    impactIfUnresolved: "Pola lintas dimensi tidak muncul sebelum kriteria pemicu resmi disetujui.",
    ownerApprovalRequired: "Product Owner & Metodologi",
    status: "BLOCKED",
  },
  {
    id: "OD-CC-01",
    module: "CAREER_CHECK",
    decisionNeeded: "Penetapan bank 24 soal final Career Check (4 pertanyaan per dimensi C1–C6) beserta skala respons per konstruk.",
    currentCodeBehavior:
      "Versi aktif default menggunakan arsitektur 6 dimensi / 24 slot (career-v2-pending-approval) dengan promptText = null dan memblokir pengiriman sesi v2 baru.",
    proposedSafeBehavior:
      "Jangan mengarang 24 soal baru maupun memakai draf lama 12 soal (career-draft-1.0) sebagai asesmen final; aktifkan bank soal v2 setelah teks resmi diimpor.",
    impactIfUnresolved: "Pengguna tidak dapat mengirim asesmen Career Check v2 baru sampai bank 24 soal disetujui.",
    ownerApprovalRequired: "Product Owner & Metodologi",
    status: "BLOCKED",
  },
  {
    id: "OD-CC-02",
    module: "CAREER_CHECK",
    decisionNeeded: "Konektor terverifikasi, lisensi, dan mapping profesi/task untuk Future Career Outlook (BPS/KBJI 2026, Pasker ID, Sakernas, ILO).",
    currentCodeBehavior:
      "FutureOutlookEngine mengembalikan INSUFFICIENT_EVIDENCE karena belum ada katalog/sumber data eksternal terhubung.",
    proposedSafeBehavior:
      "Pisahkan ketat dari skor kuesioner; hanya tampilkan bukti eksternal jika disertai sourceName, publisher, dataDate, accessDate, geography, dan batas kedaluwarsa.",
    impactIfUnresolved: "Bagian Future Career Outlook jujur menyatakan bukti pasar kerja eksternal belum tersedia.",
    ownerApprovalRequired: "Product Owner & Data Partnership",
    status: "BLOCKED",
  },
  {
    id: "OD-CC-03",
    module: "CAREER_CHECK",
    decisionNeeded: "Ambang batas scoring, pembobotan, dan reliability gate final untuk 6 dimensi Career Check v2.",
    currentCodeBehavior: "Menggunakan CAREER_PROVISIONAL_CONFIG dengan mean deskriptif per dimensi tanpa indeks gabungan.",
    proposedSafeBehavior: "Pertahankan status PROVISIONAL_UNVALIDATED dan hindari skor tunggal Career Readiness.",
    impactIfUnresolved: "Interpretasi bersifat deskriptif terbatas dan tidak boleh mengklaim prediksi keberhasilan karier.",
    ownerApprovalRequired: "Product Owner & Metodologi",
    status: "PROVISIONAL",
  },
  {
    id: "OD-CC-04",
    module: "CAREER_CHECK",
    decisionNeeded: "Aturan prioritas pemilihan 2–4 aksi dari Career Action Library berdasarkan profil & bukti eksternal.",
    currentCodeBehavior: "CareerActionSelector memilih 2–4 aksi berbiaya rendah bertahap berdasarkan skor dimensi & status evidence.",
    proposedSafeBehavior: "Gunakan katalog yang dapat dikonfigurasi dan larang instruksi resign/pindah profesi/buka usaha otomatis.",
    impactIfUnresolved: "Rekomendasi tetap bersifat opsi bertahap umum yang aman.",
    ownerApprovalRequired: "Product Owner",
    status: "PROVISIONAL",
  },
  {
    id: "OD-CC-05",
    module: "CAREER_CHECK",
    decisionNeeded: "Pengelolaan kompatibilitas arsip laporan historis career-draft-1.0 (12 soal, C1–C4).",
    currentCodeBehavior:
      "Laporan career-draft-1.0 yang sudah ada tetap dapat dibuka secara read-only dengan penanda arsip lama, namun tidak dihitung sebagai pemenuhan Career Check v2.",
    proposedSafeBehavior: "Pertahankan keterlacakan versi tanpa mengonversi paksa 12 item menjadi 24 item.",
    impactIfUnresolved: "Menjaga integritas riwayat pengguna yang pernah mengisi versi draf 1.0.",
    ownerApprovalRequired: "Product Owner",
    status: "APPROVED",
  },
  {
    id: "OD-PL-01",
    module: "PLATFORM_GOVERNANCE",
    decisionNeeded: "Implementasi Storage Adapter produksi (PostgreSQL / Supabase) menggantikan DevelopmentFileStorageAdapter.",
    currentCodeBehavior:
      "Runtime memakai DevelopmentFileStorageAdapter (.data/dkaryawans-store.json) dan /api/health melaporkan FILE_DEV_ONLY secara jujur.",
    proposedSafeBehavior: "Wajibkan adapter SQL/Supabase ber-RLS dan uji isolasi lintas user sebelum rilis produksi.",
    impactIfUnresolved: "Aplikasi belum production-ready untuk penyimpanan multi-instance atau beban produksi.",
    ownerApprovalRequired: "Engineering Lead & Product Owner",
    status: "BLOCKED",
  },
  {
    id: "OD-PL-02",
    module: "PLATFORM_GOVERNANCE",
    decisionNeeded: "Konfigurasi wajib SESSION_SECRET (>= 32 karakter) dan store pencabutan sesi persisten di produksi.",
    currentCodeBehavior:
      "Produksi gagal start jika SESSION_SECRET tidak valid; revocation list in-memory aktif untuk proses berjalan.",
    proposedSafeBehavior: "Pindahkan daftar token dicabut (jti) ke tabel DB/Redis saat migrasi dari file adapter.",
    impactIfUnresolved: "Logout/revokasi token antar-restart proses memerlukan penyimpanan revocation bersama di produksi.",
    ownerApprovalRequired: "Engineering Lead",
    status: "PROVISIONAL",
  },
  {
    id: "OD-PL-03",
    module: "PLATFORM_GOVERNANCE",
    decisionNeeded: "Kebijakan retensi data (berapa hari draf/sesi tamu disimpan sebelum pembersihan otomatis).",
    currentCodeBehavior:
      "Pengguna dapat mengekspor dan menghapus akun beserta datanya kapan saja; pembersihan retensi terjadwal belum ditetapkan.",
    proposedSafeBehavior: "Tetapkan durasi retensi tamu & arsip laporan bersama penasihat privasi sebelum produksi.",
    impactIfUnresolved: "Retensi otomatis terjadwal belum aktif secara default.",
    ownerApprovalRequired: "Product Owner & Legal/Privacy",
    status: "PROVISIONAL",
  },
  {
    id: "OD-PL-04",
    module: "PLATFORM_GOVERNANCE",
    decisionNeeded: "Penyerahan 20–30 aset ilustrasi resmi karakter pewawancara Dika untuk Expression Registry.",
    currentCodeBehavior: "expressionMapping.ts memetakan EX-01..EX-24 dengan assetUrl = null dan SVG placeholder.",
    proposedSafeBehavior: "Aset resmi akan dipasang pada fase Claude tanpa mengubah logic expression context.",
    impactIfUnresolved: "Tampilan memakai avatar geometris placeholder yang aman.",
    ownerApprovalRequired: "Product Owner & Claude Visual Phase",
    status: "BLOCKED",
  },
  {
    id: "OD-PL-05",
    module: "SALARY_CHECK",
    decisionNeeded: "Tata kelola pengumpulan benchmark publik teranonimkan (jika kelak diaktifkan).",
    currentCodeBehavior: "Consent BENCHMARK_CONTRIBUTION dan AI_INTERPRETATION default false serta tidak ada endpoint publikasi data gaji.",
    proposedSafeBehavior: "Pertahankan isolasi data gaji pribadi sampai metodologi k-anonymity & legal review disetujui.",
    impactIfUnresolved: "Tidak berdampak pada Salary Check pribadi yang tetap berjalan penuh.",
    ownerApprovalRequired: "Product Owner & Legal",
    status: "APPROVED",
  },
];
