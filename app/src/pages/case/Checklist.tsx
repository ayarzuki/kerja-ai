import { useState } from "react";
import { ArrowRight, Plus, Printer, RotateCcw, Trash2 } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { Checklist as ChecklistData, ChecklistItem, ChecklistTahap } from "../../lib/types";
import { TAHAP, TAHAP_ORDER, checklistText, effectiveTenggat, emptyChecklist, progress } from "../../lib/checklist";
import { todayISO, workdaysBetween } from "../../lib/workdays";
import { Confirm, CopyButton } from "../../components/ui";

export default function Checklist() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const kase = app.cases.find((c) => c.id === caseId);
  const data: Omit<ChecklistData, "updatedAt"> = app.checklists.find((c) => c.caseId === caseId) ?? emptyChecklist(caseId);
  const save = (items: ChecklistItem[]) => app.saveChecklist({ ...data, items });
  const patchItem = (id: string, p: Partial<ChecklistItem>) => save(data.items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const today = todayISO();
  const modules = {
    bipartit: app.bipartit.find((b) => b.caseId === caseId) ?? null,
    mediasi: app.mediasi.find((m) => m.caseId === caseId) ?? null,
    phi: app.phi.find((p) => p.caseId === caseId) ?? null,
  };
  const [baru, setBaru] = useState<Record<ChecklistTahap, string>>({ phk: "", bipartit: "", mediasi: "", phi: "" });
  const [reset, setReset] = useState(false);
  const all = progress(data.items);

  const addItem = (tahap: ChecklistTahap) => {
    const label = baru[tahap].trim();
    if (!label) return;
    save([...data.items, { id: uid("ck"), tahap, label, basis: "", pic: "", tenggat: "", done: false, custom: true }]);
    setBaru({ ...baru, [tahap]: "" });
  };

  const sisa = (date: string) => {
    const left = workdaysBetween(today, date) ?? 0;
    return left < 0 ? { text: `lewat ${-left} hari kerja`, tone: "danger" } : left === 0 ? { text: "hari ini", tone: "warn" } : { text: `${left} hari kerja lagi`, tone: left <= 3 ? "warn" : "" };
  };

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Kesiapan · {all.done}/{all.total}</div>
          <h1>Checklist</h1>
          <p className="sub">Langkah dan berkas per tahap: PHK, bipartit, mediasi, dan sidang PHI, dengan penanggung jawab dan tenggat.</p>
        </div>
        <div className="row no-print" style={{ gap: 8 }}>
          <CopyButton text={checklistText(data.items, modules, today, kase?.title)} label="Salin teks" />
          <button className="btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="stack-4">
        {TAHAP_ORDER.map((t) => {
          const items = data.items.filter((i) => i.tahap === t);
          const pr = progress(data.items, t);
          return (
            <div key={t} className="card" data-testid={`pt-tahap-${t}`}>
              <div className="card-hd">
                <span className="eyebrow">{TAHAP[t].label}</span>
                <div className="row" style={{ gap: 8 }}>
                  <span className={`badge ${pr.done === pr.total && pr.total > 0 ? "ok" : ""}`} data-testid={`pt-progress-${t}`}>{pr.done}/{pr.total}</span>
                  <button className="btn sm ghost no-print" onClick={() => navigate(t === "phk" ? `/p/${caseId}/pasca-phk` : `/p/${caseId}/${TAHAP[t].route}`)}>Buka <ArrowRight size={12} /></button>
                </div>
              </div>
              <div className="card-bd stack-3">
                {items.map((i) => {
                  const tg = effectiveTenggat(i, modules, today);
                  const s = tg && !i.done ? sisa(tg.date) : null;
                  return (
                    <div key={i.id} className="stack-2" data-testid="pt-item" style={{ borderBottom: "1px solid hsl(var(--line))", paddingBottom: 10 }}>
                      <label className="row sm" style={{ gap: 8, alignItems: "flex-start" }}>
                        <input type="checkbox" checked={i.done} onChange={(e) => patchItem(i.id, { done: e.target.checked })} aria-label={i.label} style={{ marginTop: 3 }} />
                        <span style={{ textDecoration: i.done ? "line-through" : undefined, color: i.done ? "hsl(var(--ink-2))" : undefined }}>{i.label}</span>
                      </label>
                      {i.basis && <div className="xs dim" style={{ paddingLeft: 24 }}>Dasar: {i.basis}</div>}
                      <div className="row wrap" style={{ gap: 8, paddingLeft: 24 }}>
                        <input className="input sm" style={{ maxWidth: 180 }} aria-label={`Penanggung jawab: ${i.label}`} placeholder="Penanggung jawab" value={i.pic} onChange={(e) => patchItem(i.id, { pic: e.target.value })} />
                        <input type="date" className="input sm" style={{ maxWidth: 160 }} aria-label={`Tenggat: ${i.label}`} value={i.tenggat} onChange={(e) => patchItem(i.id, { tenggat: e.target.value })} />
                        {tg && <span className="xs dim mono">{tg.auto ? `otomatis ${tg.date}` : ""}</span>}
                        {s && <span className={`badge ${s.tone}`}>{s.text}</span>}
                        {i.custom && <button className="btn icon ghost no-print" aria-label={`Hapus langkah ${i.label}`} title="Hapus" onClick={() => save(data.items.filter((x) => x.id !== i.id))}><Trash2 size={13} /></button>}
                      </div>
                    </div>
                  );
                })}
                <div className="row no-print" style={{ gap: 8 }}>
                  <input className="input" aria-label={`Langkah baru ${TAHAP[t].label}`} placeholder="Tambah langkah" value={baru[t]} onChange={(e) => setBaru({ ...baru, [t]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addItem(t)} />
                  <button className="btn" aria-label={`Tambah langkah ${TAHAP[t].label}`} onClick={() => addItem(t)} disabled={!baru[t].trim()}><Plus size={14} /></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="xs dim" style={{ marginTop: 12 }}>
        Tenggat otomatis diambil dari halaman bipartit, mediasi, dan PHI; isi tanggal sendiri untuk menggantinya. Hari kerja Senin–Jumat, libur nasional belum dihitung.
        Langkah tanpa dasar pasal adalah langkah praktis, bukan kewajiban hukum.
      </p>
      <button className="btn sm ghost no-print" style={{ marginTop: 8 }} onClick={() => setReset(true)}><RotateCcw size={12} /> Kembalikan ke templat</button>
      {reset && <Confirm title="Kembalikan checklist?" body="Centang, penanggung jawab, tenggat, dan langkah tambahan akan dihapus." okLabel="Kembalikan" onCancel={() => setReset(false)} onOk={() => { save(emptyChecklist(caseId).items); setReset(false); }} />}
    </div>
  );
}
