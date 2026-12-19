# Fitur Kerja AI

Inventaris fitur per **18 Desember 2026** (v1.1). Dokumen ini mencatat apa yang sudah berjalan,
apa yang masih kerangka, dan apa yang sengaja belum ada — bukan daftar janji.

Legenda: ✅ berjalan · 🧪 beta · 🧱 kerangka jujur (belum fungsional) · ⚠️ berjalan dengan catatan · ❌ belum ada

## Prinsip produk

- **Local-first.** Dokumen, chat, perkara, dan pengaturan tersimpan di browser (IndexedDB +
  localStorage). Tidak ada server, akun, atau telemetri.
- **BYO token.** Pencarian pasal, kalkulator, dan navigator pasca-PHK berjalan tanpa API key.
  Analisis model memakai kunci provider milik pengguna atau model lokal (Ollama/LM Studio).
- **Bukti, bukan klaim.** Jawaban menyertakan chip sitasi ke pasal atau halaman dokumen; tahap
  verifikasi membuang klaim normatif yang tidak punya sumber.
- **Placeholder jujur.** Modul yang belum dibuat menampilkan rencana dan struktur datanya,
  tanpa tombol palsu.
- **MIT.** Kode dan korpus yang dibundel dapat dijalankan, diubah, dan di-deploy sendiri.

## A. Publik, navigasi, dan tampilan

| Fitur | Status | Keterangan |
|---|---|---|
| Landing bilingual ID/EN | ✅ | Hero, tiga skenario, fitur, alur kerja, bagian pasca-PHK, privasi, harga, FAQ |
| Cek hak cepat di landing | ✅ | Hitung pesangon + UPMK + JKP per bulan langsung di perangkat, tanpa API key |
| Dashboard perkara | ✅ | Daftar, pencarian judul/nomor/pihak, jumlah dokumen & chat, buat perkara baru, arsip disembunyikan |
| Korpus publik (`/korpus`) | ✅ | Jelajah 5 regulasi, filter, pencarian BM25, tautan sumber resmi |
| Dokumentasi (`/docs`) | ✅ | Alur dasar, pemasangan kunci, self-deploy, menambah regulasi, batasan v1 |
| Arsitektur (`/arsitektur`) | ✅ | Diagram alur data dan batasan desain |
| Halaman legal | ✅ | Masuk (tanpa autentikasi), Kebijakan Privasi, Syarat & Ketentuan |
| Tema terang/gelap | ✅ | Tersimpan di pengaturan; default terang |
| Bahasa ID/EN | ✅ sebagian | Landing penuh ID/EN; tanggal ringkasan pasca-PHK mengikuti locale. Navigasi dan halaman perkara masih Indonesia |
| Command palette | ✅ | `Ctrl/⌘ + K` untuk mencari perkara, pasal, dan menu |
| Navigasi mobile | ✅ | Menu lipat; tanpa overflow horizontal pada 390 px |
| PWA / instalasi offline | ❌ | Belum ada manifest/service worker |

## B. Perkara, dokumen, dan pemahaman

| Fitur | Status | Keterangan |
|---|---|---|
| Perkara: buat, ubah, arsipkan, hapus | ✅ | Field: judul, nomor, forum, peran, perusahaan, pekerja, jabatan, ringkasan |
| Ringkasan perkara | ✅ | Data perkara, kesiapan berkas, aksi cepat, pasal paling relevan |
| Anggota perkara | ✅ lokal | Profil lokal (admin/anggota) dan tautan undangan; tanpa akun atau sinkronisasi server |
| Unggah dokumen | ✅ | PDF, TXT, MD; drag-and-drop; banyak file |
| Ekstraksi teks per halaman | ✅ | pdf.js di browser; teks disimpan per halaman untuk sitasi |
| Penampil dokumen per halaman | ✅ | Navigasi halaman, pencarian dalam berkas, hapus dokumen |
| OCR PDF hasil scan | ❌ | PDF tanpa lapisan teks ditolak dengan pesan; perlu OCR di luar aplikasi |
| Peta fakta 5 lapis | ✅ | Dokumen → halaman → pasal terkait → fakta → kesimpulan; hitungan lokal |
| Ekstraksi fakta dengan model | ✅ | Butuh API key; menyimpan pihak, tanggal, angka, klaim, dan celah bukti |
| Kronologi | ✅ | CRUD peristiwa (tanggal, judul, detail, sumber, bobot kunci/pendukung/latar) |
| Kronologi dari dokumen | ✅ | Satu panggilan model untuk mengusulkan peristiwa; butuh API key |
| Pencarian gabungan | ✅ | Cari fakta di dokumen perkara dan korpus pasal sekaligus |

