# Career Check — UX Audit (kondisi awal → temuan → prioritas)

Baseline: `DKARYAWANS_LATEST_SOURCE_CODE.zip` (tanpa polish visual V1). Bank soal V1.4 dibaca sebagai konteks; **tidak dipasang ke aplikasi** (lihat OWNER_DECISIONS_REQUIRED.md, K-01).

## A. Baseline yang ditemukan
- Source terbaru **tidak memuat** polish visual (sidebar, scene Sarah, token navy-gold). Ia juga **tidak memuat** perbaikan teknis V1.1 (skrip `typecheck`, blok start produksi, `DATA_FILE_PATH`, `.env.example`, nama interviewer netral). Paket visual dibangun di atas V1.1.
- Aplikasi memakai slot v2 `CCQ01–24` dengan `promptText: null`; UI menampilkan teks pengganti "Slot Refleksi n (periode): maksud konstruk". Teks V1.4 tidak ada di kode.
- `approvedQuestionBankAvailable = false` → submit terkunci (422 / `BLOCKED_PENDING_APPROVAL` di sisi server; tombol nonaktif di klien).

## B. Temuan per area

| # | Area | Temuan | Prioritas | Status |
|---|---|---|---|---|
| 1 | Intro | Bahasa teknis ("Arsitektur baru… 24 slot", kode C1–C6); enam dimensi hanya disebut sebagai daftar kalimat; tak ada penjelasan cara kerja (tanpa timer, boleh lewati, tersimpan otomatis). | Tinggi | Diperbaiki |
| 2 | Intro | Tombol "Lihat Struktur 24 Slot" tidak menyatakan aksi yang jelas. | Sedang | Diperbaiki ("Mulai Pratinjau"/"Mulai Career Check") |
| 3 | Dimensi | Penjelasan dimensi tidak terlihat sebelum mengerjakan. | Tinggi | Diperbaiki (6 kartu dari `CAREER_DIMENSIONS`, tanpa teks baru yang mengarahkan jawaban) |
| 4 | Pertanyaan | Banner pratinjau dan catatan bantu bernada sistem; konflik copy antara intro/banner/helper. | Sedang | Diperbaiki |
| 5 | Pertanyaan | Tidak ada penanda dimensi; progres hanya "n/24". | Sedang | Sudah ada di scene visual (Pertanyaan n dari N, Dimensi d dari D, dihitung dari data) |
| 6 | Pertanyaan | Opsi memakai `role="radio"` tanpa navigasi panah → semantik ARIA tidak sesuai perilaku. | Sedang | Diperbaiki (`role="group"` + `aria-pressed`) |
| 7 | Pertanyaan | Fokus tidak berpindah saat berganti pertanyaan (pengguna pembaca layar/keyboard kehilangan konteks). | Sedang | Diperbaiki (fokus ke judul pertanyaan; tidak saat load pertama) |
| 8 | Pertanyaan | Status simpan tidak diumumkan ke pembaca layar. | Rendah | Diperbaiki (`role=status`, `aria-live=polite`) |
| 9 | Review | Kartu berlabel "Skor Numerik" padahal tidak ada skor dihitung; berpotensi disalahpahami sebagai hasil. | Tinggi | Diperbaiki ("Terjawab") |
| 10 | Review / belum lengkap | Tidak ada pesan eksplisit saat jawaban belum lengkap, dan tidak ada jalan pintas ke pertanyaan kosong. | Tinggi | Diperbaiki |
| 11 | Review / terkunci | Alasan tombol kirim nonaktif hanya ada di label; tidak ada keterangan terhubung (`aria-describedby`). | Sedang | Diperbaiki; gate tidak diubah |
| 12 | Review | Tautan "Lihat" tanpa konteks untuk pembaca layar; target sentuh kecil. | Rendah | Diperbaiki |
| 13 | Opsi jawaban | Label "Opsi A · Sangat Siap / Terasa" dengan petunjuk "(nilai 4)" memperlihatkan pemetaan internal dan berbeda dari skala V1.4 ("Sangat menggambarkan kondisi saya", tanpa angka). | Tinggi | **Tidak diubah** — teks skala dan pemetaan dilarang diubah; K-02 |
| 14 | Konstruk slot | `constructIntent`, jenis skala (FREQUENCY/EXPERIENCE) dan periode referensi slot di kode berbeda dari V1.4 (mis. CCQ04). | Tinggi | **Tidak diubah** — K-01 |
| 15 | Hasil | Halaman hasil mengandalkan engine; tidak dapat dicapai selagi gate terkunci. | — | Hanya mengikuti tema; engine tidak disentuh. Belum dirender (butuh laporan contoh) |
| 16 | Responsif | Tidak ada overflow horizontal pada intro, pertanyaan, review di 1440/820/390. | — | Terverifikasi (lihat TEST_REPORT) |
| 17 | Sarah | Hanya 7 dari 24 ID ekspresi punya aset; sisanya fallback EX-01. Tidak dikarang aset baru. | Info | Masih berlaku |

## C. Di luar lingkup (dicatat untuk audit rilis)
- Sumber terbaru tertinggal dari V1.1 pada perbaikan teknis (poin A).
- Halaman non-Career (Welcome, Dashboard, Riwayat, Privasi, hasil) belum dirender satu per satu.
