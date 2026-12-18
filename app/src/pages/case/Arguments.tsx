import { useState } from "react";
import { Plus, BookOpen, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { Field, Modal, Notice, useLocal } from "../../components/ui";

interface Arg {
  id: string;
  claim: string;
  basis: string;
  evidence: string;
  weakness: string;
}

export default function Arguments() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);
  const [args, setArgs] = useLocal<Arg[]>(`kerja/args/${caseId}`, []);
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const generate = async () => {
    if (!app.settings.apiKey) return setErr("Perlu API key untuk menyusun argumen dengan model.");
    setBusy(true);
    setErr(null);
    try {
      const docs = app.caseDocs.map((d) => d.text).join("\n\n").slice(0, 12000);
      const raw = await complete(
        app.settings,
        `Anda penyusun argumen hukum ketenagakerjaan. Buat 4-6 argumen. Setiap argumen wajib punya dasar pasal eksplisit; jika tidak ada dasar, jangan dibuat. Sebut bukti yang mendukung dan kelemahannya.
JSON: {"args":[{"claim":"...","basis":"[PP 35/2021 Pasal ...]","evidence":"...","weakness":"..."}]}`,
        `PERKARA: ${c?.title}\nPosisi: ${c?.role}\nRingkasan: ${c?.summary}\n\nDOKUMEN:\n${docs || "(belum ada)"}`,
        { json: true },
      );
      const j = JSON.parse(raw.replace(/^```json/i, "").replace(/```$/, "").trim());
      const next = (j.args ?? []).map((a: any, i: number) => ({ id: `a_${Date.now()}_${i}`, claim: a.claim || "", basis: a.basis || "", evidence: a.evidence || "", weakness: a.weakness || "" }));
      setArgs((x) => [...next, ...x]);
      app.toast(`${next.length} argumen ditambahkan.`);
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const update = (id: string, k: keyof Arg, v: string) => setArgs((x) => x.map((a) => (a.id === id ? { ...a, [k]: v } : a)));

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Strategi</div>
          <h1>Argumen</h1>
          <p className="sub">Setiap argumen harus punya dasar pasal, bukti pendukung, dan kelemahan yang diakui. Yang tidak punya dasar tidak dipakai.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={generate} disabled={busy}><Sparkles size={14} /> {busy ? "Menyusun…" : "Susun dari berkas"}</button>
          <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Argumen</button>
        </div>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      {args.length === 0 ? (
        <div className="card pad">
          <p className="sm muted">Belum ada argumen. Tambahkan manual, atau susun dari dokumen (satu panggilan model). Kerangka yang dipakai: klaim → dasar pasal → bukti → kelemahan.</p>
        </div>
      ) : (
        <div className="stack-3">
          {args.map((a, i) => (
            <div key={a.id} className="card">
              <div className="card-hd">
                <div className="row" style={{ gap: 8 }}><span className="badge gold">{i + 1}</span><input className="input sm" style={{ width: 420, fontWeight: 600 }} value={a.claim} onChange={(e) => update(a.id, "claim", e.target.value)} /></div>
                <button className="btn icon ghost" aria-label="Hapus argumen" title="Hapus argumen" onClick={() => setArgs((x) => x.filter((y) => y.id !== a.id))}><Trash2 size={13} /></button>
              </div>
              <div className="card-bd grid-3">
                <Field label="Dasar pasal"><textarea className="textarea" style={{ minHeight: 64, fontSize: 12.5 }} value={a.basis} onChange={(e) => update(a.id, "basis", e.target.value)} /></Field>
                <Field label="Bukti pendukung"><textarea className="textarea" style={{ minHeight: 64, fontSize: 12.5 }} value={a.evidence} onChange={(e) => update(a.id, "evidence", e.target.value)} /></Field>
                <Field label="Kelemahan"><textarea className="textarea" style={{ minHeight: 64, fontSize: 12.5 }} value={a.weakness} onChange={(e) => update(a.id, "weakness", e.target.value)} /></Field>
              </div>
            </div>
          ))}
        </div>
      )}

      {add && (
        <Modal
          title="Argumen baru"
          onClose={() => setAdd(false)}
          footer={<><button className="btn" onClick={() => setAdd(false)}>Batal</button><button className="btn primary" onClick={() => { setArgs((x) => [{ id: `a_${Date.now()}`, claim: "Argumen baru", basis: "", evidence: "", weakness: "" }, ...x]); setAdd(false); }}>Tambah</button></>}
        >
          <p className="sm muted">Setelah ditambahkan, isi kolom klaim, dasar pasal, bukti, dan kelemahan pada kartu.</p>
        </Modal>
      )}

      <div className="card pad" style={{ marginTop: 16 }}>
        <div className="row" style={{ gap: 8, marginBottom: 6 }}><BookOpen size={14} style={{ color: "hsl(var(--gold))" }} /><span className="eyebrow">Urutan penyajian yang lazim</span></div>
        <ol className="sm muted stack-1" style={{ paddingLeft: 18 }}>
          <li>Hubungan kerja dan dasar hukumnya</li>
          <li>Peristiwa yang menjadi sengketa</li>
          <li>Pemenuhan/ pelanggaran prosedur</li>
          <li>Hak yang timbul dan perhitungannya</li>
          <li>Permohonan putusan</li>
        </ol>
      </div>
    </div>
  );
}
