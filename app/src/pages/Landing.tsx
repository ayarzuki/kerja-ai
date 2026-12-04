import { useState } from "react";
import {
  ArrowRight, ShieldCheck, FileText, Layers, Quote, Calculator, PenLine, Lock, Code2,
  Scale, Sparkles, BookOpen, Check, ChevronDown,
} from "lucide-react";
import { Link } from "../lib/router";
import { useApp } from "../lib/store";
import { CORPUS_META } from "../lib/corpus";
import { Bars } from "../components/Shell";

const T = {
  id: {
    nav: ["Fitur", "Cara kerja", "Keamanan", "Harga", "FAQ"],
    tag: "Untuk praktisi ketenagakerjaan",
    h1a: "Berkas perkara kerja,",
    h1b: "dipahami — bukan sekadar dibaca.",
    sub: "Kerja AI membaca dokumen perkara, mencocokkannya dengan UU Ketenagakerjaan dan PP 35/2021, lalu menjawab dengan sitasi pasal yang bisa Anda buka sendiri. Multi-agen: satu menyusun, satu memverifikasi.",
    cta: "Coba demo lokal",
    cta2: "Lihat cara kerjanya",
    stats: [[String(CORPUS_META.articles), "pasal dibundel"], [String(CORPUS_META.regulations), "regulasi inti"], ["0", "biaya server"]],
    featKicker: "Fitur",
    featH: "Yang benar-benar dibutuhkan sebelum bersidang.",
    feats: [
      ["Baca berkas, bukan sekadar OCR", "Unggah PDF; teks diekstrak per halaman dan bisa ditelusuri balik ke halaman asal."],
      ["Lima lapis pemahaman", "Berkas → Teks → Pengetahuan → Fakta → Sintesis. Setiap fakta menyimpan jejak ke sumbernya."],
      ["Jawaban bersitasi", "Setiap klaim normatif menunjuk pasal. Klaim tanpa sumber dibuang oleh agen verifikator."],
      ["Kalkulator pesangon PP 35/2021", "UP, UPMK, penggantian hak, dan uang pisah — lengkap dengan pasal dan peringatan."],
      ["Draf surat & argumen", "SP, somasi, gugatan PHI, jawaban, eksepsi. Template + bantuan model, bukan kotak hitam."],
      ["Korpus lokal", `UU 13/2003, PP 35/2021, dan UU 2/2004 (${CORPUS_META.articles} pasal) ikut dalam aplikasi. Tanpa API tetap bisa cari pasal.`],
    ],
    howK: "Cara kerja",
    howH: "Tiga langkah, langsung bekerja.",
    steps: [
      ["Unggah", "Seret PDF kontrak, SK, BAP, atau surat PHK. Teks diekstrak di browser Anda."],
      ["Konfirmasi", "Beri nama dokumen dan jenisnya. Tidak ada data yang dikirim ke server kami."],
      ["Tanya & buktikan", "Ajukan pertanyaan. Setiap jawaban membawa chip sitasi yang membuka pasal aslinya."],
    ],
    secK: "Privasi",
    secH: "Data perkara tidak pernah meninggalkan browser.",
    secs: [
      ["Local-first", "Perkara, dokumen, dan riwayat tersimpan di IndexedDB perangkat Anda."],
      ["Tanpa akun", "Tidak ada pendaftaran, tidak ada server, tidak ada pelacakan."],
      ["Kunci Anda", "API key hanya untuk provider pilihan Anda; tidak melewati backend Kerja AI."],
      ["Bisa diaudit", "Kode MIT. Unduh, baca, jalankan sendiri. Tidak ada kotak hitam."],
    ],
    priceK: "Harga",
    priceH: "Gratis. Anda hanya membayar token.",
    priceSub: "Kerja AI tidak menjual langganan. Perangkat lunaknya MIT; biaya satu-satunya adalah model AI yang Anda pilih — atau nol, jika memakai Ollama lokal.",
    priceBtn: "Mulai tanpa biaya",
    faqK: "FAQ",
    faqH: "Pertanyaan yang sering diajukan.",
    faqs: [
      ["Apakah data perkara saya aman?", "Dokumen diproses di browser dan disimpan di IndexedDB perangkat Anda. Hanya potongan sumber yang relevan yang dikirim ke provider AI pilihan Anda saat Anda bertanya."],
      ["Apakah AI bisa salah?", "Bisa. Karena itu setiap klaim wajib punya sitasi, ada agen verifikator yang membuang klaim tanpa dukungan, dan semua sitasi bisa dibuka. Keputusan hukum tetap di tangan Anda."],
      ["Apakah harus punya API key?", "Tidak untuk mencari pasal dan menghitung pesangon. Untuk jawaban yang dianalisis, tambahkan kunci provider (OpenRouter, OpenAI, Gemini, DeepSeek, Groq) atau jalankan Ollama lokal tanpa biaya token."],
      ["Apakah ini pengganti advokat?", "Bukan. Ini alat riset dan produktivitas. Untuk perkara nyata, verifikasi dengan advokat dan salinan resmi peraturan."],
      ["Bagaimana menambah regulasi baru?", "Letakkan PDF resmi di corpus/raw, jalankan scripts/build-corpus.py lalu scripts/build-data.mjs. Panduan ada di /docs."],
    ],
    foot: "Alat riset ketenagakerjaan. Bukan pengganti nasihat hukum.",
  },
  en: {
    nav: ["Features", "How it works", "Privacy", "Pricing", "FAQ"],
    tag: "For employment-law practitioners",
    h1a: "Case files, understood —",
    h1b: "not merely read.",
    sub: "Kerja AI reads the case documents, matches them against Indonesian labour law and PP 35/2021, then answers with article citations you can open yourself. Multi-agent: one drafts, one verifies.",
    cta: "Try the local demo",
    cta2: "See how it works",
    stats: [[String(CORPUS_META.articles), "articles bundled"], [String(CORPUS_META.regulations), "core regulations"], ["0", "server cost"]],
    featKicker: "Features",
    featH: "What you actually need before the hearing.",
    feats: [
      ["Reads files, not just OCR", "Upload a PDF; text is extracted per page and every answer can point back to it."],
      ["Five layers of understanding", "File → Text → Knowledge → Facts → Synthesis. Every fact keeps its trail."],
      ["Cited answers", "Every normative claim points to an article. Unsupported claims are dropped by the verifier."],
      ["PP 35/2021 severance calculator", "UP, UPMK, replacement rights, separation pay — with articles and caveats."],
      ["Draft letters & arguments", "Warnings, demand letters, PHI claims, replies, exceptions. Templates plus model help."],
      ["Local corpus", `UU 13/2003, PP 35/2021 and UU 2/2004 (${CORPUS_META.articles} articles) ship with the app. Search works without any API.`],
    ],
    howK: "How it works",
    howH: "Three steps, then you're working.",
    steps: [
      ["Upload", "Drop PDFs of contracts, decisions, minutes or termination letters. Text is extracted in your browser."],
      ["Confirm", "Name the file and its type. Nothing is sent to our servers."],
      ["Ask & prove", "Ask anything. Every answer carries citation chips that open the original article."],
    ],
    secK: "Privacy",
    secH: "Case data never leaves your browser.",
    secs: [
      ["Local-first", "Cases, documents and history live in your device's IndexedDB."],
      ["No account", "No sign-up, no server, no tracking."],
      ["Your key", "The API key only goes to the provider you choose; it never passes through a Kerja AI backend."],
      ["Auditable", "MIT licensed. Download, read, run it yourself."],
    ],
    priceK: "Pricing",
    priceH: "Free. You only pay for tokens.",
    priceSub: "Kerja AI sells no subscription. The software is MIT; the only cost is the model you pick — or zero with local Ollama.",
    priceBtn: "Start for free",
    faqK: "FAQ",
    faqH: "Frequently asked questions.",
    faqs: [
      ["Is my case data safe?", "Documents are processed in the browser and stored in IndexedDB. Only the relevant source excerpts are sent to your chosen AI provider when you ask."],
      ["Can the AI be wrong?", "Yes. Every claim must carry a citation, a verifier drops unsupported claims, and every citation opens. Legal judgement stays with you."],
      ["Do I need an API key?", "Not to search articles or compute severance. For analysed answers, add a provider key or run Ollama locally at zero token cost."],
      ["Does this replace a lawyer?", "No. It is a research and productivity tool. For real matters, verify with counsel and the official gazette."],
      ["How do I add new regulations?", "Drop the official PDF into corpus/raw, run scripts/build-corpus.py then scripts/build-data.mjs. See /docs."],
    ],
    foot: "Employment-law research tool. Not legal advice.",
  },
};

