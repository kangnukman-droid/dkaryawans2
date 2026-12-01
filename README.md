# D'karyawans — Career Check V1.4 (Preview Integration)

Paket ini memuat alur Career Check V1.4 yang terhubung ke aplikasi: validasi populasi, pemilihan aktivitas acuan, 24 butir V1.4, penyimpanan jawaban draf, Decision Engine enam dimensi, Narrative Engine deterministik, dan halaman hasil.

**Status instrumen:** V1.4 masih draf dan belum memperoleh persetujuan final bank soal. Karena itu `approvedQuestionBankAvailable` tetap `false`: pengguna dapat menelusuri pertanyaan dan menyimpan draf, tetapi submit/penerbitan laporan tetap terkunci. Server tetap mengembalikan `422 BLOCKED_PENDING_APPROVAL` jika endpoint submit dipanggil.

## Menjalankan

```bash
npm install
npm run dev
```

## Pengujian

```bash
npm run test:career-v14
npm run lint
npm run build
```

Lihat `TEST_REPORT.md` untuk hasil pengujian yang benar-benar dijalankan pada paket ini.
