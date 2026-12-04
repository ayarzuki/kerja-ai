import { Shell } from "../components/Shell";
import { Database, Cpu, ShieldCheck, Code2, Wallet, Network } from "lucide-react";
import { CORPUS_META } from "../lib/corpus";
import { Notice } from "../components/ui";

export default function Architecture() {
  return (
    <Shell>
      <div className="page">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Arsitektur</div>
            <h1>Local-first, tanpa server</h1>
            <p className="sub">Satu SPA statis, satu korpus yang dibundel, dan model pilihan Anda. Tidak ada database pusat, tidak ada akun, tidak ada biaya tetap.</p>
          </div>
          <a className="btn" href="https://github.com/ayarzuki/kerja-ai" target="_blank" rel="noreferrer"><Code2 size={14} /> Repo</a>
        </div>

        <div className="card pad" style={{ marginBottom: 16 }}>
          <div className="eyebrow" style={{ marginBottom: 14 }}>Alur data</div>
          <div className="grid-4" style={{ alignItems: "stretch" }}>
            {[
              { icon: Database, t: "Dokumen", d: "PDF dipilih pengguna", s: "Browser" },
              { icon: Cpu, t: "Ekstraksi", d: "pdf.js → teks per halaman", s: "Browser" },
              { icon: Network, t: "Retrieval", d: `BM25 atas ${CORPUS_META.articles} sumber + dokumen`, s: "Browser" },
              { icon: Wallet, t: "Model", d: "Hanya kutipan sumber dikirim", s: "Provider Anda" },
            ].map((x, i) => {
              const I = x.icon;
              return (
                <div key={x.t} style={{ position: "relative" }}>
                  <div className="card pad" style={{ height: "100%", borderColor: i === 3 ? "hsl(var(--gold)/.4)" : undefined }}>
                    <I size={16} style={{ color: "hsl(var(--gold))" }} />
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 8 }}>{x.t}</div>
                    <div className="xs muted" style={{ marginTop: 3 }}>{x.d}</div>
                    <div className="badge" style={{ marginTop: 10 }}>{x.s}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="xs dim" style={{ marginTop: 12 }}>
            Tidak ada langkah yang melewati backend Kerja AI. Yang tersimpan permanen hanya di IndexedDB perangkat Anda.
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Tumpukan</span></div>
            <table className="table">
              <tbody>
                {[
                  ["UI", "React 19 + TypeScript + Vite"],
                  ["Routing", "Hash router (tanpa konfigurasi server)"],
                  ["State", "React context + IndexedDB (idb-keyval)"],
                  ["PDF", "pdfjs-dist (ekstraksi teks di browser)"],
                  ["Retrieval", "BM25 + stem Bahasa Indonesia sederhana"],
                  ["AI", "OpenAI-compatible chat/completions"],
                  ["Multi-agen", "Draf → verifikator sitasi"],
                  ["Hosting", "Cloudflare Pages / statis apa pun"],
                ].map(([a, b]) => (
                  <tr key={a}><td style={{ width: 130, fontWeight: 500 }}>{a}</td><td className="muted">{b}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="stack-4">
            <div className="card">
              <div className="card-hd"><span className="eyebrow">Biaya</span></div>
              <table className="table">
                <thead><tr><th>Komponen</th><th>Biaya</th></tr></thead>
                <tbody>
                  <tr><td>Hosting statis</td><td className="muted">Rp0 (Cloudflare Pages free)</td></tr>
                  <tr><td>Server/API</td><td className="muted">Rp0 — tidak ada</td></tr>
                  <tr><td>Database</td><td className="muted">Rp0 — IndexedDB lokal</td></tr>
                  <tr><td>Korpus</td><td className="muted">{CORPUS_META.articles} pasal, ~371 KB</td></tr>
                  <tr><td>Token model</td><td className="muted">milik pengguna; bisa Rp0 dengan Ollama</td></tr>
                </tbody>
              </table>
            </div>
            <div className="card pad">
              <div className="row" style={{ gap: 8, marginBottom: 6 }}><ShieldCheck size={15} style={{ color: "hsl(var(--ok))" }} /><span style={{ fontWeight: 600, fontSize: 13 }}>Prinsip keamanan</span></div>
              <ul className="xs muted stack-1" style={{ paddingLeft: 16 }}>
                <li>Kunci tidak pernah ditulis ke repo atau dikirim ke pihak ketiga selain provider.</li>
                <li>Kutipan yang dikirim dibatasi; dokumen penuh tidak diunggah ke mana pun.</li>
                <li>Tidak ada telemetri. Tidak ada cookie pihak ketiga.</li>
                <li>Semua kode bisa diaudit (MIT).</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-hd"><span className="eyebrow">Struktur repo</span></div>
          <div className="card-bd">
            <pre style={{ background: "hsl(var(--card-2))", padding: 14, borderRadius: 8, overflow: "auto", lineHeight: 1.7 }}>{`kerja-ai/
├── app/src/
│   ├── components/    Shell, UI, markdown, source drawer
│   ├── pages/         Landing, Dashboard, korpus, publik
│   ├── pages/case/    Chat, Dokumen, Pemahaman, Pesangon, Draf…
│   ├── lib/           ai.ts, corpus.ts, pesangon.ts, store.tsx
│   └── data/          corpus.json (dibangkitkan)
├── corpus/raw/        PDF resmi
├── corpus/regulations/ hasil parse per pasal
├── scripts/           build-corpus.py, build-data.mjs
└── docs/              blueprint & catatan riset`}</pre>
          </div>
        </div>

        <div className="card pad" style={{ marginTop: 16 }}>
          <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
            <Wallet size={16} style={{ color: "hsl(var(--gold))", flex: "none", marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>Model bisnis: bukan langganan</div>
              <p className="sm muted" style={{ marginTop: 4 }}>
                Siapa pun boleh menjalankan salinan sendiri. Yang dibayar hanyalah token model yang mereka pilih — atau nol bila memakai model lokal.
                Tidak ada seat, tidak ada batas perkara, tidak ada paywall pada fitur inti.
              </p>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <Notice>
            Ingin backend multi-pengguna (Postgres/Supabase + serverless)? Struktur <code>Case</code>, <code>Doc</code>, <code>ChatMsg</code>, dan{" "}
            <code>Cite</code> sudah disiapkan sebagai kontrak API; lihat <code>docs/BLUEPRINT.md</code>.
          </Notice>
        </div>
      </div>
    </Shell>
  );
}
