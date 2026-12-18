# Roadmap Kerja AI

Terakhir diperbarui: **18 Desember 2026** (setelah v1.1).

Arah: ruang kerja hukum ketenagakerjaan Indonesia yang **bisa diaudit, lokal-first, gratis, dan
jujur tentang batasnya**. Prioritas bukan menambah tombol, tetapi membuat setiap modul yang
sudah dijanjikan benar-benar bekerja dan dapat dipertanggungjawabkan sumbernya.

Cara membaca prioritas:

- **P0 — sekarang.** Menjaga kepercayaan: tes, akurasi hukum, rilis.
- **P1 — berikutnya.** Melengkapi alur penyelesaian dan kedalaman dokumen.
- **P2 — nanti.** Peningkatan pengalaman, distribusi, dan komunitas.
- Ukuran: **S** (≤ 1 hari), **M** (beberapa hari), **L** (1–2 minggu), **XL** (lebih).

Tidak ada tanggal rilis tetap; sebuah milestone selesai bila kriteria selesainya terpenuhi.

## Ringkasan

| # | Inisiatif | Prioritas | Ukuran | Hasil utama |
|---|---|---|---|---|
| 1 | CI + test suite | P0 | M | PR tidak bisa merge bila build/tes merah |
| 2 | Register sumber hukum + koreksi copy | P0 | S | Setiap aturan punya sumber, tanggal cek, dan tes |
| 3 | Domain `kerja-ai.cv` + metadata rilis | P0 | S | HTTPS aktif, canonical/OG benar |
| 4 | Perbaikan kecil (Members, admin, a11y, bundle) | P0 | S–M | Tidak ada tombol palsu/statistik menyesatkan |
| 5 | Modul Bipartit | P1 | L | Pengganti `/bp` yang fungsional |
| 6 | Modul Mediasi Disnaker | P1 | L | Pengganti `/md` |
| 7 | Modul Sidang PHI | P1 | L | Pengganti `/ps` |
| 8 | Bukti + checklist per tahap | P1 | M | Matriks bukti dan `/bb`, `/pt` fungsional |
| 9 | Risalah & Perjanjian Bersama | P1 | M | Generator `/ba` dari data perkara |
| 10 | Korpus v2 | P1 | L | UU 6/2023 utuh + peraturan turunan + provenance |
| 11 | OCR & anotasi dokumen | P1 | L | PDF scan terbaca, kutipan halaman bisa ditandai |
| 12 | Ekspor/impor workspace | P1 | M | Data lokal bisa dipindah dan dicadangkan |
| 13 | Draf DOCX/PDF + verifikasi per klaim | P2 | L | Dokumen siap pakai, klaim tanpa sumber ditandai |
| 14 | ASR lanjutan (pembicara, WebGPU, resume) | P2 | L | Transkrip sidang lebih usable |
| 15 | PWA, i18n penuh, aksesibilitas | P2 | M | Bisa dipasang offline dan dipakai semua orang |
| 16 | Komunitas, rilis, tata kelola | P2 | S–M | Kontribusi dan rilis berkelanjutan |
| 17 | Riset sinkronisasi E2EE (opsional) | P2 | XL | Sinkron antar perangkat tanpa server pusat |

---

## P0 — Sekarang

### 1. CI dan test suite (M)

**Kenapa.** Belum ada test otomatis maupun CI. Dua PR eksternal terakhir sama-sama memasukkan
kembali metadata C2PA di favicon dan satu di antaranya membawa aturan JKP yang sudah usang.
Build hijau saja tidak cukup.

**Lingkup.**

- GitHub Actions: `npm ci`, `npm run lint`, `npm run build`, unit test, smoke E2E.
- Unit test (Vitest): matriks 23 alasan pesangon, rezim JKP per tanggal PHK, tarif PPh 21 final,
  `grep`/assert tidak ada string `c2pa` di aset, pencarian korpus (snapshot 10 kueri kunci).
- E2E (Playwright): landing, dashboard → pasca-PHK (tanggal baru vs lama), chat tanpa API key
  menghasilkan sitasi, unggah PDF contoh, rute placeholder, alias rute lama.
- Cek ukuran aset dan kegagalan 404 pada build produksi.

**Selesai bila.** PR tidak bisa di-merge saat CI merah; test menangkap minimal satu regresi
hukum dan satu regresi favicon.

### 2. Register sumber hukum dan koreksi copy (S)

**Kenapa.** Putusan dan perubahan aturan harus bisa dilacak. Saat ini beberapa teks belum
konsisten dengan isi korpus dan kode.

**Lingkup.**

