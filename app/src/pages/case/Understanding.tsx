import { useState } from "react";
import { Layers, Play, ChevronRight, Scale, Quote } from "lucide-react";
import { useApp } from "../../lib/store";
import { Link, usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { searchCorpus } from "../../lib/corpus";
import { Notice, useLocal } from "../../components/ui";

const LAYERS = [
  { n: 1, key: "Berkas", en: "Files", color: "158 55% 45%", desc: "PDF/dokumen mentah yang diunggah ke perkara." },
  { n: 2, key: "Teks", en: "Text", color: "150 50% 55%", desc: "Halaman, paragraf, dan hasil ekstraksi teks per halaman." },
  { n: 3, key: "Pengetahuan", en: "Knowledge", color: "140 45% 62%", desc: "Pasal dan doktrin yang relevan dengan fakta perkara." },
  { n: 4, key: "Fakta", en: "Facts", color: "212 60% 58%", desc: "Siapa melakukan apa, di mana, kapan, bagaimana — dengan sumber." },
  { n: 5, key: "Sintesis", en: "Synthesis", color: "262 55% 62%", desc: "Argumen, celah bukti, dan strategi yang bisa diuji." },
];

interface Facts {
  pihak: string[];
  tanggal: { tanggal: string; peristiwa: string; sumber: string }[];
  angka: { item: string; nilai: string; sumber: string }[];
  klaim: { klaim: string; dukung: string; lawan: string }[];
  celah: string[];
}

export default function Understanding() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);
  const docs = app.caseDocs;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [facts, setFacts] = useLocal<Facts | null>(`kerja/facts/${caseId}`, null);

  const pages = docs.reduce((s, d) => s + d.pages.length, 0);
  const chars = docs.reduce((s, d) => s + d.text.length, 0);
  const relevant = c ? searchCorpus(`${c.title} ${c.summary}`, 12) : [];
  const counts = [docs.length, pages, relevant.length, facts ? facts.tanggal.length + facts.klaim.length : 0, app.caseChats.filter((m) => m.role === "assistant").length];

  const run = async () => {
    if (!app.settings.apiKey) return setErr("Tambahkan API key di Pengaturan untuk menjalankan ekstraksi fakta.");
    if (!docs.length) return setErr("Unggah minimal satu dokumen dulu.");
    setBusy(true);
    setErr(null);
    try {
      const corpus = docs
        .map((d) => d.pages.map((p) => `[${d.name} hal. ${p.n}]\n${p.text}`).join("\n"))
        .join("\n\n")
        .slice(0, 16000);
      const raw = await complete(
        app.settings,
        `Anda analis berkas ketenagakerjaan. Ekstrak fakta HANYA dari teks yang diberikan. Jangan menambah fakta. Setiap item wajib menyebut sumber dalam format "nama dokumen hal. N". Bila tidak ada, tulis "tidak disebut".
Keluarkan JSON valid: {"pihak":["..."],"tanggal":[{"tanggal":"YYYY-MM-DD atau teks","peristiwa":"...","sumber":"..."}],"angka":[{"item":"upah|pesangon|denda|lain","nilai":"...","sumber":"..."}],"klaim":[{"klaim":"...","dukung":"...","lawan":"..."}],"celah":["..."]}`,
        `TEKS BERKAS:\n\n${corpus}`,
        { json: true },
      );
      const j = JSON.parse(raw.replace(/^```json/i, "").replace(/```$/, "").trim());
      setFacts(j);
      app.toast("Fakta diekstrak dari dokumen.");
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Pemahaman berkas</div>
          <h1>Lima lapis pengetahuan</h1>
          <p className="sub">Setiap fakta menyimpan jejak ke halaman asalnya. Lapisan atas hanya boleh memakai isi lapisan di bawahnya.</p>
        </div>
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? "Mengekstrak…" : <><Play size={14} /> Ekstrak fakta</>}
        </button>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      <div className="layers">
        {LAYERS.map((l, i) => {
          const pct = counts[i] === 0 ? 0 : Math.min(100, 24 + i * 18);
          return (
            <div className="layer" key={l.n}>
              <div className="lv" style={{ background: `hsl(${l.color})` }}>L{l.n}</div>
              <div style={{ width: 120 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{l.key}</div>
                <div className="xs dim">{l.en}</div>
              </div>
              <div className="grow">
                <div className="sm">{l.desc}</div>
                <div className="row" style={{ gap: 8, marginTop: 6 }}>
                  <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                  <span className="xs mono dim">{counts[i]}</span>
                </div>
              </div>
              {i === 1 && <Link to={`/p/${caseId}/d`} className="btn sm">Dokumen <ChevronRight size={12} /></Link>}
              {i === 4 && <Link to={`/p/${caseId}/c`} className="btn sm">Tanya <ChevronRight size={12} /></Link>}
            </div>
          );
        })}
      </div>

      <div style={{ height: 18 }} />

      {facts ? (
        <div className="grid-2">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Pihak</span></div>
            <div className="card-bd stack-2">
              {facts.pihak.map((p, i) => <div key={i} className="row" style={{ gap: 8, fontSize: 13 }}><span className="badge">{i + 1}</span> {p}</div>)}
            </div>
          </div>
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Celah yang perlu ditutup</span></div>
            <div className="card-bd stack-2">
              {facts.celah.map((p, i) => <div key={i} className="sm row" style={{ gap: 8, alignItems: "flex-start" }}><span className="gold">•</span> {p}</div>)}
            </div>
          </div>
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Garis waktu fakta</span></div>
            <div className="card-bd stack-3" style={{ maxHeight: 330, overflow: "auto" }}>
              {facts.tanggal.map((t, i) => (
                <div key={i} className="stack-1" style={{ paddingLeft: 12, borderLeft: "2px solid hsl(var(--line))" }}>
                  <div className="row" style={{ gap: 7 }}><span className="mono xs gold">{t.tanggal}</span></div>
                  <div style={{ fontSize: 12.5 }}>{t.peristiwa}</div>
                  <div className="xs dim">{t.sumber}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Angka & klaim</span></div>
            <div className="card-bd stack-3">
              {facts.angka.map((a, i) => (
                <div key={i} className="spread" style={{ fontSize: 12.5 }}>
                  <span className="muted">{a.item}</span>
                  <span className="mono">{a.nilai}</span>
                </div>
              ))}
              <hr />
              {facts.klaim.map((k, i) => (
                <div key={i} className="stack-1">
                  <div style={{ fontSize: 12.5, fontWeight: 500 }}>{k.klaim}</div>
                  <div className="xs" style={{ color: "hsl(var(--ok))" }}>+ {k.dukung}</div>
                  <div className="xs" style={{ color: "hsl(var(--danger))" }}>− {k.lawan}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card pad">
          <div className="row" style={{ alignItems: "flex-start", gap: 12 }}>
            <Layers size={18} style={{ color: "hsl(var(--gold))", flex: "none", marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Belum ada fakta terekstrak</div>
              <p className="sm muted" style={{ marginTop: 4, maxWidth: "70ch" }}>
                Tekan <strong>Ekstrak fakta</strong>. Model akan membaca {pages} halaman ({Math.round(chars / 1000)} ribu karakter) dan mengembalikan pihak, tanggal,
                angka, klaim, serta celah bukti — semuanya dengan sumber. Ini satu panggilan model; biayanya kecil tetapi tidak nol.
              </p>
              <p className="xs dim" style={{ marginTop: 6 }}>
                Lapisan L3 ({relevant.length} pasal relevan) dihitung lokal dari korpus, tanpa memakai token.
              </p>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: 18 }} className="card pad">
        <div className="row" style={{ marginBottom: 10 }}><Scale size={15} style={{ color: "hsl(var(--gold))" }} /><span className="eyebrow">Pasal yang menyusun L3</span></div>
        <div className="grid-2">
          {relevant.slice(0, 6).map((r) => (
            <Link key={r.article.id} to={`/korpus?q=${encodeURIComponent(r.article.citation)}`} className="stack-1" style={{ display: "block", padding: 8, borderRadius: 8, background: "hsl(var(--card-2)/.5)" }}>
              <div className="row" style={{ gap: 6 }}><Quote size={11} style={{ color: "hsl(var(--gold))" }} /><span className="sm" style={{ fontWeight: 600 }}>{r.article.citation}</span></div>
              <p className="xs muted" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.article.text.slice(0, 200)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
