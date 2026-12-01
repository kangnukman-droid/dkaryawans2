# CHANGELOG — Career Check Experience Refinement V1

Basis: DKARYAWANS_LATEST_SOURCE_CODE.zip. Patch lengkap & dapat dibatalkan: `patches/refinement-vs-latest-baseline.patch` (`patch -R -p0`-style; atau cukup pakai source asli dari paket).

## A. Perbaikan khusus Career Check
| File | Perubahan | Alasan |
|---|---|---|
| `src/client/components/career/CareerCheckFlow.tsx` | Intro dirombak (kalimat pengantar, panduan cara kerja, 6 kartu dimensi dari `CAREER_DIMENSIONS`, catatan mode pratinjau); microcopy banner/helper; tombol "Mulai Pratinjau"/"Mulai Career Check"; review: kartu "Terjawab/Dilewati/Belum diisi" menggantikan "Skor Numerik", pesan jawaban belum lengkap + tombol ke pertanyaan kosong, keterangan alasan submit terkunci (`aria-describedby`), `aria-hidden` pada ikon dekoratif. | Audit #1–4, 9–12 |
| `src/client/components/interview/CareerInterviewExperience.tsx` (komponen bersama) | Fokus pindah ke judul pertanyaan saat berganti; `role=group`+`aria-pressed`; status simpan `aria-live`. | Audit #6–8. Juga berlaku untuk Workplace (perbaikan aksesibilitas saja) |

## B. Lapisan visual V1 yang dipasang ulang ke baseline terbaru
Disalin utuh dari paket visual karena file yang bersangkutan identik dengan baseline asli V1.1 (tidak ada konflik isi): `index.html`, `src/index.css`, `src/App.tsx`, `TopBarAndNav.tsx`, `brand/*`, `interview/{InterviewerAvatar,InterviewerGuideBanner,ModuleProps,moduleTheme}`, `WorkplaceCheckFlow.tsx` (hanya `module="workplace"`), `shared/{expressionMapping,interviewTypes,interviewerProfile}.ts`, `public/assets/{sarah,brand}`.
Konsekuensi: nama tampilan interviewer menjadi "Sarah" (bukan "Dika" seperti di baseline).

## C. Tidak diubah
Server, storage, API, auth, schema, engine Career/Workplace/Salary, `careerConstants.ts`, `careerProvisionalConfig.ts`, skala/label opsi, gate `BLOCKED_PENDING_APPROVAL`, `overall_score`, legacy read-only, `package.json`, tes, bank soal V1.4.

## D. Aset dokumentasi baru
`CAREER_CHECK_UX_AUDIT.md`, `TEST_REPORT.md`, `OWNER_DECISIONS_REQUIRED.md`, `docs/career-check-refinement-screenshots/`, `docs/e2e-results.json`, `patches/`.

## Career Check V1.4 — implementasi (fase implementasi)
- Decision Engine enam dimensi (4 status, mayoritas ketat, `overall_score` selalu null), Narrative Engine template deterministik (basis Golden File), kelayakan populasi, aktivitas acuan terkunci, alur 24 butir, halaman hasil enam kartu seragam.
- Sesi non-V1.4 (draf lama, placeholder v2) menjadi arsip baca-saja. Opsi "Tidak Relevan" tidak ditawarkan di UI V1.4.
- Gerbang BLOCKED_PENDING_APPROVAL tetap ada (dapat dipaksa lewat `approvedQuestionBankOverride`).
- Modul skor rata-rata lama (`careerScoringEngine`, `careerOrchestrator`) tidak lagi dijangkau route; dipertahankan untuk tes lama.
- Tes: `npm run test:career-v14` (node:test, 23 tes). `tests/careerV14Api.test.ts` ditulis tetapi belum dijalankan.

## 2026-11-27 — Preview integration guard
- Bank soal V1.4 dikembalikan ke status belum disetujui (`approvedQuestionBankAvailable: false`); submit UI dikunci dan server guard 422 dipertahankan.
- Tambah pemberitahuan mode pratinjau pada intro dan review.
- Sembunyikan label dimensi dari header pertanyaan sambil mempertahankan progres dimensi internal.
- Perjelas keterangan jawaban non-substantif.
- Tambah tes guard persetujuan; suite Career V1.4: 29/29 lulus.