## C. Chat dan model

| Fitur | Status | Keterangan |
|---|---|---|
| Provider | ✅ | OpenRouter, OpenAI, Gemini, DeepSeek, Groq, Ollama, LM Studio, custom OpenAI-compatible |
| Model default | ✅ | OpenRouter `google/gemini-2.5-flash`; daftar model bisa diketik bebas |
| Mode retrieval tanpa API key | ✅ | Menampilkan pasal paling relevan dengan chip sitasi |
| Pipeline AI | ✅ | Retrieval → draf → verifikasi (opsional, bisa dimatikan di Pengaturan) |
| Sitasi | ✅ | Chip `[S1]` membuka pasal/halaman sumber; klaim tanpa sitasi dibuang saat verifikasi |
| Indikator proses | ✅ | Tahap Ambil sumber → Draf → Verifikasi; badge model dan jumlah token |
| Kontrol | ✅ | Stop, bersihkan percakapan, `topK` 3–12, temperature 0–1 |
| Pengaturan kunci | ✅ | Kunci disimpan lokal di browser (tidak dienkripsi); base URL bisa diubah |
| Streaming token | ❌ | Jawaban muncul setelah tahap selesai; belum ada streaming per token |

## D. Hak pekerja

### Kalkulator pesangon

| Fitur | Status | Keterangan |
|---|---|---|
| 23 alasan PHK | ✅ | Matriks PP 35/2021 Pasal 41–57 (UP, UPMK, UPH, uang pisah) |
| Komponen | ✅ | UP, UPMK, penggantian hak 15% (opsional), sisa cuti, biaya pulang, uang pisah |
| Rincian per pasal | ✅ | Setiap baris menyebut dasar pasal; total bruto dan komponen |
| Pajak | ❌ | Kalkulator pesangon tidak menghitung PPh; pajak ada di navigator pasca-PHK |

### Navigator pasca-PHK

| Fitur | Status | Keterangan |
|---|---|---|
| JKP | ✅ | Rezim PP 6/2025 (60% × 6 bulan) untuk PHK sejak 7 Feb 2025; PP 37/2021 (45% × 3 + 25% × 3) untuk PHK lebih lama; batas upah Rp5 juta |
| Syarat JKP | ✅ | Masa iur ≥ 12 bulan dalam 24 bulan, cacat total tetap, sudah bekerja lagi, jenis PHK, dan syarat 6 bulan berturut-turut hanya untuk rezim lama |
| JHT | ✅ | Pencairan setelah masa tunggu 1 bulan; PPh 21 final atas JHT sekaligus |
| PPh 21 final pesangon | ✅ | Tarif progresif PP 68/2009 atas pesangon, UPMK, dan UPH |
| BPJS Kesehatan | ✅ | Jaminan 6 bulan tanpa iuran untuk peserta PPU yang di-PHK (Perpres 59/2024) |
| Lini masa tenggat | ✅ | 7 hari kerja surat penolakan, 30 hari kerja bipartit (bila menolak PHK), 1 bulan JHT, 6 bulan klaim JKP/BPJS, 12 bulan batas aman gugatan PHI |
| Daya tahan dana | ✅ | Runway bulanan dari tabungan + pesangon bersih + JHT + JKP |
| Checklist berkas | ✅ | 10 item (KTP, kartu BPJS, surat PHK, paklaring, rekening, NPWP, slip, SIAPkerja, JMO, PK/PP/PKB) |
| Salin ringkasan & cetak | ✅ | Ringkasan teks siap tempel; CSS cetak |
| Tautan resmi | ✅ | SIAPkerja, BPJS Ketenagakerjaan, BPJS Kesehatan |
| Ganti rugi PKWT Pasal 62 | ❌ | Disebut sebagai catatan, belum dihitung ke total |

## E. Dokumen keluar, analisis, dan penyelesaian

