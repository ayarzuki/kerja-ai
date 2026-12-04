# Blueprint — Kerja AI

Catatan riset, keputusan produk, dan pemetaan dari aplikasi acuan publik ke domain
ketenagakerjaan. Dokumen ini sengaja memisahkan **observasi**, **inferensi**, dan **pilihan desain**.

## 1. Target observasi

| | |
|---|---|
| Landing | `https://perkara.ai` (HTML publik, bilingual ID/EN) |
| Aplikasi | `https://app.perkara.ai` (SPA Vite, publik tanpa login sampai layar masuk) |
| Berkas dianalisis | 149 berkas JS, 6,1 MB teks, 1.127.893 AST node |
| Alat | REA 6.7.0 `analyze-javascript-application` (statis, tanpa eksekusi) |
| Evidence | `ev_969cc5e0a64bd6eb4e1ea6ad275d6eaeb5cc9ccd312a5ea31a19915283e2ec6a` |
| Digest artefak | `834ba56860e60b103eceae58ec4b524f3872b0cce26f8ea778e66279cd8d7b57` |

**Batas:** analisis statis; tidak ada eksekusi kode, tidak ada kredensial, tidak ada data
pengguna yang diambil. Semua temuan berasal dari bundel publik yang diunduh browser mana pun.

## 2. Observasi struktural (fakta)

- Router memakai 69 entri `path`, dengan pola ruang perkara `#/p/:perkaraId/<kode>`.
  Kode rute: `c`, `d`, `pm`, `ps`, `su`, `kd`, `dw`, `k`, `t`, `ba`, `bb`, `da`, `an`, `sd`,
  `ar`, `bs`, `bap`, `pc`, `r`, `pt`, `sm`, `s`, `a`, `ph`.
- Halaman publik: `/`, `/login`, `/dashboard`, `/admin`, `/arsitektur`, `/ketentuan`,
  `/kebijakan-privasi`, `/docs`, dan rangkaian `/marketing/*`.
- Nama chunk mengungkap modul: `AdminPage`, `AnggotaPage`, `ArgumenPage`, `BedahSaksiPage`,
  `BeritaAcaraPage`, `DakwaanAnalisisPage`, `DaftarBuktiPage`, `DataJaringanPage`,
  `DokumenPage`, `PemahamanPage`, `PersidanganPage`, `RekamanPage`, `SuaraWorkspace`,
  `VoiceprintDossier`, `PetaKasusPage`, `TrialSearchView`.
- Kontrak API sisi klien: `/perkara`, `/perkara/{id}/dokumen`, `/sidang`, `/dossier`,
  `/bedah-saksi`, `/saksi-meringankan`, `/voiceprints`, `/trials/recordings`,
  `/argumen/eksepsi`, `/pencarian/berkas`, `/ringkasan`, `/daftar-bukti`,
  `/koreksi-data/kapsi`, `/media-ingest/stage`.
- Autentikasi: Firebase (identitytoolkit) + reCAPTCHA; ada `auth.perkara.ai`.
- Tema: `--pk-background: 150 49% 14%` (hijau hutan), `--pk-primary: 44 70% 46%` (emas),
  `--pk-foreground: 42 38% 93%` (krem). Font: IBM Plex Sans (UI), Libre Baskerville (display).
- Landing menjual: baca berkas 5 lapis, jawaban multi-agen terverifikasi, transkrip sidang +
  voiceprint, bedah saksi, pencarian fonetik, enkripsi AES-256-GCM, data di Indonesia,
  harga bulanan per perkara + pro bono.

**Inferensi (bukan fakta):** arsitektur asli kemungkinan SPA + API terpisah + Firebase Auth +
penyimpanan objek; pemrosesan OCR/audio di backend. Tidak diverifikasi dan tidak diperlukan
untuk membangun produk baru.

## 3. Yang diadopsi, bukan disalin

