# Register sumber hukum

Daftar setiap angka dan tenggat yang dipakai kode Kerja AI, beserta pasal dan salinan resmi
tempat angka itu dicek. Bila aturan berubah, perbarui baris di sini **dan** kodenya dalam PR yang sama.

- **Terakhir dicek:** 18 Desember 2026 (konstanta `LEGAL_SOURCES_VERIFIED` di `app/src/lib/corpus.ts`).
- **Status:** ✅ dicek pada teks peraturan · ⚠️ hanya dari sumber sekunder atau belum dicek pada teks peraturan.
- Salinan resmi umumnya hasil pindaian (OCR). Angka seperti `Rp5.OOO.OOO` (huruf O) dibaca sebagai angka;
  rujuk PDF aslinya bila ragu.

## Peraturan dan salinan resmi

| Peraturan | Tentang | Salinan yang dipakai | Catatan |
| --- | --- | --- | --- |
| UU 13/2003 | Ketenagakerjaan | [luk.staff.ugm.ac.id](https://luk.staff.ugm.ac.id/atur/tk/UU13-2003Ketenagakerjaan.pdf) (korpus) | ⚠️ Bukan JDIH resmi; ganti ke salinan JDIH di korpus v2. Sebagian pasal diubah UU 6/2023 Pasal 81. |
| UU 6/2023 | Penetapan Perppu 2/2022 Cipta Kerja (klaster ketenagakerjaan) | [jdih.kemnaker.go.id](https://jdih.kemnaker.go.id/asset/data_puu/2023UU06_Naker.pdf) (korpus) | Korpus baru memuat Pasal 81. |
| PP 35/2021 | PKWT, alih daya, waktu kerja, PHK | [jdih.kemnaker.go.id](https://jdih.kemnaker.go.id/asset/data_puu/PP352021.pdf) (korpus) | |
| UU 2/2004 | Penyelesaian Perselisihan Hubungan Industrial | [jdih.kemnaker.go.id](https://jdih.kemnaker.go.id/asset/data_puue/UU_NO_2_TH_2004.pdf) (korpus) | |
| PP 37/2021 | Penyelenggaraan Program JKP | [jdih.kemenkeu.go.id](https://jdih.kemenkeu.go.id/download/c70604f8-1d41-40a3-b8af-006590107124/37TAHUN2021PP.pdf) | Berlaku untuk PHK sebelum 7 Feb 2025. |
| PP 6/2025 | Perubahan PP 37/2021 (JKP) | [berkas.dpr.go.id](https://berkas.dpr.go.id/jdih/document/pp/4983.pdf) | Ditetapkan dan diundangkan 7 Feb 2025, berlaku sejak diundangkan (Pasal II). |
| PP 68/2009 | Tarif PPh 21 atas pesangon, pensiun, THT/JHT sekaligus | [jdih.kemenkeu.go.id](https://jdih.kemenkeu.go.id/fulltext/2009/68TAHUN2009PP.htm) | |
| Permenaker 4/2022 | Tata cara dan persyaratan pembayaran manfaat JHT | [setkab.go.id](https://setkab.go.id/menaker-terbitkan-aturan-baru-tata-cara-dan-persyaratan-pembayaran-jht/) (siaran) | ⚠️ Teks peraturan belum terbaca (unduhan peraturan.go.id gagal); nomor pasal belum dicek. |
| Perpres 82/2018 | Jaminan Kesehatan | [jdih.kemenkeu.go.id](https://jdih.kemenkeu.go.id/download/282b38cb-22fc-4f40-b201-4740a595bb73/82TAHUN2018PERPRES.pdf) | Pasal 27 diubah Perpres 59/2024. |
| Perpres 59/2024 | Perubahan ketiga Perpres 82/2018 | [peraturan.go.id](https://peraturan.go.id/files/perpres-no-59-tahun-2024.pdf) | Ditetapkan dan diundangkan 8 Mei 2024. |

## Angka di kode

### Pesangon (`app/src/lib/pesangon.ts`)

| Aturan di kode | Dasar | Status |
| --- | --- | --- |
| Tabel bulan UP dan UPMK menurut masa kerja | PP 35/2021 Pasal 40 ayat (2) dan (3) | ✅ dites terhadap teks korpus (`pesangon.test.ts`) |
| Pengali UP/UPMK per alasan PHK (23 alasan) | PP 35/2021 Pasal 41–57 | ✅ dites terhadap teks korpus |
| Komponen uang penggantian hak: sisa cuti, ongkos pulang, hal lain di PK/PP/PKB | PP 35/2021 Pasal 40 ayat (4); UU 13/2003 Pasal 156 ayat (4) jo. UU 6/2023 Pasal 81 angka 47 | ✅ |
| Opsi 15% perumahan & pengobatan | UU 13/2003 Pasal 156 ayat (4) huruf c **versi lama** | ✅ Dihapus UU 6/2023 Pasal 81 angka 47. Kini nonaktif secara bawaan; isi hanya bila PK/PP/PKB mengaturnya. |
| Upah harian cuti = upah ÷ 25 | Konvensi kode | ⚠️ Belum ada dasar pasal; cek PK/PP/PKB perusahaan. |
| Uang kompensasi PKWT = masa kerja (bulan) ÷ 12 × upah | PP 35/2021 Pasal 15 dan 16 | ✅ |

### JKP (`app/src/lib/pascaphk.ts`)

| Aturan di kode | PHK sejak 7 Feb 2025 (PP 6/2025) | PHK sebelum 7 Feb 2025 (PP 37/2021 asli) | Status |
| --- | --- | --- | --- |
| Manfaat tunai | 60% upah × paling lama 6 bulan (Pasal 21 ayat 1) | 45% × 3 bulan pertama + 25% × 3 bulan berikutnya (Pasal 21 ayat 1) | ✅ |
| Batas atas upah | Rp5.000.000 (Pasal 21 ayat 3) | Rp5.000.000 (Pasal 21 ayat 3) | ✅ |
| Masa iur | ≥ 12 bulan dalam 24 bulan (Pasal 19 ayat 3) | ≥ 12 bulan dalam 24 bulan **dan** ≥ 6 bulan berturut-turut (Pasal 19 ayat 3) | ✅ |
| Cacat total tetap dikecualikan | Pasal 20 ayat (1) huruf b | — | ✅ |
| Batas klaim | 6 bulan sejak PHK (Pasal 40 huruf a) | 3 bulan sejak PHK (Pasal 40 huruf a) | ✅ (kode lama memakai 6 bulan untuk keduanya; diperbaiki di PR ini) |

### Pajak, JHT, JKN, tenggat

| Aturan di kode | Dasar | Status |
| --- | --- | --- |
| PPh 21 final pesangon: 0% s.d. Rp50 jt; 5% >50–100 jt; 15% >100–500 jt; 25% >500 jt | PP 68/2009 Pasal 4 | ✅ |
| PPh 21 final JHT sekaligus: 0% s.d. Rp50 jt; 5% di atasnya | PP 68/2009 Pasal 5 | ✅ |
| JHT dibayar tunai sekaligus setelah masa tunggu 1 bulan | Permenaker 4/2022 | ⚠️ Dari siaran setkab.go.id (26 Apr 2022); pasal belum dicek di teks peraturan. |
| JKN tetap aktif paling lama 6 bulan sejak PHK tanpa iuran | Perpres 82/2018 Pasal 27 ayat (1) jo. Perpres 59/2024 | ✅ |
| Bukti PHK untuk JKN: tanda terima laporan PHK Disnaker, PB atau akta pendaftaran PB, atau putusan PHI inkracht; disampaikan ke BPJS Kesehatan | Perpres 82/2018 Pasal 27 ayat (2), (2a) jo. Perpres 59/2024 | ✅ (ditambahkan ke teks navigator di PR ini) |
| Selama perselisihan berjalan, iuran JKN tetap dibayar sampai putusan berkekuatan hukum tetap | Perpres 82/2018 Pasal 27 ayat (3) jo. Perpres 59/2024 | ✅ (ditambahkan ke teks navigator di PR ini) |
| Surat pemberitahuan PHK (maksud dan alasan) paling lama 14 hari kerja sebelum PHK | PP 35/2021 Pasal 37 ayat (2), (3) | ✅ (checklist `/pt`, diuji ada di korpus) |
| Surat penolakan PHK paling lama 7 hari kerja | PP 35/2021 Pasal 39 ayat (1) | ✅ |
| Bipartit paling lama 30 hari kerja | UU 2/2004 Pasal 3 ayat (2), (3) | ✅ |
| Bipartit gagal → dicatatkan ke instansi ketenagakerjaan dengan bukti upaya bipartit | UU 2/2004 Pasal 4 ayat (1) | ✅ |
| Isi minimum risalah bipartit (huruf a–f) | UU 2/2004 Pasal 6 ayat (2) | ✅ (`lib/bipartit.ts`, diuji) |
| Bipartit sepakat → Perjanjian Bersama didaftarkan ke PHI | UU 2/2004 Pasal 7 ayat (1), (3) | ✅ |
| Instansi melimpahkan ke mediator bila tidak ada pilihan konsiliasi/arbitrase dalam 7 hari kerja | UU 2/2004 Pasal 4 ayat (4) | ✅ |
| Mediator meneliti perkara dan menggelar sidang paling lambat 7 hari kerja setelah pelimpahan | UU 2/2004 Pasal 10 | ✅ (`lib/mediasi.ts`, diuji) |
| Anjuran tertulis paling lambat 10 hari kerja sejak sidang mediasi pertama | UU 2/2004 Pasal 13 ayat (2) huruf b | ✅ (diuji) |
| Jawaban atas anjuran paling lambat 10 hari kerja; tidak menjawab = menolak | UU 2/2004 Pasal 13 ayat (2) huruf c–d | ✅ (diuji) |
| Anjuran disetujui → PB selesai paling lambat 3 hari kerja | UU 2/2004 Pasal 13 ayat (2) huruf e | ✅ (diuji) |
| Anjuran ditolak → gugatan ke PHI; gugatan wajib dilampiri risalah mediasi/konsiliasi | UU 2/2004 Pasal 14, Pasal 83 ayat (1) | ✅ |
| Mediator selesai paling lambat 30 hari kerja sejak pelimpahan | UU 2/2004 Pasal 15 | ✅ (diuji) |
| Pihak yang diminta keterangan oleh mediator wajib memberikannya, termasuk memperlihatkan surat | UU 2/2004 Pasal 12 ayat (1) | ✅ (checklist `/pt`) |
| Perjanjian Bersama mengikat dan wajib didaftarkan ke PHI di wilayah para pihak mengadakan PB; akta bukti pendaftaran; permohonan eksekusi bila tidak dilaksanakan | UU 2/2004 Pasal 7 ayat (1)–(6) | ✅ (`/ba`, `lib/perjanjian.ts`) |
| PB hasil mediasi ditandatangani para pihak, disaksikan mediator, dan didaftar ke PHI | UU 2/2004 Pasal 13 ayat (1) | ✅ (`/ba`) |
| Gugatan ke PHI di PN yang daerah hukumnya meliputi tempat pekerja bekerja | UU 2/2004 Pasal 81 | ✅ |
| Sidang pertama paling lambat 7 hari kerja sejak penetapan majelis | UU 2/2004 Pasal 89 ayat (1) | ✅ (`lib/phi.ts`, diuji) |
| Putusan PHI paling lambat 50 hari kerja sejak sidang pertama | UU 2/2004 Pasal 103 | ✅ (diuji) |
| Kasasi paling lambat 14 hari kerja: sejak dibacakan (hadir) atau sejak pemberitahuan (tidak hadir) | UU 2/2004 Pasal 110 | ✅ (diuji) |
| Kasasi perkara hak/PHK diselesaikan MA paling lama 30 hari kerja | UU 2/2004 Pasal 115 | ✅ (teks status saja) |
| Eksekusi putusan mengikuti hukum acara perdata | UU 2/2004 Pasal 57 | ⚠️ Rujukan umum; tata cara eksekusi tidak dirinci di aplikasi. |
| Hitungan 30 hari kerja dimulai hari kerja setelah perundingan pertama (hari pertama = hari ke-0) | Konvensi kode (`lib/workdays.ts`) | ⚠️ Undang-undang tidak merinci cara menghitung; pilih konvensi yang konsisten dan beri tahu pengguna. |
| Gugatan PHK dalam 1 tahun | UU 2/2004 Pasal 82 | ✅ teks; ⚠️ Pasal 82 merujuk Pasal 159 dan 171 UU 13/2003 — keberlakuannya setelah UU 6/2023 masih diperdebatkan, sehingga kode menyebutnya “batas aman”. |
| Hari kerja = Senin–Jumat | Konvensi kode | ⚠️ Belum memperhitungkan libur nasional dan cuti bersama. |

## Catatan perubahan

- **18 Des 2026** — Register dibuat. Koreksi: opsi 15% kini nonaktif secara bawaan dan diberi dasar
  yang benar; batas klaim JKP untuk PHK sebelum 7 Feb 2025 menjadi 3 bulan; teks JKN menyebut bukti PHK
  dan kewajiban iuran selama perselisihan.
- **18 Des 2026** — Modul bipartit: tenggat 30 hari kerja, status, dan risalah Pasal 6 ditambahkan ke register.
- **18 Des 2026** — Modul mediasi: tenggat Pasal 10, 13 ayat (2), dan 15 ditambahkan ke register.
- **18 Des 2026** — Modul PHI: tenggat Pasal 89, 103, dan 110 ditambahkan ke register.
- **18 Des 2026** — Checklist per tahap: setiap dasar pasal di templat (`lib/checklist.ts`) diuji ada di korpus; PP 35/2021 Pasal 37 dan UU 2/2004 Pasal 12 ditambahkan ke register. Saran jenis bukti di halaman Bukti adalah pengingat praktis, bukan syarat hukum.
- **18 Des 2026** — Risalah & PB: klausul PB dan langkah pendaftaran hanya mengutip UU 2/2004 Pasal 7, 13 ayat (1), dan 83 ayat (1) dari korpus. Syarat berkas pendaftaran tiap PHI tidak dicantumkan karena berbeda per pengadilan; pengguna diarahkan bertanya ke kepaniteraan.
