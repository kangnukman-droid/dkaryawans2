# Keputusan yang tidak boleh diambil sepihak

| Kode | Keputusan | Konteks / dampak |
|---|---|---|
| K-01 | **Memasang teks V1.4 ke aplikasi atau tidak.** Slot v2 di kode (`careerConstants.ts`) memuat konstruk, jenis skala (PERCEPTION/FREQUENCY/EXPERIENCE/BEHAVIOR) dan periode referensi yang tidak selaras dengan V1.4 (mis. CCQ01 "penguasaan keterampilan praktis, 6–12 bulan" vs V1.4 "kemampuan terasa berkembang sejak mulai"). | Memasang V1.4 menyentuh data instrumen dan bisa mengubah makna konstruk/skoring; tidak dilakukan. Pratinjau di UI tetap memakai teks pengganti. |
| K-02 | **Label dan penomoran opsi jawaban.** Kode: "Opsi A · Sangat Siap / Terasa … (nilai 4)". V1.4: "Sangat menggambarkan kondisi saya…", tanpa angka di UI. | Mengubahnya = mengubah skala (dilarang tanpa persetujuan). Tampilan "(nilai n)" ke pengguna disarankan dihapus bila disetujui. |
| K-03 | **Opsi non-substantif.** Kode sudah punya 4 status khusus (Lewati, Belum Tahu, Tidak Relevan, Belum Memikirkan Tahap Ini); V1.4 menyatakan opsi "Tidak berlaku/Belum dapat menilai" belum ditambahkan. | Selaraskan daftar dan perlakuan data hilang. |
| K-04 | **Baseline mana yang kanonik.** "Latest source" tertinggal dari Technical_Repair V1.1 (guard produksi, skrip typecheck, `.env.example`, interviewer netral). | Rekomendasi: tetapkan satu garis kode, lalu terapkan ulang perubahan ini di atasnya. |
| K-05 | **Responden yang sedang tidak bekerja** (CCQ05, CCQ14; aturan `REQUIRED_IF_WORKING`). | Berdampak pada teks intro dan status "Tidak Relevan". |
| K-06 | **Label dimensi sebelum pertanyaan**: intro kini menampilkan enam dimensi dan deskripsinya (dari data yang ada). Bila pemilik ingin dimensi hanya muncul di hasil, kartu intro dapat dihapus. | Risiko mengarahkan harapan jawaban (catatan desk review). |
| K-07 | **Nama interviewer "Sarah"** dan pemetaan 7 ekspresi (perkiraan) menggantikan "Dika" di baseline. | Perlu persetujuan identitas; 17 ID ekspresi tanpa aset. |
| K-08 | **Jawaban dari sesi pratinjau** tersimpan sebagai draf; apakah boleh dipakai ulang saat bank final disetujui, mengingat teks soal berubah. | Kebijakan data. |
| K-09 | OD-CC-01 / OD-CC-02 tetap Pending; tidak ada yang diubah. | — |
