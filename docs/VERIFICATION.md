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
| Sidebar (case workspace) | 5 grup: Ringkasan/berkas, Tanya AI, hak pekerja (pesangon, pasca-PHK), penyelesaian (bipartit, mediasi, PHI, bukti, saksi, rekaman), surat keluar (draf, risalah/PB, checklist) |
| Chat retrieval | 2 messages; answer produced; **9 citation chips** (6 pasal + 3 dokumen) |
| Pesangon default | reason efisiensi-cegah → UP 2× upah; changing to pensiun → **Rp21.131.250** (UP 1,75× + 15%) |
| Korpus | 456 pasal indexed; search "pesangon" returns results; result count 40 |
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


## 7. Tahap (a) — real model provider

Tested against a real OpenAI-compatible provider (DeepSeek v4.1 Flash via TheHive) using a
local key-injecting proxy (`scripts/real-proxy.mjs`); the key never entered the browser or the repo.

- Chat: badge **TERVERIFIKASI**, stages `retrieval → draf → verifikasi`, real token usage.
- Answer to a PKWT question cited UU 13/2003 Pasal 59 and 57 and explicitly refused to invent
  the "tetap bekerja = PKWTT" rule when it was not in the supplied sources.
- Amendment-aware run ("Menurut UU 6/2023, apa aturan pesangon?") cited
  **UU 6/2023 Pasal 81 angka 47** (Pasal 156) and **angka 48** (Pasal 157) and stated the 2003
  text is no longer the operative wording for those articles.
- Bug found and fixed: JSON-mode drafts were streamed token-by-token, painting raw
  `{"jawaban":` into the chat. Draft/verifier calls are now non-streaming; the stage
  indicator covers the wait.

## 8. Tahap (b) — UU 6/2023 + putusan

- `scripts/build-uu6.py` parses the Kemnaker excerpt (82 pages): **71/71** amendment items of
  Pasal 81, 63 with a target article. OCR quirks handled: `L7` → 17, `Pasa1` → Pasal,
  `(21` → `(2)`, item markers without a dot.
- 57 UU 13/2003 articles are flagged `amendedBy: UU 6/2023` with the amending item, shown as a
  warning in the source drawer and injected into the model's source context.
- 3 PHI verdicts added as **anonymized amar briefs** (Palu 4/2024, Palu 8/2024, Semarang 56/2024),
  no names/addresses, with links to the official PDFs. Full verdict text is deliberately not
  republished.
- Corpus now 459 sources / 5 regulations; `npm run build` clean.

## 9. Tahap (c) — local audio transcription

