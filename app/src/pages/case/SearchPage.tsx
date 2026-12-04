import { useMemo, useState } from "react";
import { Search, FileText, Scale, ArrowRight } from "lucide-react";
import { useApp } from "../../lib/store";
import { Link, usePath } from "../../lib/router";
import { searchCorpus } from "../../lib/corpus";

export default function SearchPage() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const initial = new URLSearchParams(path.split("?")[1] || "").get("q") || "";
  const [q, setQ] = useState(initial);

  const corpus = useMemo(() => (q.trim().length > 1 ? searchCorpus(q, 10) : []), [q]);
  const docHits = useMemo(() => {
    if (q.trim().length < 2) return [];
    const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
    const out: { doc: string; id: string; page: number; text: string; score: number }[] = [];
    for (const d of app.caseDocs) {
      for (const p of d.pages) {
        const low = p.text.toLowerCase();
        let score = 0;
        for (const t of terms) score += low.split(t).length - 1;
        if (score > 0) out.push({ doc: d.name, id: d.id, page: p.n, text: p.text, score });
      }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 8);
  }, [q, app.caseDocs]);

  const mark = (text: string) => {
    if (!q.trim()) return text;
    const terms = q.split(/\s+/).filter((t) => t.length > 2).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!terms.length) return text;
    const re = new RegExp(`(${terms.join("|")})`, "gi");
    const parts = text.split(re);
    return parts.map((p, i) => (re.test(p) ? <mark key={i} style={{ background: "hsl(var(--gold)/.25)", color: "inherit", borderRadius: 3, padding: "0 2px" }}>{p}</mark> : p));
  };

  const snippet = (text: string) => {
    const low = text.toLowerCase();
    const t = q.toLowerCase().split(/\s+/).find((x) => x.length > 2);
    const i = t ? low.indexOf(t) : -1;
    const start = Math.max(0, i - 160);
    return `${i > 160 ? "…" : ""}${text.slice(start, start + 420)}${text.length > start + 420 ? "…" : ""}`;
  };

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Pencarian silang</div>
          <h1>Cari fakta & pasal</h1>
          <p className="sub">Satu kotak untuk dokumen perkara dan korpus regulasi. Pencarian lokal; tidak memakai token.</p>
        </div>
      </div>

      <div className="row" style={{ gap: 8, marginBottom: 18 }}>
        <Search size={16} className="dim" />
        <input autoFocus className="input" placeholder="mis. pesangon, PKWT, surat peringatan, upah lembur…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {q.trim().length < 2 ? (
        <div className="sm dim">Ketik minimal dua karakter.</div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Regulasi · {corpus.length} hasil</span><Scale size={13} className="dim" /></div>
            <div className="card-bd stack-3">
              {corpus.length === 0 && <p className="sm dim">Tidak ada pasal yang cocok.</p>}
              {corpus.map((h) => (
                <Link key={h.article.id} to={`/korpus?q=${encodeURIComponent(h.article.citation)}`} className="stack-1" style={{ display: "block", paddingBottom: 10, borderBottom: "1px solid hsl(var(--line-2))" }}>
                  <div className="spread">
                    <span className="sm" style={{ fontWeight: 600 }}>{h.article.citation}</span>
                    <ArrowRight size={12} className="dim" />
                  </div>
                  <p className="xs muted" style={{ marginTop: 3 }}>{mark(snippet(h.article.text))}</p>
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Dokumen perkara · {docHits.length} halaman</span><FileText size={13} className="dim" /></div>
            <div className="card-bd stack-3">
              {docHits.length === 0 && <p className="sm dim">Tidak ada halaman yang cocok. Unggah dokumen di menu Dokumen.</p>}
              {docHits.map((h) => (
                <Link key={`${h.id}-${h.page}`} to={`/p/${caseId}/d/${h.id}/${h.page}`} className="stack-1" style={{ display: "block", paddingBottom: 10, borderBottom: "1px solid hsl(var(--line-2))" }}>
                  <div className="spread">
                    <span className="sm" style={{ fontWeight: 600 }}>{h.doc} · hal. {h.page}</span>
                    <ArrowRight size={12} className="dim" />
                  </div>
                  <p className="xs muted" style={{ marginTop: 3 }}>{mark(snippet(h.text))}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
