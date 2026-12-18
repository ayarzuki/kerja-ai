import { useRef, useState } from "react";
import { UploadCloud, FileText, Trash2, ArrowLeft, Search } from "lucide-react";
import { useApp } from "../../lib/store";
import { Link, navigate, usePath } from "../../lib/router";
import { Confirm, Empty, Notice } from "../../components/ui";

export default function Documents() {
  const app = useApp();
  const path = usePath();
  const m = path.match(/^\/p\/([^/]+)\/d(?:\/([^/]+))?(?:\/(\d+))?/);
  const caseId = m?.[1] ?? "";
  const docId = m?.[2];
  const pageNo = Number(m?.[3] || 0);
  const doc = app.caseDocs.find((d) => d.id === docId);
  const [busy, setBusy] = useState<string | null>(null);
  const [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [q, setQ] = useState("");

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr(null);
    for (const file of Array.from(files)) {
      if (file.size > 40 * 1024 * 1024) {
        setErr(`${file.name} lebih dari 40 MB. Pecah dulu PDF-nya.`);
        continue;
      }
      setBusy(file.name);
      setProg({ done: 0, total: 0 });
      try {
        // pdf.js + its worker are ~1.2 MB; load them only when a file is picked.
        const { extractText, guessKind } = await import("../../lib/pdf");
        const pages = await extractText(file);
        const text = pages.map((p) => p.text).join("\n\n");
        if (text.trim().length < 40) throw new Error("Tidak ada teks yang bisa diekstrak. Kemungkinan PDF hasil scan — perlu OCR.");
        app.addDoc({
          caseId,
          name: file.name,
          kind: guessKind(file.name),
          size: file.size,
          pages,
          text,
        });
        app.toast(`${file.name}: ${pages.length} halaman dibaca.`);
      } catch (e: any) {
        setErr(`${file.name}: ${String(e?.message || e)}`);
      } finally {
        setBusy(null);
        setProg(null);
      }
    }
    if (input.current) input.current.value = "";
  };

  if (doc) {
    const page = pageNo ? doc.pages.find((p) => p.n === pageNo) : null;
    return (
      <div className="reader">
        <aside className="reader-nav">
          <button className="btn ghost sm" style={{ marginBottom: 8 }} onClick={() => navigate(`/p/${caseId}/d`)}>
            <ArrowLeft size={13} /> Semua dokumen
          </button>
          <div className="eyebrow" style={{ padding: "6px 4px" }}>Halaman</div>
          {doc.pages.map((p) => (
            <Link key={p.n} to={`/p/${caseId}/d/${doc.id}/${p.n}`} className={`rail-item ${pageNo === p.n ? "on" : ""}`} style={{ color: pageNo === p.n ? "hsl(var(--gold))" : "hsl(var(--ink-2))", background: pageNo === p.n ? "hsl(var(--gold)/.1)" : undefined }}>
              <span className="mono xs">{String(p.n).padStart(2, "0")}</span>
              <span className="truncate">{p.text.slice(0, 40) || "(kosong)"}</span>
            </Link>
          ))}
        </aside>
        <div className="reader-body">
          <div className="doc-page">
            <div className="page-hd">
              <div>
                <div className="eyebrow">{doc.kind} · {(doc.size / 1024).toFixed(0)} KB</div>
                <h1 style={{ fontSize: 22 }}>{doc.name}</h1>
              </div>
              <Link className="btn" to={`/p/${caseId}/c`}>Tanya tentang dokumen ini</Link>
            </div>
            {page ? (
              <>
                <div className="pg">Halaman {page.n} dari {doc.pages.length}</div>
                <div className="paper">{page.text}</div>
              </>
            ) : (
              doc.pages.map((p) => (
                <div key={p.n}>
                  <div className="pg">Halaman {p.n}</div>
                  <div className="paper">{p.text || "(tidak ada teks di halaman ini)"}</div>
                </div>
              ))
            )}
            <p className="xs dim" style={{ marginTop: 14 }}>
              Teks diekstrak di browser dari PDF asli. Tata letak tidak dipertahankan; selalu buka PDF asli untuk kutipan resmi.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const filtered = app.caseDocs.filter((d) => (d.name + d.kind + d.text).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Berkas perkara</div>
          <h1>Dokumen</h1>
          <p className="sub">PDF, TXT, atau Markdown. Teks dibaca per halaman dan dijadikan sumber jawaban. Ekstraksi berjalan di perangkat Anda.</p>
        </div>
        <button className="btn primary" onClick={() => input.current?.click()}><UploadCloud size={15} /> Unggah</button>
      </div>

      <input ref={input} type="file" multiple accept=".pdf,.txt,.md" hidden onChange={(e) => upload(e.target.files)} />

      <div
        className={`drop ${over ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
      >
        <UploadCloud size={22} style={{ color: "hsl(var(--gold))", marginBottom: 6 }} />
        <div style={{ fontWeight: 500 }}>Seret PDF ke sini, atau klik Unggah</div>
        <div className="xs dim" style={{ marginTop: 4 }}>PKWT, surat PHK, SP, risalah, slip upah, gugatan · maks 40 MB per file</div>
        {busy && (
          <div className="xs" style={{ marginTop: 8, color: "hsl(var(--gold))" }}>
            Membaca {busy}… {prog?.total ? `${prog.done}/${prog.total} halaman` : ""}
          </div>
        )}
      </div>

      {err && <div style={{ marginTop: 12 }}><Notice kind="danger">{err}</Notice></div>}

      <div className="row" style={{ margin: "18px 0 10px" }}>
        <div className="row grow" style={{ gap: 8, maxWidth: 380 }}>
          <Search size={14} className="dim" />
          <input className="input sm" placeholder="Cari di dokumen…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="xs dim">{app.caseDocs.length} dokumen · {app.caseDocs.reduce((s, d) => s + d.pages.length, 0)} halaman</span>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><Empty title="Belum ada dokumen" body="Unggah kontrak atau surat PHK untuk mulai. Tanpa dokumen, jawaban hanya bersumber dari korpus regulasi." /></div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>Nama</th><th>Jenis</th><th className="num">Halaman</th><th className="num">Ukuran</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link to={`/p/${caseId}/d/${d.id}`} className="row" style={{ gap: 7, fontWeight: 500 }}>
                      <FileText size={14} style={{ color: "hsl(var(--gold))" }} /> {d.name}
                    </Link>
                  </td>
                  <td><span className="badge">{d.kind}</span></td>
                  <td className="num">{d.pages.length}</td>
                  <td className="num">{(d.size / 1024).toFixed(0)} KB</td>
                  <td style={{ width: 40 }}>
                    <button className="btn icon ghost" onClick={() => setConfirm(d.id)} aria-label="Hapus" title="Hapus"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirm && (
        <Confirm
          title="Hapus dokumen?"
          body="Dokumen dan teks hasil ekstraksi akan dihapus dari perangkat ini. Chat yang sudah ada tetap tersimpan."
          onCancel={() => setConfirm(null)}
          onOk={() => { app.deleteDoc(confirm); setConfirm(null); app.toast("Dokumen dihapus."); }}
        />
      )}
    </div>
  );
}
