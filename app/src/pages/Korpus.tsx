import { useMemo, useState } from "react";
import { Search, Scale, ExternalLink, Filter } from "lucide-react";
import { Shell } from "../components/Shell";
import { articles, regulations, searchCorpus, CORPUS_META } from "../lib/corpus";
import { usePath } from "../lib/router";
import { Notice } from "../components/ui";

export default function Korpus() {
  const path = usePath();
  const initial = new URLSearchParams(path.split("?")[1] || "").get("q") || "";
  const [q, setQ] = useState(initial);
  const [reg, setReg] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    return searchCorpus(q, 40).filter((h) => reg === "all" || h.article.slug === reg);
  }, [q, reg]);

  const browsed = useMemo(
    () => articles.filter((a) => (reg === "all" || a.slug === reg) && (!q.trim() ? true : false)),
    [reg, q],
  );

  const detail = articles.find((a) => a.id === openId);

  return (
    <Shell>
      <div className="page">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Korpus lokal · {CORPUS_META.articles} pasal</div>
            <h1>Regulasi ketenagakerjaan</h1>
            <p className="sub">Teks resmi yang dibundel ke aplikasi. Pencarian berjalan lokal dengan BM25; tidak memakai token dan bekerja offline.</p>
          </div>
          <span className="badge ok">offline-ready</span>
        </div>

        <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
          <div className="row grow" style={{ gap: 8, maxWidth: 460 }}>
            <Search size={15} className="dim" />
            <input className="input" placeholder="Cari: pesangon, PKWT, surat peringatan, upah lembur…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="select" style={{ width: 220 }} value={reg} onChange={(e) => setReg(e.target.value)}>
            <option value="all">Semua regulasi</option>
            {regulations.map((r) => <option key={r.slug} value={r.slug}>{r.short}</option>)}
          </select>
          <span className="xs dim">{q.trim() ? `${results.length} hasil` : `${browsed.length} pasal ditampilkan`}</span>
        </div>

        {q.trim() === "" && (
          <div className="grid-3" style={{ marginBottom: 16 }}>
            {regulations.map((r) => (
              <button key={r.slug} className="card pad hover" style={{ textAlign: "left" }} onClick={() => setReg(r.slug)}>
                <div className="spread"><span className="badge gold">{r.kind === "PUTUSAN" ? "PUTUSAN" : `${r.kind} ${r.number}/${r.year}`}</span><Scale size={13} className="dim" /></div>
                <div style={{ fontSize: 13, fontWeight: 600, marginTop: 7 }}>{r.title}</div>
                <div className="xs dim" style={{ marginTop: 4 }}>{r.articles} pasal · sumber resmi</div>
              </button>
            ))}
          </div>
        )}

        {q.trim() !== "" && results.length === 0 && (
          <Notice kind="warn">Tidak ada pasal yang cocok. Coba kata kunci lain — pencarian memakai stem sederhana, bukan sinonim lengkap.</Notice>
        )}

        <div className="stack-2" style={{ marginTop: 10 }}>
          {(q.trim() ? results.map((r) => r.article) : browsed).slice(0, q.trim() ? 40 : 60).map((a) => (
            <div key={a.id} className="card">
              <button className="spread" style={{ width: "100%", background: "none", border: 0, padding: "12px 15px", textAlign: "left", color: "inherit" }} onClick={() => setOpenId(openId === a.id ? null : a.id)}>
                <div>
                  <div className="row" style={{ gap: 7 }}>
                    <span className="badge gold">{a.reg}</span>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{a.kind === "PUTUSAN" ? `No. ${a.pasal}` : `Pasal ${a.pasal}`}</span>
                    {a.babTitle && <span className="xs dim">Bab {a.bab} — {a.babTitle}</span>}
                    {a.amendedBy && <span className="badge warn">diubah {a.amendedBy}</span>}
                  </div>
                  <p className="sm muted" style={{ marginTop: 5, maxWidth: "90ch", display: openId === a.id ? "none" : "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {a.text.replace(/\s+/g, " ")}
                  </p>
                </div>
                <span className="xs dim">{openId === a.id ? "tutup" : "buka"}</span>
              </button>
              {openId === a.id && (
                <div className="card-bd" style={{ borderTop: "1px solid hsl(var(--line-2))" }}>
                  <div className="paper" style={{ padding: "18px 20px", fontSize: 13.5, fontFamily: "var(--font-ui)", lineHeight: 1.8, boxShadow: "none" }}>{a.text}</div>
                  <div className="row" style={{ marginTop: 10, justifyContent: "space-between" }}>
                    <span className="xs dim">Sumber: {regulations.find((r) => r.slug === a.slug)?.source}</span>
                    <a className="xs gold row" href={regulations.find((r) => r.slug === a.slug)?.source} target="_blank" rel="noreferrer" style={{ gap: 4 }}>Salinan resmi <ExternalLink size={11} /></a>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {!q.trim() && (
          <div className="card pad" style={{ marginTop: 16 }}>
            <div className="row" style={{ gap: 7, marginBottom: 4 }}><Filter size={13} className="dim" /><span className="eyebrow">Cakupan korpus</span></div>
            <p className="xs muted">
              {regulations.map((r) => `${r.short} (${r.articles} pasal${r.status === "partial" ? ", sebagian" : ""})`).join(" · ")}. Teks berasal dari salinan resmi JDIH Kemnaker/BPK dan diproses otomatis;
              beberapa artefak OCR mungkin tersisa. Selalu bandingkan dengan salinan resmi sebelum diajukan.
            </p>
          </div>
        )}
      </div>
      {detail && null}
    </Shell>
  );
}