- `docs/LEGAL-SOURCES.md`: per aturan/angka → sumber resmi (JDIH), pasal, tanggal verifikasi,
  catatan perubahan. Minimal: PP 35/2021, UU 13/2003, UU 2/2004, UU 6/2023, PP 37/2021,
  PP 6/2025, PP 68/2009, Permenaker 4/2022, Perpres 59/2024.
- Perbaiki komentar kepala `pascaphk.ts` yang masih menyebut syarat 6 bulan berturut-turut
  tanpa kualifikasi rezim.
- Samakan angka: “459 pasal” → “459 sumber (456 pasal + 3 ringkasan putusan)” di README,
  landing, Docs, dan meta korpus; sebut UU 6/2023 di daftar regulasi README.
- Tambah catatan “diverifikasi pada” di halaman korpus/admin.

**Selesai bila.** Setiap angka hukum di UI dapat dilacak ke satu baris register; tidak ada
komentar kode yang bertentangan dengan perilaku.

### 3. Domain dan metadata rilis (S)

- Selesaikan pergantian nameserver di ola.cv ke Cloudflare (`love.ns.cloudflare.com`,
  `razvan.ns.cloudflare.com`), verifikasi kedua domain Pages, dan sertifikat HTTPS.
- Redirect `www.kerja-ai.cv` → `https://kerja-ai.cv` (Redirect Rule; token saat ini belum
  punya izin Rules, jadi lakukan dari dashboard atau token baru).
- Canonical, `og:url`, `og:image`, `twitter:card`, `robots.txt`, `sitemap.xml` sederhana.
- Perbarui README: URL live, domain, dan tautan docs.

**Selesai bila.** `https://kerja-ai.cv` dan `https://www.kerja-ai.cv` 200/301 benar, cert valid,
dan metadata menunjuk domain kanonis.

### 4. Perbaikan kecil yang sudah ditemukan (S–M)

- **Members:** ada dua tombol simpan; “Simpan” di footer hanya menutup modal. Sisakan satu
  tombol “Tambah” yang benar-benar menambah anggota.
- **Admin:** kartu “Penyimpanan” hanya menghitung localStorage, bukan IndexedDB; hitung
  keduanya atau beri label jelas.
- **Aksesibilitas:** target sentuh mobile ≥ 44 px, perbaiki microcopy < 11 px, fokus keyboard
  terlihat, `aria-label` pada tombol ikon.
- **Performa:** pecah bundle rute (index ~916 kB) dengan `import()` per halaman; jaga anggaran
  initial JS.
- **Copy:** istilah “voiceprint” di halaman batasan dipertahankan sebagai “tidak dibuat”,
  bukan fitur.

**Selesai bila.** Tidak ada tombol tanpa aksi, statistik admin tidak menyesatkan, dan skor
aksesibilitas dasar (kontras, target, fokus) lolos pemeriksaan manual.

---

## P1 — Berikutnya

### 5–9. Alur penyelesaian: dari kerangka menjadi alat kerja

Empat rute `/bp`, `/md`, `/ps`, `/ba`, `/pt`, `/bb` adalah placeholder. Urutan pengerjaan
mengikuti alur hukum: **Bipartit → Mediasi → PHI**, dengan bukti, checklist, dan risalah
sebagai pendamping.

#### 5. Bipartit (`/bp`) — L

- Data: pertemuan (tanggal, tempat, peserta, usulan pekerja/pengusaha, hasil), status
  (sepakat/gagal/ditolak berunding), tenggat 30 hari kerja sejak perundingan pertama.
- Hitung mundur hari kerja (Senin–Jumat; hari libur nasional belum dihitung — dokumentasikan).
- Buat risalah dari data pertemuan; tautkan ke dokumen dan draf.
- Tanpa API key tetap berfungsi (form dan hitungan lokal).

**Selesai bila.** Pengguna bisa mencatat beberapa pertemuan, melihat sisa hari kerja, dan
mengekspor risalah; data bertahan setelah reload; ada unit test hitungan hari kerja.

#### 6. Mediasi Disnaker (`/md`) — L

- Pencatatan perselisihan (nomor, tanggal, instansi), sidang mediasi (tanggal, mediator,
  catatan), anjuran tertulis, tenggat jawaban 10 hari kerja, hasil (sepakat → PB, gagal → PHI).
- Tautan ke kronologi dan dokumen; pengingat tenggat di ringkasan perkara.

**Selesai bila.** Status mediasi terlihat di ringkasan perkara; tenggat jawaban dihitung dan
diuji; hasil bisa diteruskan ke modul PHI.

#### 7. Sidang PHI (`/ps`) — L

- Agenda sidang (gugatan, jawaban, replik, duplik, bukti, saksi, putusan), peserta, catatan,
  hasil; target putusan 50 hari kerja sejak sidang pertama.
