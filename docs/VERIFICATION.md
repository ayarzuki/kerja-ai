# Verification — Kerja AI v1

Evidence produced while building, all against the real built artifact (`app/dist`) served
over HTTP and driven in a real Chromium tab. No fabricated output.

## 1. Build

```
$ cd app && npm run build
✓ tsc -b (0 errors)
✓ 2241 modules transformed
dist/index.html                 1.94 kB
dist/assets/index.css          16.79 kB
dist/assets/index.js         1,228.09 kB (gzip 320 kB)
dist/assets/pdf.worker.mjs   1,271.91 kB
```

## 2. Browser pass (no API key → retrieval mode)

Served `app/dist` on `127.0.0.1:4173`, navigated with the hash router.

| Check | Result |
|---|---|
| Landing renders | H1 "Berkas perkara kerja, dipahami — bukan sekadar dibaca."; dark forest background computed `rgb(15, 41, 28)` |
| Console errors | none observed during navigation |
| Dashboard | 1 case card; stats render |
| Sidebar (case workspace) | 14+ items: Ringkasan, Percakapan, Dokumen, Pemahaman, Kronologi, Analisis, Pencarian, Sidang, Rekaman, Suara & voiceprint, Bedah saksi, Saksi meringankan, Berita acara, Bukti |
| Chat retrieval | 2 messages; answer produced; **9 citation chips** (6 pasal + 3 dokumen) |
| Pesangon default | reason efisiensi-cegah → UP 2× upah; changing to pensiun → **Rp21.131.250** (UP 1,75× + 15%) |
| Korpus | 385 pasal indexed; search "pesangon" returns results; result count 40 |
| Dokumen | demo PDF listed, reader shows page 1 text |
| Pemahaman | 5 layers render |
| Placeholder (Sidang) | "kerangka v1" badge + honest status note |

## 3. Ranking spot checks (after curated topic prior)

```
"PKWT berubah menjadi PKWTT"   → UU 13/2003 Pasal 59, 57; PP 35/2021 Pasal 10
"surat peringatan sebelum PHK" → PP 35/2021 Pasal 52; UU 13/2003 Pasal 161
"hitung pesangon pensiun"      → PP 35/2021 Pasal 56, 40
```

Pasal 59 ayat (7) UU 13/2003 is the article that says a non-compliant PKWT becomes PKWTT
by operation of law; the landing example was corrected to cite it (an earlier draft cited
PP 35/2021 Pasal 8, which governs duration, not conversion).

## 4. Multi-agent pipeline against a mock OpenAI-compatible server

`scripts/mock-openai.mjs` returns a draft (`{jawaban, dipakai, celah}`) and a verifier
response (`{jawaban, dihapus, dipakai}`), with SSE streaming and CORS.

Observed in the real UI after setting base URL `http://127.0.0.1:8787/v1`, model `mock-1`,
any key:

- Assistant message badge: **TERVERIFIKASI**
- Stage line: `retrieval → draf → verifikasi · 1080 token`
- Inline `[S1]` rendered as a citation chip labelled "Pasal 10" (label resolved from the
  citation map, not the raw S-id)
- Source chips at the bottom: `PP 35/2021 Pasal 10`, `PP 35/2021 Pasal 18`, plus document
  page citations
- The verifier version (fewer claims) replaced the draft text, proving the second pass ran
- No error toast; the earlier "Failed to fetch" was the mock's CORS missing the
  `HTTP-Referer`/`X-Title` headers that OpenRouter requests — fixed in the mock (wildcard)

## 5. Calculator invariants

`hitungPesangon` with upah 5.250.000, masa kerja 1 tahun 7 bulan:

| Reason | UP | UPMK | 15% | Total |
|---|---|---|---|---|
| efisiensi-cegah (1×) | 10.500.000 | 0 | 1.575.000 | 12.075.000 |
| pensiun (1,75×) | 18.375.000 | 0 | 2.756.250 | 21.131.250 |

`pesangonMonths`: <1y→1, 1y→2, 2y→3, … 7y→8, ≥8y→9.
`upmkMonths`: <3y→0, 3–6→2, 6–9→3, 9–12→4, 12–15→5, 15–18→6, 18–21→7, 21–24→8, ≥24→10.

## 6. What was NOT verified

- A real paid model provider (no credential used in this build). The wire format follows
  the OpenAI `/chat/completions` contract and was exercised with streaming + JSON mode
  against the mock; any deviation specific to a provider is untested.
- PDF extraction of a real multi-hundred-page scanned file (pdf.js worker path is bundled
  and tested on a text-layer PDF only). Scanned PDFs need OCR and are labelled as such.
- Mobile layout in a physical device (responsive CSS added; verified only by viewport logic).
- Audio/voiceprint modules: intentionally not implemented (honest placeholders).
