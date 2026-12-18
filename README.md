# Kerja AI

**Demo:** https://kerja-ai.pages.dev · **Repo:** https://github.com/ayarzuki/kerja-ai · **Lisensi:** MIT

Asisten berkas dan analisis hukum **ketenagakerjaan Indonesia** — open source, local-first, tanpa server.

Kerja AI membaca dokumen perkara (PKWT, surat PHK, SP, BAP, slip upah), mencocokkannya dengan
korpus regulasi yang dibundel (UU 13/2003, UU 6/2023 klaster ketenagakerjaan, PP 35/2021, UU 2/2004 —
459 sumber: 456 pasal + 3 ringkasan putusan PHI), lalu menjawab
dengan **sitasi pasal yang bisa dibuka sendiri**. Satu agen menyusun, satu agen memverifikasi.

> Alat riset dan produktivitas. Bukan nasihat hukum, bukan pengganti advokat.

## Kenapa berbeda

- **Local-first.** Dokumen, chat, dan perkara tersimpan di IndexedDB browser. Tidak ada akun,
  tidak ada backend, tidak ada telemetri.
- **BYO token.** Anda memakai kunci provider sendiri (OpenRouter, OpenAI, Gemini, DeepSeek, Groq)
  atau model lokal (Ollama/LM Studio) tanpa biaya token. Perangkat lunak ini MIT dan gratis.
- **Bukti, bukan klaim.** Setiap jawaban membawa chip sitasi `[S1]` → pasal asli. Klaim tanpa
  sumber dibuang pada tahap verifikasi.
- **Korpus ikut aplikasi.** Pencarian pasal dan kalkulator pesangon bekerja offline, tanpa API key.

## Fitur v1

| Modul | Status |
|---|---|
| Landing, dashboard, 60+ rute perkara | ✅ |
| Unggah PDF + ekstraksi teks per halaman (pdf.js) | ✅ |
| Chat bersitasi + pipeline draf → verifikasi | ✅ |
| Korpus 459 sumber (456 pasal + 3 ringkasan putusan) + pencarian BM25 lokal | ✅ |
| Kalkulator pesangon PP 35/2021 (UP, UPMK, UPH, uang pisah) | ✅ |
| Navigator pasca-PHK: JKP (PP 6/2025), JHT, PPh 21 final pesangon/JHT, BPJS Kesehatan 6 bulan, lini masa tenggat, daya tahan dana, checklist berkas | ✅ |
| Draf surat (SP, somasi, gugatan PHI, jawaban, eksepsi, bipartit, resign) | ✅ |
| Peta fakta, kronologi, analisis, argumen, persiapan saksi | ✅ |
| Rekaman sidang → transkrip lokal (Whisper WASM, timestamp, SRT) | ✅ beta — tanpa diarization |
| Bipartit, mediasi Disnaker, sidang PHI, bukti, risalah & Perjanjian Bersama, checklist | 🧱 kerangka jujur |

Inventaris lengkap per modul (termasuk batasan): [docs/FEATURES.md](docs/FEATURES.md).
Rencana pengembangan: [docs/ROADMAP.md](docs/ROADMAP.md).

## Jalankan

```bash
cd app
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/
npm run preview
```

Tes:

```bash
cd app
npm test            # unit test (Vitest): pesangon vs teks PP 35/2021, JKP, PPh 21, korpus, aset
npm run build && npm run check:assets   # rujukan 404, C2PA, anggaran ukuran JS
npx playwright install chromium         # sekali saja
npm run test:e2e    # smoke E2E (Playwright) terhadap build produksi
```

CI (GitHub Actions, `.github/workflows/ci.yml`) menjalankan semuanya di setiap PR.

Deploy statis (contoh Cloudflare Pages):

```bash
npx wrangler pages deploy app/dist --project-name kerja-ai
```

Tidak ada environment variable rahasia. Kunci model dimasukkan pengguna di aplikasi.

## Menambah regulasi

```bash
# letakkan PDF resmi (bukan hasil scan) di corpus/raw/
python3 scripts/build-corpus.py    # parse per pasal
node scripts/build-data.mjs       # gabung ke app/src/data/corpus.json
cd app && npm run build
```

Parser memotong per `Pasal`, memperbaiki artefak OCR umum, dan membuang bagian PENJELASAN.
Selalu verifikasi hasilnya terhadap salinan resmi.

## Struktur

```
app/src/
  components/   Shell, UI, markdown, source drawer
  pages/        Landing, Dashboard, Korpus, publik
  pages/case/   Chat, Dokumen, Pemahaman, Pesangon, Draf, …
  lib/          ai.ts, corpus.ts, pesangon.ts, store.tsx
  data/         corpus.json (dibangkitkan)
corpus/         PDF resmi + JSON per pasal
scripts/        build-corpus.py, build-data.mjs
docs/           BLUEPRINT.md, FEATURES.md, ROADMAP.md, VERIFICATION.md
```

## Lisensi

MIT. Teks peraturan adalah dokumen publik menurut peraturan perundang-undangan Indonesia;
sumber resmi dicantumkan di aplikasi.