- Tautan ke rekaman/transkrip per sesi.

**Selesai bila.** Sesi sidang bisa dicatat dan ditautkan ke transkrip; hitungan 50 hari kerja
tampil; ada test.

#### 8. Bukti (`/bb`) dan checklist (`/pt`) — M

- Katalog bukti P/T dengan jenis, asal, halaman, status (ada/perlu salinan/sengketa).
- Matriks bukti × klaim/hak yang dituntut, penanda celah.
- Checklist per tahap (PHK, bipartit, mediasi, PHI) dengan penanggung jawab dan tenggat;
  ekspor/cetak.
- Ganti placeholder `/bb` dan `/pt`; pertahankan alias rute lama.

**Selesai bila.** Bukti bisa dikaitkan ke klaim dan halaman dokumen; checklist bisa dicentang
dan dicetak; data tersimpan lokal.

#### 9. Risalah & Perjanjian Bersama (`/ba`) — M

- Template risalah bipartit, risalah mediasi, dan PB; isi otomatis dari data perkara,
  pertemuan, dan kalkulator.
- Daftar periksa pendaftaran PB ke PHI (Pasal 7 UU 2/2004).
- Cetak/salin; ekspor dokumen menyusul di P2.

**Selesai bila.** Risalah dan PB bisa dihasilkan dari data yang sudah ada tanpa mengetik ulang;
nominal dari kalkulator konsisten; ada test snapshot isi.

### 10. Korpus v2 — L

**Kenapa.** Korpus baru mencakup 456 pasal + 3 putusan. Banyak aturan yang dipakai kalkulator
belum ada teksnya di korpus, dan UU 6/2023 baru klaster Pasal 81.

**Lingkup.**

- UU 6/2023 klaster ketenagakerjaan utuh (bukan hanya daftar perubahan Pasal 81).
- Tambah teks resmi: PP 37/2021, PP 6/2025, PP 68/2009, Permenaker 4/2022, Perpres 59/2024
  (dan dokumen lain yang divalidasi).
- Provenance: URL JDIH, tanggal unduh, checksum, versi parser; changelog korpus.
- Penanda “diubah/dicabut/ditambah” yang akurat; filter “hanya yang berlaku”.
- Batch ringkasan putusan PHI tambahan (tanpa data pribadi; amar + tautan PDF resmi).
- Test parser: jumlah pasal minimum per regulasi, tidak ada pasal kosong/duplikat.

**Selesai bila.** Setiap aturan yang dihitung di kode punya teks di korpus; admin menampilkan
status dan tanggal verifikasi; `npm run corpus` deterministik.

### 11. OCR dan anotasi dokumen — L

- Deteksi PDF tanpa lapisan teks; tawarkan OCR lokal (mis. tesseract.js) dengan peringatan
  ukuran/kecepatan; halaman hasil OCR ditandai keyakinan rendah.
- Antrean koreksi teks per halaman; simpan riwayat koreksi.
- Anotasi/highlight halaman dan tautan langsung dari sitasi ke halaman + sorotan.
- Tetap tanpa server: semua di perangkat.

**Selesai bila.** PDF scan contoh menghasilkan teks yang bisa dicari; halaman rendah keyakinan
bisa dikoreksi; sitasi mengarah ke halaman yang benar.

### 12. Ekspor/impor workspace — M

- Ekspor zip: JSON state + berkas dokumen asli + metadata versi.
- Impor dengan validasi skema dan konfirmasi; tidak menimpa tanpa persetujuan.
- Opsional: cadangan terenkripsi frasa sandi (WebCrypto, AES-GCM) — kunci tidak pernah dikirim.
- Tampilkan estimasi kuota penyimpanan dan peringatan bila mendekati batas browser.

**Selesai bila.** Ekspor dari satu browser, impor ke browser bersih menghasilkan perkara,
dokumen, chat, dan draf yang sama; ada test round-trip.

---

## P2 — Nanti

### 13. Draf siap pakai dan verifikasi per klaim — L

- Ekspor DOCX dan PDF (pustaka lokal, tanpa server).
- Draf yang benar-benar grounded: fakta perkara + template + pasal; setiap kalimat normatif
  membawa sitasi.
- Verifikasi per klaim: sorot kalimat tanpa sumber, tampilkan keyakinan dan sumber; jangan
  hanya membuang klaim.
- Harness evaluasi: set pertanyaan hukum Indonesia, ukur sitasi benar/salah dan halusinasi
  lintas provider.

**Selesai bila.** Draf bisa diunduh DOCX/PDF; UI menandai klaim tanpa sumber; laporan evaluasi
tersimpan di repo.

