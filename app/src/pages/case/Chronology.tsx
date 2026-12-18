import { useState } from "react";
import { Plus, Sparkles, Trash2, Clock } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { Empty, Field, Modal, Notice } from "../../components/ui";

const WEIGHT = { kunci: "Kunci", pendukung: "Pendukung", latar: "Latar" } as const;

export default function Chronology() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const events = app.caseTimeline;
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const extract = async () => {
    if (!app.settings.apiKey) return setErr("Perlu API key untuk ekstraksi kronologi.");
    const corpus = app.caseDocs.map((d) => d.pages.map((p) => `[${d.name} hal. ${p.n}]\n${p.text}`).join("\n")).join("\n\n").slice(0, 16000);
    if (!corpus) return setErr("Unggah dokumen dulu.");
    setBusy(true);
    setErr(null);
    try {
      const raw = await complete(
        app.settings,
        `Ekstrak kronologi HANYA dari teks. Jangan mengarang tanggal. Bila tanggal tidak jelas, pakai teks seperti "sekitar Maret 2025". Setiap peristiwa wajib punya sumber "dokumen hal. N".
JSON: {"events":[{"date":"YYYY-MM-DD atau teks","title":"...","detail":"...","source":"...","weight":"kunci|pendukung|latar"}]}`,
        corpus,
        { json: true },
      );
      const j = JSON.parse(raw.replace(/^```json/i, "").replace(/```$/, "").trim());
      for (const e of j.events ?? []) {
        app.addTimeline({ caseId, date: String(e.date || "").slice(0, 10), title: e.title || "Peristiwa", detail: e.detail || "", source: e.source || "", weight: ["kunci", "pendukung", "latar"].includes(e.weight) ? e.weight : "pendukung" });
      }
      app.toast(`${(j.events ?? []).length} peristiwa ditambahkan.`);
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Garis waktu</div>
          <h1>Kronologi</h1>
          <p className="sub">Urutan peristiwa yang menjadi tulang punggung argumen. Setiap peristiwa menyebut sumbernya.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={extract} disabled={busy}><Sparkles size={14} /> {busy ? "Membaca…" : "Dari dokumen"}</button>
          <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Peristiwa</button>
        </div>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      {events.length === 0 ? (
        <div className="card"><Empty title="Kronologi masih kosong" body="Tambahkan peristiwa manual, atau ekstrak otomatis dari dokumen yang sudah diunggah." /></div>
      ) : (
        <div className="stack-3">
          {events.map((e, i) => (
            <div key={e.id} className="row" style={{ alignItems: "stretch", gap: 14 }}>
              <div className="col" style={{ width: 96, flex: "none", alignItems: "flex-end" }}>
                <span className="mono xs" style={{ color: "hsl(var(--gold))" }}>{e.date || "—"}</span>
                <span className="xs dim">{WEIGHT[e.weight]}</span>
              </div>
              <div style={{ width: 2, background: i === events.length - 1 ? "linear-gradient(hsl(var(--gold)), transparent)" : "hsl(var(--line))", flex: "none" }} />
              <div className="card grow" style={{ padding: 13 }}>
                <div className="spread">
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{e.title}</div>
                  <button className="btn icon ghost" onClick={() => app.removeTimeline(e.id)} aria-label="Hapus" title="Hapus"><Trash2 size={13} /></button>
                </div>
                {e.detail && <p className="sm muted" style={{ marginTop: 4 }}>{e.detail}</p>}
                {e.source && <div className="row xs dim" style={{ gap: 5, marginTop: 7 }}><Clock size={11} /> {e.source}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {add && <AddEvent caseId={caseId} onClose={() => setAdd(false)} />}
    </div>
  );
}

function AddEvent({ caseId, onClose }: { caseId: string; onClose: () => void }) {
  const app = useApp();
  const [f, setF] = useState({ date: new Date().toISOString().slice(0, 10), title: "", detail: "", source: "", weight: "kunci" });
  return (
    <Modal
      title="Peristiwa baru"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" onClick={() => { if (!f.title.trim()) return app.toast("Judul wajib.", true); app.addTimeline({ ...f, caseId, weight: f.weight as any }); onClose(); }}>Simpan</button></>}
    >
      <div className="stack-3">
        <div className="grid-2">
          <Field label="Tanggal"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Bobot">
            <select className="select" value={f.weight} onChange={(e) => setF({ ...f, weight: e.target.value })}>
              <option value="kunci">Kunci</option><option value="pendukung">Pendukung</option><option value="latar">Latar</option>
            </select>
          </Field>
        </div>
        <Field label="Peristiwa" required><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus /></Field>
        <Field label="Keterangan"><textarea className="textarea" value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} /></Field>
        <Field label="Sumber" hint="Contoh: PKWT hal. 1, risalah bipartit hal. 2"><input className="input" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