| Fitur | Status | Keterangan |
|---|---|---|
| Draf surat | ✅ | 7 template: SP1, somasi, gugatan PHI, jawaban, eksepsi, bipartit, resign |
| Variabel template | ✅ | Isi identitas, perusahaan, tanggal, fakta; sunting isi; salin; cetak |
| Penyuntingan model | ✅ | Model merapikan draf; butuh API key |
| Ekspor DOCX/PDF | ❌ | Hanya salin dan cetak (print) |
| Analisis hukum | ✅ | 4 tab: matriks sengketa, keabsahan PHK, celah bukti, risiko; butuh API key |
| Argumen | ✅ | CRUD argumen (klaim, dasar pasal, bukti, kelemahan); susun 4–6 argumen dengan model |
| Persiapan saksi | ✅ | Daftar saksi, sumber keterangan, checklist per saksi, dossier dengan model |
| Cari fakta & pasal | ✅ | Pencarian lokal dokumen + korpus |
| Bipartit (`/bp`) | ✅ | Para pihak, pokok masalah, log pertemuan, hitung mundur 30 hari kerja (UU 2/2004 Pasal 3), status dan langkah lanjut, risalah isi minimum Pasal 6 → Draf; tanpa API key |
| Mediasi (`/md`) | ✅ | Pencatatan, pelimpahan, sidang, anjuran dan jawaban; tenggat UU 2/2004 Pasal 10, 13 ayat (2) huruf b–e, 15; "dianggap menolak" bila lewat; tanpa API key |
| Sidang PHI (`/ps`) | ✅ | Data perkara, sidang per agenda dengan tautan transkrip, putusan; tenggat UU 2/2004 Pasal 89, 103, 110 (hadir/tidak hadir); peringatan risalah mediasi (Pasal 83); tanpa API key |
| Bukti (`/bb`) | ✅ | Katalog bukti P/T (jenis, asal, dokumen dan halaman, status ada/perlu salinan/sengketa); matriks bukti × klaim dengan penanda celah; salin dan cetak daftar bukti; tanpa API key |
| Checklist (`/pt`) | ✅ | Templat per tahap (PHK, bipartit, mediasi, PHI) dengan dasar pasal dari korpus; centang, penanggung jawab, tenggat manual atau otomatis dari modul tahap; langkah tambahan; salin dan cetak |
| Risalah & PB (`/ba`) | ✅ | Risalah bipartit per pertemuan → Draf; draf Perjanjian Bersama (bipartit atau mediasi) dengan butir manual atau dari kalkulator pesangon, peringatan isian kosong, salin, cetak, simpan ke Draf; langkah pendaftaran ke PHI (UU 2/2004 Pasal 7 dan 13 ayat (1)); tanpa API key |

Rute lama `/su`, `/sm`, `/t`, `/kd` dialihkan ke halaman terdekat (`/r`, `/bs`, `/ba`, `/d`).

## F. Rekaman dan transkrip

| Fitur | Status | Keterangan |
|---|---|---|
| Unggah audio | 🧪 | Satu file per proses |
| Model Whisper | 🧪 | Tiny (~150 MB), Base (~290 MB), Small (~970 MB) via transformers.js |
| Bahasa | 🧪 | Indonesia atau Inggris |
| Transkripsi lokal | 🧪 | WASM di worker; runtime dari jsDelivr, model dari Hugging Face, di-cache setelah unduhan pertama |
| Timestamp & segmen | 🧪 | Setiap segmen menjadi halaman dokumen transkrip agar bisa disitasi |
| Ekspor SRT | ✅ | Unduh transkrip ber-timestamp |
| Cari & kutip transkrip | ✅ | Transkrip diperlakukan sebagai dokumen perkara |
| Diarisasi / label pembicara | ❌ | Pembicara belum dibedakan |
| Voiceprint biometrik | ❌ | Sengaja tidak dibuat |

## G. Data, privasi, dan admin

| Fitur | Status | Keterangan |
|---|---|---|
| Penyimpanan | ✅ | State inti di IndexedDB (`keyval-store`); sebagian modul (argumen, saksi, analisis, anggota, fakta, input pasca-PHK) di localStorage per kunci |
| Tanpa akun wajib/telemetri | ✅ | Akun opsional untuk sinkron; tanpa masuk tidak ada panggilan ke server aplikasi; permintaan AI langsung ke provider pilihan pengguna |
| Kunci API | ⚠️ | Disimpan apa adanya di browser; tidak dienkripsi |
| Ekspor/impor workspace | ✅ | Pengaturan → Cadangan: satu berkas JSON (state IndexedDB + data modul di localStorage, tanpa API key); opsi enkripsi frasa sandi (PBKDF2 + AES-GCM di browser); impor dengan validasi skema, pratinjau jumlah, pilihan gabung (tidak menimpa) atau ganti semua dengan konfirmasi; estimasi kuota penyimpanan dan peringatan bila > 80% |
| Akun & sinkron (`/akun`) | ✅ (butuh aktivasi server) | Opsional. Daftar/masuk dengan email + kata sandi (belum ada reset lewat email), sinkron perkara antar perangkat (D1 + R2 lewat Pages Functions), pilih versi saat konflik, hapus akun; tanpa server aplikasi tetap lokal. Lihat `docs/SERVER.md` |
| Enkripsi data lokal | ❌ | Belum ada |
| Reset semua data | ✅ | Menghapus localStorage dan database IndexedDB |
| Admin perangkat (`/admin`) | ✅ | Jumlah perkara, perkiraan ukuran penyimpanan (hanya localStorage), kesehatan korpus |
| Sinkronisasi antar perangkat | ❌ | Sengaja belum ada di v1 |