### 14. ASR lanjutan — L

- Label pembicara (diarisasi) lokal; koreksi nama per pembicara.
- WebGPU dan model lebih besar; pemotongan audio panjang, progres, dan lanjutkan.
- Editor transkrip dengan timestamp yang bisa dikoreksi; ekspor SRT/VTT.
- Tetap **tanpa voiceprint** biometrik.

**Selesai bila.** Rekaman sidang multi-pembicara menghasilkan segmen berlabel yang bisa
dikoreksi dan dikutip; audio panjang tidak gagal karena memori.

### 15. PWA, i18n penuh, aksesibilitas — M

- Manifest + service worker: shell dan korpus tersedia offline; alur pembaruan yang jelas.
- Terjemahan EN untuk halaman perkara (bukan hanya landing) atau tandai jelas halaman yang
  baru tersedia dalam Indonesia.
- Audit WCAG AA: kontras, fokus, urutan tab, label ARIA, target sentuh.
- Anggaran performa dan pemecahan bundel per rute.

**Selesai bila.** Aplikasi bisa dipasang dan dibuka offline untuk fitur inti; audit a11y
utama tidak menyisakan pelanggaran serius.

### 16. Komunitas, rilis, dan tata kelola — S–M

- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, template issue/PR, `SECURITY.md`.
- Changelog dan tag rilis (v1.2, v1.3, …), catatan revisi hukum per rilis.
- Label “good first issue”; panduan menambah regulasi dan putusan.
- Kebijakan kontribusi data: hanya sumber resmi, tanpa data pribadi.
- Keberlanjutan tanpa paywall (donasi/sukarela bila perlu).

**Selesai bila.** Kontributor baru bisa mengirim PR pertama mengikuti panduan; setiap rilis
punya changelog dan daftar perubahan hukum.

### 17. Riset sinkronisasi E2EE — XL (opsional)

- Hanya riset/spike: sinkron antar perangkat dengan enkripsi ujung ke ujung, atau server
  self-host opsional untuk tim.
- Syarat: tetap local-first, tanpa akun wajib, tanpa telemetri, data tetap milik pengguna.
- Keputusan go/no-go setelah ada kebutuhan nyata dari pengguna.

---

## Tidak direncanakan

- SaaS multi-tenant dengan akun dan langganan sebagai default.
- Voiceprint biometrik atau identifikasi pembicara berbasis sidik suara.
- Nasihat hukum otomatis tanpa sitasi atau tanpa peringatan “bukan nasihat hukum”.
- Marketplace pengacara, iklan, atau pelacakan pengguna.
- Paywall untuk pencarian pasal, kalkulator, atau navigator pasca-PHK.
- Publikasi ulang teks putusan lengkap yang memuat data pribadi.

## Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Aturan berubah (PP/UU baru) | Register sumber + tanggal verifikasi + changelog + tes angka |
| Model berhalusinasi | Retrieval dulu, verifikasi, sitasi wajib, harness evaluasi |
| Data pribadi bocor | Local-first, tanpa telemetri, peringatan kunci API plaintext, ekspor terenkripsi opsional |
| Kuota penyimpanan browser | Estimasi kuota, ekspor/impor, kompresi dokumen |
| Cakupan melebar tanpa penyelesaian | Placeholder jujur, definition of done, satu modul sampai selesai |
| Regresi diam-diam | CI + unit + E2E, cek 404 dan ukuran aset |

## Definition of done (untuk setiap fitur)

1. Berjalan nyata — bukan tombol atau halaman kosong.
2. Bisa dipakai tanpa API key bila bersifat lokal (kecuali fitur yang memang memanggil model).
3. Sumber hukum atau halaman dokumen bisa dibuka dari UI.
4. Ada test yang relevan atau alasan tertulis bila belum bisa diuji.
5. Data bertahan setelah reload; tidak ada kehilangan data.
6. Status di `docs/FEATURES.md` diperbarui (✅ / 🧪 / 🧱 / ❌).
7. Tidak menambah telemetri atau ketergantungan server baru tanpa keputusan eksplisit.

## Urutan PR yang disarankan

1. `ci: workflows + vitest + playwright smoke`
2. `docs: LEGAL-SOURCES + koreksi copy 459 sumber`
3. `fix: Members satu tombol, admin storage, target sentuh`
4. `feat: modul bipartit`
5. `feat: mediasi Disnaker`
6. `feat: sidang PHI`
7. `feat: bukti + checklist`
8. `feat: risalah & PB`
9. `corpus: v2 + provenance`
10. `feat: OCR + anotasi`
11. `feat: ekspor/impor workspace`
12. lanjut ke P2