Whisper runs in a module worker, transformers.js loaded from jsDelivr (the ONNX wasm is
14–27 MB, above Cloudflare Pages' 25 MiB per-file limit; dist stays 2.6 MB).

| Test | Result |
|---|---|
| English clip (espeak, 7.3 s) | `The defendant attended the meeting on March 14th.` / `The court ordered the company to pay Samarins to the worker.` with timestamps **00:00–00:03** and **00:03–00:07** |
| Indonesian clip (17.9 s) | Recognisable but noisy with Tiny: "pada hari selasa tanggal dua puruh Augustus…" — Tiny is labelled as low accuracy |
| Segment → document | Transcript saved as a Doc with one page per segment; searchable in Pencarian and citable by chat |
| SRT export | Generated from stored segments |

Two real defects found by testing, both fixed:
1. **q8 decoder loops.** With `dtype: "q8"` Whisper repeated one sentence dozens of times and
   emitted zero timestamps. Switching to `dtype: "fp32"` fixed both accuracy and timestamps.
2. **Duration was 0.** `audio.length` was read after transferring the buffer to the worker
   (detached). Length is now captured before `postMessage`.


## 10. PR #2 review — post-PHK navigator, new landing, light theme

PR from `evilzeda` (cross-repo, 11 files, +1504/-287). Reviewed line by line before merge.

**Security review:** no `fetch`/XHR/beacon/eval, no new dependencies, no credential access,
no third-party scripts. Only outbound links are official government/BPJS sites opened by the
user. The new favicon carried a C2PA provenance blob (Claude-generated metadata, ~9 KB); it was
stripped to a clean 359-byte SVG.

**Build & UI:** `tsc -b && vite build` clean; landing, dashboard, overview, chat, documents,
pesangon, pemahaman, rekaman, korpus, settings, and both `/pasca-phk` routes render with zero
404 assets. Chat retrieval still answers with citations; pesangon default still Rp12.075.000.

**Legal review found five issues** (fixed in `ba88aa5` before merge):
1. JKP used a flat 60% × 6 for every PHK. PP 6/2025 does set 60% × 6, but only for PHK on/after
   7 Feb 2025; older PHK follows PP 37/2021 (45% × 3 + 25% × 3). The calculator now switches on
   the PHK date: Rp18.000.000 (new) vs Rp10.500.000 (old) for the same Rp5.000.000 capped wage.
2. The "6 consecutive months of contributions" test was kept for all cases; PP 6/2025 removed
   it. It now applies only to the pre-7 Feb 2025 regime.
3. The "max 3 JKP claims" note could not be verified in PP 37/2021 or PP 6/2025 — removed.
4. A note said contributions continue during a PHK dispute, citing UU 13/2003 Pasal 155 —
   that article was **deleted** by UU 6/2023 Pasal 81 angka 46. The note was removed.
5. `sakit` automatically disqualified JKP, but the law excludes only *cacat total tetap*.
   Disability is now an explicit checkbox; prolonged illness alone does not disqualify.

Also labelled: PKWT compensation tax is an assumption (pesangon rates), and PKWT early-termination
ganti rugi (Pasal 62) is explicitly excluded from the headline total. Landing copy now says
"klaster ketenagakerjaan UU Cipta Kerja" instead of implying the whole law is bundled.

**Mobile (390 px):** no horizontal overflow or overlap; menu button works. Existing small
microcopy/touch-target sizes remain a design debt, not introduced by this PR.


## 11. PR #3 review — dispute-resolution workflow redesign

PR from `evilzeda` (`351d58d`, 16 files, +678/−753) based on `66747de`, so it conflicted with
the #2 merge and review fixes. One conflict (favicon), resolved by keeping the clean 359-byte
SVG; the PR had reintroduced the C2PA blob.

**What it changes:** new visual system (Plus Jakarta Sans + JetBrains Mono, flatter cards),
landing copy rewritten around the mediation timeline, and the case nav reorganised from a
generic 14-item list into the statutory path: **Bipartit → Mediasi Disnaker → Sidang PHI**,
plus Bukti, Persiapan saksi, Rekaman, Draf/Risalah/Checklist. Four placeholders (`/su`
voiceprint, `/sm` saksi meringankan, `/t` BAP, `/kd` koreksi data) were removed; `/ba` now
means Risalah & Perjanjian Bersama. Old direct URLs to those four are aliased to the nearest live page (`/su`→`/r`, `/sm`→`/bs`, `/t`→`/ba`, `/kd`→`/d`) instead of 404.

**Preserved from main:** all #2 legal fixes (JKP regime by PHK date, cacat total flag, Pasal 155
removal), the "klaster ketenagakerjaan UU Cipta Kerja" qualification in the landing lede, the
Recordings and Pasca-PHK routes, and the clean favicon.

**Tests after conflict resolution:** `tsc -b && vite build` clean; landing and quick estimate
(Rp5,5 jt × 4 th, efisiensi → Rp38,5 jt, PP 35/2021 Ps. 43); dashboard, korpus (5 regulasi),
docs, arsitektur, settings, login, top-level and case pasca-PHK; all case routes incl. `/bp`,
`/md`, `/ps`, `/bb`, `/bs`, `/r`, `/ba`, `/pt`, `/dw`, `/d`, `/k`, `/da`, `/pc`, `/ar`, `/a`,
`/ph`; chat retrieval (3 citations); pesangon Rp12.075.000; JKP new regime Rp18.000.000 /
Rp3.000.000 per month and old regime Rp10.500.000 / Rp2.250.000; zero 404 assets; mobile
390 px with no horizontal overflow; dark mode contrast intact.

**Legal spot-check of new copy:** bipartit 30 hari kerja (UU 2/2004 Ps. 3), mediasi 30 hari and
jawaban anjuran 10 hari (Ps. 8–16), putusan PHI 50 hari kerja (Ps. 103), pendaftaran PB di PHI
(Ps. 7) — all match the statute. The landing JKP teaser uses the current 60% × 6 and labels it
PP 6/2025; the dated calculator remains the authoritative path for older PHK.