Kode dan aset perkara.ai **tidak** dipakai. Yang diadopsi adalah pola produk dan bahasa visual,
lalu diterjemahkan ulang untuk domain berbeda:

| Pola acuan | Terjemahan di Kerja AI |
|---|---|
| Ruang perkara dengan sub-rute pendek | Sama, tetapi modul ketenagakerjaan (pesangon, draf surat) jadi warga kelas satu |
| 5 lapis berkas→sintesis | Sama, dengan hitungan layer transparan |
| Multi-agen + buang klaim tanpa sumber | Draf → verifikator; penanda `[S#]` divalidasi terhadap sumber nyata |
| Bedah saksi 6 kategori | Sama (posisi, ambil, serang, jangan dibuka, de auditu, silang) |
| Sidang/rekaman/voiceprint | Kerangka jujur; belum memproses audio di v1 |
| Kunci per perkara + enkripsi | Ditinggalkan: model local-first tanpa server, jadi tidak ada data pusat untuk dilindungi |
| Harga per perkara | Ditinggalkan: MIT, pengguna hanya membayar token |

## 4. Keputusan produk

1. **Local-first, tanpa backend.** Menghapus seluruh biaya tetap dan permukaan risiko. Trade-off:
   tidak ada kolaborasi nyata antar perangkat di v1.
2. **BYO key.** Satu klien kompatibel OpenAI; provider dipilih di UI. Ollama = biaya token nol.
3. **Korpus dibundel.** 459 sumber hasil parsing PDF resmi (UU 13/2003, UU 6/2023 klaster naker, PP 35/2021, UU 2/2004) + 3 ringkasan amar putusan PHI.
   Pencarian dan kalkulator bekerja tanpa model.
4. **Sitasi yang bisa diverifikasi.** Penanda inline → chip → drawer → teks pasal → tautan JDIH.
5. **Placeholder jujur.** Modul audio/voiceprint tidak berpura-pura; setiap halaman menyebut
   status dan struktur datanya.

## 5. Batas korpus

- PP 35/2021: 66 pasal (lengkap), teks hasil OCR dengan perbaikan artefak.
- UU 13/2003: 193 pasal (lengkap).
- UU 2/2004: 126 pasal (lengkap), salinan Bahasa Indonesia.
- Belum termasuk: UU 6/2023 utuh, UU 21/2000, PP 36/2021 (PDF-nya hasil scan), putusan MA,
  peraturan daerah, konvensi ILO yang diratifikasi.
- Perhitungan pesangon memakai matriks Pasal 41–57; komponen 15% ditandai sebagai praktik
  berdasarkan UU 13/2003 Pasal 156 ayat (4), dapat dimatikan pengguna.

## 6. Verifikasi yang dijalankan

- `npm run build` → TypeScript bersih, bundel produksi.
- Uji browser: landing, dashboard, 14 item sidebar perkara, chat mode retrieval + 9 sitasi,
  kalkulator (perubahan alasan PHK mengubah total), korpus (pencarian "pesangon"), pembaca
  dokumen, pemahaman 5 lapis, halaman kerangka. Konsol tanpa error.
- Uji pipeline AI dengan server mock kompatibel OpenAI (draf + verifikator + streaming) —
  lihat `docs/VERIFICATION.md`.

## 7. Peta jalan

1. ~~Transkripsi audio via Whisper lokal~~ — selesai (transformers.js dari CDN, fp32, timestamps).
2. Diarization + antrean verifikasi speaker manual (tanpa biometrik permanen).
3. OCR untuk PDF scan (tesseract.js) dengan deteksi halaman kosong.
4. Ekspor/impor perkara (zip JSON) dan ekspor daftar bukti.
5. Sinkronisasi opsional (Supabase/Postgres) dengan kontrak `Case/Doc/ChatMsg/Cite` yang sudah ada.
6. UU 6/2023 dan putusan terpilih sebagai paket korpus tambahan.
