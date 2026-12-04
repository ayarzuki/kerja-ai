import { Shell } from "../components/Shell";
import { BookOpen, KeyRound, Server, Code2, AlertTriangle, ArrowRight, Database } from "lucide-react";
import { Link } from "../lib/router";
import { CORPUS_META } from "../lib/corpus";
import { PROVIDERS } from "../lib/ai";
import { Notice } from "../components/ui";

export default function Docs() {
  return (
    <Shell>
      <div className="page narrow">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Dokumentasi</div>
            <h1>Cara pakai Kerja AI</h1>
            <p className="sub">Lima menit untuk mulai. Tidak ada pendaftaran, tidak ada server yang perlu dinyalakan.</p>
          </div>
        </div>

        <div className="card pad stack-3">
          <div className="row" style={{ gap: 8 }}><BookOpen size={16} style={{ color: "hsl(var(--gold))" }} /><h3 style={{ fontSize: 15 }}>1. Alur dasar</h3></div>
          <ol className="sm stack-1" style={{ paddingLeft: 18 }}>
            <li>Buat perkara di <Link className="gold" to="/dashboard">Dashboard</Link> — isi pihak, forum, dan ringkasan sengketa.</li>
            <li>Unggah dokumen di menu <strong>Dokumen</strong> (PDF/TXT). Teks diekstrak di browser.</li>
            <li>Buka <strong>Percakapan</strong>, ajukan pertanyaan. Buka chip sitasi untuk membaca pasal.</li>
            <li>Hitung pesangon di <strong>Kalkulator pesangon</strong>; buat surat di <strong>Draf & surat</strong>.</li>
          </ol>
        </div>

        <div className="card pad stack-3" style={{ marginTop: 14 }}>
          <div className="row" style={{ gap: 8 }}><KeyRound size={16} style={{ color: "hsl(var(--gold))" }} /><h3 style={{ fontSize: 15 }}>2. Memasang kunci model (opsional)</h3></div>
          <p className="sm muted">
            Tanpa kunci, aplikasi tetap bisa mencari {CORPUS_META.articles} pasal dan menghitung pesangon. Kunci hanya diperlukan untuk jawaban yang dianalisis.
            Kunci disimpan di localStorage browser dan dikirim langsung ke provider — tidak ada backend Kerja AI.
          </p>
          <table className="table">
            <thead><tr><th>Provider</th><th>Base URL</th><th>Catatan</th></tr></thead>
            <tbody>
              {PROVIDERS.filter((p) => p.id !== "custom").map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>{p.label}</td>
                  <td className="mono xs muted">{p.baseUrl}</td>
                  <td className="xs muted">{p.free ? "tanpa biaya token (lokal)" : p.note ?? "berbayar per token"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Notice kind="warn">
            Kunci di browser bisa dibaca ekstensi berbahaya. Pakai kunci khusus dengan batas anggaran, dan jangan pakai kunci produksi.
          </Notice>
        </div>

        <div className="card pad stack-3" style={{ marginTop: 14 }}>
          <div className="row" style={{ gap: 8 }}><Server size={16} style={{ color: "hsl(var(--gold))" }} /><h3 style={{ fontSize: 15 }}>3. Deploy sendiri</h3></div>
          <p className="sm muted">Aplikasi adalah SPA statis. Build lalu unggah folder hasil build ke host statis apa pun.</p>
          <pre style={{ background: "hsl(var(--card-2))", padding: 12, borderRadius: 8, overflow: "auto" }}>{`npm install
npm run build          # hasil di dist/
npx wrangler pages deploy dist --project-name kerja-ai

# atau layani lokal
npm run preview`}</pre>
          <p className="sm muted">Cloudflare Pages, Netlify, GitHub Pages, atau nginx — semuanya cocok. Tidak ada environment variable rahasia yang perlu diset.</p>
        </div>

        <div className="card pad stack-3" style={{ marginTop: 14 }}>
          <div className="row" style={{ gap: 8 }}><Database size={16} style={{ color: "hsl(var(--gold))" }} /><h3 style={{ fontSize: 15 }}>4. Menambah regulasi</h3></div>
          <pre style={{ background: "hsl(var(--card-2))", padding: 12, borderRadius: 8, overflow: "auto" }}>{`# letakkan PDF resmi (bukan scan) di corpus/raw/
python3 scripts/build-corpus.py     # parse per pasal
node scripts/build-data.mjs        # gabung ke src/data/corpus.json
npm run build`}</pre>
          <p className="sm muted">
            Parser memotong teks per <code>Pasal</code>, memperbaiki artefak OCR umum, dan membuang bagian PENJELASAN. Periksa hasilnya — teks hukum tidak boleh
            diterima tanpa verifikasi.
          </p>
        </div>

        <div className="card pad stack-3" style={{ marginTop: 14 }}>
          <div className="row" style={{ gap: 8 }}><AlertTriangle size={16} style={{ color: "hsl(var(--warn))" }} /><h3 style={{ fontSize: 15 }}>5. Batasan v1</h3></div>
          <ul className="sm muted stack-1" style={{ paddingLeft: 18 }}>
            <li>Transkripsi rekaman sidang berjalan lokal (Whisper WASM, model 150–970 MB) — belum ada diarization atau voiceprint; pembicara belum dibedakan.</li>
            <li>Ekstraksi PDF hanya teks; PDF hasil scan perlu OCR (mis. OCRmyPDF) sebelum diunggah.</li>
            <li>Transkripsi butuh unduhan model sekali (Hugging Face) dan runtime dari jsDelivr; setelah cache, bisa offline.</li>
            <li>Penyimpanan lokal per browser; tidak ada sinkronisasi antar perangkat.</li>
            <li>Korpus {CORPUS_META.articles} pasal belum mencakup UU 6/2023 secara utuh, putusan MA, atau peraturan daerah.</li>
            <li>Jawaban model bisa salah. Verifikasi selalu.</li>
          </ul>
        </div>

        <div className="card pad stack-2" style={{ marginTop: 14 }}>
          <div className="row" style={{ gap: 8 }}><Code2 size={15} /><span className="sm">Kontribusi & lisensi MIT.</span></div>
          <a href="https://github.com/ayarzuki/kerja-ai" target="_blank" rel="noreferrer" className="gold sm row" style={{ gap: 4 }}>github.com/ayarzuki/kerja-ai <ArrowRight size={12} /></a>
        </div>
      </div>
    </Shell>
  );
}