export default function Landing() {
  const app = useApp();
  const t = T[app.settings.lang] ?? T.id;
  const [faq, setFaq] = useState<number | null>(0);

  return (
    <div className="marketing">
      <nav className="mk-nav">
        <Link to="/" className="row" style={{ gap: 9, fontWeight: 600 }}>
          <span style={{ color: "hsl(var(--gold))" }}><Bars /></span>
          <span>Kerja<span style={{ color: "hsl(var(--gold))" }}>AI</span></span>
        </Link>
        <div className="row" style={{ gap: 22, fontSize: 12.5, color: "hsl(42 20% 74%)" }}>
          {t.nav.map((n, i) => (
            <a key={n} href={`#${["fitur", "cara-kerja", "keamanan", "harga", "faq"][i]}`} style={{ display: i > 2 ? "none" : "inline" }}>{n}</a>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn sm ghost" style={{ color: "hsl(42 30% 90%)" }} onClick={() => app.setLang(app.settings.lang === "id" ? "en" : "id")}>
            {app.settings.lang === "id" ? "EN" : "ID"}
          </button>
          <Link to="/dashboard" className="btn sm gold">{app.settings.lang === "id" ? "Buka aplikasi" : "Open app"} <ArrowRight size={13} /></Link>
        </div>
      </nav>

      <header className="mk-hero">
        <div className="mk-kicker">{t.tag}</div>
        <h1 style={{ marginTop: 16 }}>
          {t.h1a}
          <br />
          <em>{t.h1b}</em>
        </h1>
        <p>{t.sub}</p>
        <div className="row wrap" style={{ marginTop: 26, gap: 10 }}>
          <Link to="/dashboard" className="btn lg gold">{t.cta} <ArrowRight size={15} /></Link>
          <a href="#cara-kerja" className="btn lg" style={{ background: "transparent", color: "hsl(42 30% 92%)", borderColor: "hsl(0 0% 100% / .25)" }}>{t.cta2}</a>
        </div>
        <div className="row wrap" style={{ marginTop: 42, gap: 42 }}>
          {t.stats.map(([n, l]) => (
            <div key={l}>
              <div className="serif" style={{ fontSize: 30, color: "hsl(var(--gold))", lineHeight: 1 }}>{n}</div>
              <div className="xs" style={{ color: "hsl(42 18% 66%)", letterSpacing: ".08em", textTransform: "uppercase", marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </div>
      </header>

      <section className="mk-sec" id="fitur">
        <div className="mk-kicker">{t.featKicker}</div>
        <h2 style={{ fontSize: "clamp(26px,3.4vw,40px)", margin: "10px 0 26px", maxWidth: "22ch" }}>{t.featH}</h2>
        <div className="mk-grid">
          {t.feats.map(([h, b], i) => (
            <div className="mk-card" key={h}>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
                <span className="mono xs" style={{ color: "hsl(var(--gold))" }}>{String(i + 1).padStart(2, "0")}</span>
                {[FileText, Layers, Quote, Calculator, PenLine, BookOpen][i] && (() => {
                  const Icon = [FileText, Layers, Quote, Calculator, PenLine, BookOpen][i];
                  return <Icon size={16} style={{ color: "hsl(42 30% 80%)" }} />;
                })()}
              </div>
              <h3>{h}</h3>
              <p>{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mk-sec" id="cara-kerja">
        <div className="mk-kicker">{t.howK}</div>
        <h2 style={{ fontSize: "clamp(26px,3.4vw,40px)", margin: "10px 0 26px" }}>{t.howH}</h2>
        <div className="mk-grid">
          {t.steps.map(([h, b], i) => (
            <div key={h} style={{ borderTop: "1px solid hsl(0 0% 100% / .18)", paddingTop: 14 }}>
              <div className="row" style={{ gap: 10 }}>
                <span className="serif" style={{ fontSize: 26, color: "hsl(var(--gold))" }}>{i + 1}</span>
                <h3 style={{ fontSize: 15 }}>{h}</h3>
              </div>
              <p className="sm" style={{ marginTop: 6, color: "hsl(42 22% 76%)" }}>{b}</p>
            </div>
          ))}
        </div>
        <div className="mk-card" style={{ marginTop: 18, padding: 0, overflow: "hidden" }}>
          <div className="row" style={{ padding: "8px 12px", borderBottom: "1px solid hsl(0 0% 100% / .1)", gap: 6 }}>
            {["#c62828", "#ef9a9a", "#90a4ae"].map((c) => <span key={c} style={{ width: 7, height: 7, borderRadius: 9, background: c }} />)}
            <span className="xs mono" style={{ marginLeft: 8, opacity: .5 }}>app.kerja-ai.local/p/perkara/c</span>
          </div>
          <div style={{ padding: 18, display: "grid", gap: 10 }}>
            <div className="row" style={{ gap: 8, opacity: .8 }}>
              <span className="badge" style={{ background: "hsl(0 0% 100% / .08)", color: "hsl(42 30% 88%)", borderColor: "hsl(0 0% 100% / .14)" }}>Anda</span>
              <span className="sm">Apakah PKWT yang tetap bekerja setelah berakhir otomatis menjadi PKWTT?</span>
            </div>
            <div style={{ borderLeft: "2px solid hsl(var(--gold) / .6)", paddingLeft: 12 }}>
              <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                <span className="badge gold">Kerja AI</span>
                <span className="xs" style={{ color: "hsl(42 18% 62%)" }}>2 agen · diverifikasi</span>
              </div>
              <p className="sm" style={{ color: "hsl(42 25% 84%)" }}>
                Bila pekerja tetap bekerja setelah PKWT berakhir, hubungan kerja demi hukum berubah menjadi PKWTT sejak berakhirnya PKWT.
              </p>
              <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
                <span className="cite"><Quote size={10} /> UU 13/2003 Pasal 59 ayat (7)</span>
                <span className="cite"><Quote size={10} /> PP 35/2021 Pasal 8</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mk-sec" id="keamanan">
        <div className="mk-kicker">{t.secK}</div>
        <h2 style={{ fontSize: "clamp(26px,3.4vw,40px)", margin: "10px 0 26px" }}>{t.secH}</h2>
        <div className="mk-grid">
          {t.secs.map(([h, b], i) => (
            <div key={h} className="row" style={{ alignItems: "flex-start", gap: 12, borderTop: "1px solid hsl(0 0% 100% / .14)", paddingTop: 14 }}>
              {(() => { const Icon = [Lock, ShieldCheck, KeyRoundIcon, Code2][i] ?? Lock; return <Icon size={17} style={{ color: "hsl(var(--gold))", flex: "none", marginTop: 2 }} />; })()}
              <div>
                <h3 style={{ fontSize: 14 }}>{h}</h3>
                <p className="sm" style={{ marginTop: 4, color: "hsl(42 22% 76%)" }}>{b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mk-sec" id="harga">
        <div className="mk-kicker">{t.priceK}</div>
        <div className="grid-2" style={{ alignItems: "center", marginTop: 10 }}>
          <div>
            <h2 style={{ fontSize: "clamp(26px,3.4vw,40px)" }}>{t.priceH}</h2>
            <p className="sm" style={{ marginTop: 12, color: "hsl(42 22% 76%)", maxWidth: "48ch" }}>{t.priceSub}</p>
            <Link to="/dashboard" className="btn gold lg" style={{ marginTop: 20 }}>{t.priceBtn} <ArrowRight size={15} /></Link>
          </div>
          <div className="mk-card">
            <div className="spread">
              <span className="mk-kicker">Open source</span>
              <span className="badge gold">MIT</span>
            </div>
            <div className="serif" style={{ fontSize: 44, margin: "10px 0 2px" }}>Rp0</div>
            <p className="sm" style={{ color: "hsl(42 22% 76%)" }}>per bulan, selamanya. Tanpa seat, tanpa batas perkara.</p>
            <hr style={{ borderColor: "hsl(0 0% 100% / .12)" }} />
            <div className="stack-2 sm" style={{ color: "hsl(42 25% 82%)" }}>
              {["Semua fitur inti", "Korpus regulasi dibundel", "Multi-agen + verifikasi sitasi", "Ollama / LM Studio tanpa biaya token", "Deploy sendiri di Cloudflare Pages"].map((x) => (
                <div key={x} className="row" style={{ gap: 8 }}><Check size={13} color="hsl(var(--gold))" /> {x}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mk-sec" id="faq">
        <div className="mk-kicker">{t.faqK}</div>
        <h2 style={{ fontSize: "clamp(26px,3.4vw,40px)", margin: "10px 0 22px" }}>{t.faqH}</h2>
        <div className="stack-2" style={{ maxWidth: 820 }}>
          {t.faqs.map(([q, a], i) => (
            <div key={q} style={{ border: "1px solid hsl(0 0% 100% / .13)", borderRadius: 10, background: "hsl(0 0% 100% / .03)" }}>
              <button className="spread" style={{ width: "100%", background: "none", border: 0, padding: "13px 15px", color: "inherit", textAlign: "left" }} onClick={() => setFaq(faq === i ? null : i)}>
                <span className="sm" style={{ fontWeight: 500 }}>{q}</span>
                <ChevronDown size={15} style={{ transform: faq === i ? "rotate(180deg)" : undefined, transition: ".15s", flex: "none" }} />
              </button>
              {faq === i && <p className="sm" style={{ padding: "0 15px 14px", color: "hsl(42 22% 76%)" }}>{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">
        <div className="row" style={{ gap: 8 }}><Scale size={14} /> <span>{t.foot}</span></div>
        <div className="row" style={{ gap: 16 }}>
          <Link to="/docs">Docs</Link>
          <Link to="/arsitektur">Arsitektur</Link>
          <Link to="/ketentuan">Ketentuan</Link>
          <Link to="/privasi">Privasi</Link>
          <a href="https://github.com/ayarzuki/kerja-ai" target="_blank" rel="noreferrer" className="row" style={{ gap: 5 }}><Code2 size={13} /> GitHub</a>
        </div>
      </footer>
    </div>
  );
}

function KeyRoundIcon(p: { size?: number; style?: React.CSSProperties }) {
  return <Sparkles {...p} />;
}
