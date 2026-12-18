import { useState } from "react";
import { Plus, Users, Sparkles, Trash2, Shield, Target, Lock, Ear, GitCompare } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { Empty, Field, Modal, Notice, useLocal } from "../../components/ui";

interface Witness {
  id: string;
  name: string;
  role: string;
  source: string;
  cat: Record<string, string>;
}

const CATS = [
  { id: "posisi", label: "Posisi kita", icon: Shield, hint: "Bagian keterangan yang menguntungkan klien." },
  { id: "ambil", label: "Bisa diambil", icon: Target, hint: "Fakta netral yang bisa dipakai untuk membangun narasi." },
  { id: "serang", label: "Titik serang", icon: Target, hint: "Inkonsistensi, kontradiksi, atau dasar yang lemah." },
  { id: "jangan", label: "Jangan dibuka", icon: Lock, hint: "Area berbahaya yang justru memperkuat pihak lawan." },
  { id: "deauditu", label: "De auditu", icon: Ear, hint: "Keterangan yang hanya didengar dari orang lain." },
  { id: "silang", label: "Silang saksi", icon: GitCompare, hint: "Benturan dengan keterangan saksi lain." },
];

export default function BedahSaksi() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const [witnesses, setWitnesses] = useLocal<Witness[]>(`kerja/witnesses/${caseId}`, []);
  const [activeId, setActiveId] = useState<string | null>(witnesses[0]?.id ?? null);
  const active = witnesses.find((w) => w.id === activeId) ?? witnesses[0] ?? null;
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const setCat = (id: string, key: string, val: string) =>
    setWitnesses((ws) => ws.map((w) => (w.id === id ? { ...w, cat: { ...w.cat, [key]: val } } : w)));

  const draftAll = async () => {
    if (!active) return;
    if (!app.settings.apiKey) return setErr("Perlu API key untuk menyusun dossier dengan model.");
    setBusy(true);
    setErr(null);
    try {
      const docs = app.caseDocs.map((d) => d.text).join("\n\n").slice(0, 12000);
      const raw = await complete(
        app.settings,
        `Anda penyusun dossier pemeriksaan silang. HANYA dari keterangan saksi dan dokumen yang diberikan. Bila tidak ada dasar, tulis "tidak ada dasar dalam dokumen".
JSON: {"posisi":"...","ambil":"...","serang":"...","jangan":"...","deauditu":"...","silang":"...","pertanyaan":["...","..."]}`,
        `SAKSI: ${active.name} (${active.role})\nSUMBER: ${active.source}\n\nKETERANGAN/DOKUMEN:\n${docs || "(belum ada dokumen diunggah)"}`,
        { json: true },
      );
      const j = JSON.parse(raw.replace(/^```json/i, "").replace(/```$/, "").trim());
      const cat = { ...active.cat };
      for (const c of CATS) if (j[c.id]) cat[c.id] = String(j[c.id]);
      if (j.pertanyaan) cat.silang = `${cat.silang || ""}\n\nUsulan pertanyaan:\n- ${(j.pertanyaan as string[]).join("\n- ")}`;
      setWitnesses((ws) => ws.map((w) => (w.id === active.id ? { ...w, cat } : w)));
      app.toast("Dossier disusun.");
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
          <div className="eyebrow">Pemeriksaan silang</div>
          <h1>Persiapan saksi</h1>
          <p className="sub">Enam kategori dossier per saksi. Fakta tanpa dasar dokumen ditandai, bukan dikarang.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={draftAll} disabled={busy || !active}><Sparkles size={14} /> {busy ? "Menyusun…" : "Susun dossier"}</button>
          <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Saksi</button>
        </div>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      {witnesses.length === 0 ? (
        <div className="card"><Empty title="Belum ada saksi" body="Tambahkan saksi dan sumber keterangannya (keterangan tertulis hal. N atau rekaman menit ke-N), lalu susun dossier." action={<button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Tambah saksi</button>} /></div>
      ) : (
        <div className="ws" style={{ height: "calc(100vh - 190px)", border: "1px solid hsl(var(--line))", borderRadius: 12, overflow: "hidden", background: "hsl(var(--card))" }}>
          <aside className="ws-sub">
            <div className="eyebrow" style={{ padding: "4px 4px 8px" }}>Saksi ({witnesses.length})</div>
            {witnesses.map((w) => (
              <button key={w.id} className={`rail-item ${active?.id === w.id ? "on" : ""}`} style={{ color: active?.id === w.id ? "hsl(var(--gold))" : "hsl(var(--ink-2))", background: active?.id === w.id ? "hsl(var(--gold)/.1)" : undefined, height: "auto", padding: "7px 8px", display: "block", textAlign: "left" }} onClick={() => setActiveId(w.id)}>
                <div className="truncate" style={{ fontSize: 12.5 }}>{w.name}</div>
                <div className="xs dim truncate">{w.role || "saksi"}</div>
              </button>
            ))}
          </aside>
          <div className="ws-body" style={{ overflowY: "auto" }}>
            {active && (
              <div style={{ padding: 18 }}>
                <div className="spread" style={{ marginBottom: 14 }}>
                  <div>
                    <div className="row" style={{ gap: 7 }}><Users size={15} style={{ color: "hsl(var(--gold))" }} /><h2 style={{ fontSize: 19 }}>{active.name}</h2></div>
                    <div className="xs dim">{active.role} · {active.source || "sumber belum diisi"}</div>
                  </div>
                  <button className="btn icon ghost" aria-label="Hapus saksi" title="Hapus saksi" onClick={() => { setWitnesses((ws) => ws.filter((x) => x.id !== active.id)); setActiveId(null); }}><Trash2 size={14} /></button>
                </div>
                <div className="grid-2">
                  {CATS.map((c) => {
                    const Icon = c.icon;
                    return (
                      <div key={c.id} className="card pad stack-2">
                        <div className="row" style={{ gap: 6 }}>
                          <Icon size={13} style={{ color: "hsl(var(--gold))" }} />
                          <span style={{ fontSize: 12.5, fontWeight: 600 }}>{c.label}</span>
                        </div>
                        <div className="xs dim">{c.hint}</div>
                        <textarea className="textarea" style={{ minHeight: 82, fontSize: 12.5 }} value={active.cat[c.id] || ""} onChange={(e) => setCat(active.id, c.id, e.target.value)} placeholder="—" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {add && (
        <AddWitness onClose={() => setAdd(false)} onAdd={(w) => { setWitnesses((x) => [...x, w]); setActiveId(w.id); setAdd(false); }} />
      )}
    </div>
  );
}

function AddWitness({ onClose, onAdd }: { onClose: () => void; onAdd: (w: Witness) => void }) {
  const [f, setF] = useState({ name: "", role: "", source: "" });
  return (
    <Modal
      title="Tambah saksi"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" onClick={() => { if (!f.name.trim()) return; onAdd({ id: `w_${Date.now().toString(36)}`, ...f, cat: {} }); }}>Tambah</button></>}
    >
      <div className="stack-3">
        <Field label="Nama saksi" required><input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Peran" hint="Saksi fakta, saksi ahli, saksi perusahaan, HR, dsb."><input className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
        <Field label="Sumber keterangan" hint="Keterangan tertulis hal. N, rekaman sidang menit ke-N"><input className="input" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