## H. Korpus dan pencarian

**459 sumber = 456 pasal + 3 ringkasan putusan PHI.**

| Regulasi | Cakupan | Jumlah | Status parse |
|---|---|---|---|
| UU 13/2003 Ketenagakerjaan | Hampir seluruh pasal | 193 | penuh |
| PP 35/2021 PKWT, alih daya, waktu kerja, PHK | Seluruh pasal relevan | 66 | penuh |
| UU 2/2004 PPHI | Seluruh pasal | 126 | penuh |
| UU 6/2023 Cipta Kerja | Lampiran Pasal 81 (klaster ketenagakerjaan) | 71 item | sebagian |
| Putusan PHI | 3 ringkasan amar + tautan PDF resmi | 3 | ringkas |

| Fitur | Status | Keterangan |
|---|---|---|
| Pencarian BM25 | ✅ | Stopword Indonesia, bonus frasa, boost topik (PKWT, pesangon, SP, pensiun, sakit, uang pisah) |
| Penanda perubahan | ✅ | 57 pasal UU 13/2003 ditandai diubah UU 6/2023 |
| Tautan sumber | ✅ | Setiap regulasi menaut ke JDIH resmi |
| Kesehatan korpus | ✅ | Halaman admin menampilkan jumlah pasal dan status parse per regulasi |
| Pembaruan otomatis | ❌ | Korpus dibangun manual lewat skrip; belum ada pemantau perubahan regulasi |
| Cakupan UU 6/2023 utuh | ❌ | Baru klaster Pasal 81 |
| Peraturan turunan lain | ❌ | PP 37/2021, PP 6/2025, PP 68/2009, Permenaker 4/2022, Perpres 59/2024 dihitung di kode tetapi belum masuk korpus |

Copy di README, landing, Docs dan admin kini menyebut “459 sumber (456 pasal + 3 ringkasan putusan)”.
Dasar setiap angka di kalkulator dan navigator tercatat di [LEGAL-SOURCES.md](LEGAL-SOURCES.md).

## I. Infrastruktur dan mutu

| Aspek | Status | Keterangan |
|---|---|---|
| Stack | ✅ | Vite 8, React 19, TypeScript 7, CSS kustom, hash router |
| Library | ✅ | pdf.js, idb-keyval, lucide-react; transformers.js dimuat dari CDN saat rekaman dipakai |
| Build | ✅ | `tsc -b && vite build`; dist ~2,6 MB; pdf.js dan Whisper di-lazy-load |
| Deploy | ✅ | Cloudflare Pages (`kerja-ai.pages.dev`); domain `kerja-ai.cv` disiapkan |
| Skrip korpus | ✅ | `build-corpus.py`, `build-uu6.py`, `build-data.mjs`, `real-proxy.mjs` (uji provider) |
| Lint | ⚠️ | `npm run lint` (oxlint) berjalan tetapi keluar 1 karena 13 warning React hooks/Fast Refresh; belum bersih |
| Tes otomatis | ❌ | Belum ada unit test, E2E, atau CI |
| Dokumentasi | ✅ | README, `docs/BLUEPRINT.md`, `docs/VERIFICATION.md`, `docs/FEATURES.md`, `docs/ROADMAP.md` |
| Lisensi | ✅ | MIT |

## Yang sengaja tidak ada di v1

- Server aplikasi, akun, multi-tenant, atau dashboard admin pusat.
- Telemetri, analytics, iklan, atau pelacakan.
- Voiceprint biometrik dan diarisasi pembicara.
- OCR bawaan untuk PDF hasil scan.
- Ekspor DOCX/PDF.
- Nasihat hukum otomatis tanpa sitasi.
- Langganan berbayar atau paywall fitur inti.
