import { useState } from "react";
import { AlertTriangle, FileText, Pencil, Plus, Printer, Trash2, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { Bukti as BuktiData, Pembuktian } from "../../lib/types";
import { BUKTI_JENIS, BUKTI_STATUS, SARAN_BUKTI, buktiLepas, daftarBuktiText, emptyPembuktian, kodeBukti, matriks, nextNomor, sortedBukti } from "../../lib/bukti";
import { CopyButton, Empty, Field, Modal, Notice } from "../../components/ui";

type Form = Omit<BuktiData, "id" | "nomor"> & { id?: string; nomor?: number };

const blank = (pihak: BuktiData["pihak"]): Form => ({ pihak, jenis: BUKTI_JENIS[0], uraian: "", asal: "", docId: "", halaman: "", status: "ada", klaim: [] });

export default function Bukti() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const kase = app.cases.find((c) => c.id === caseId);
  const data: Omit<Pembuktian, "updatedAt"> = app.pembuktian.find((p) => p.caseId === caseId) ?? emptyPembuktian(caseId);
  const save = (p: Partial<Pembuktian>) => app.savePembuktian({ ...data, ...p });
  const docs = app.docs.filter((d) => d.caseId === caseId);
  const mine: BuktiData["pihak"] = kase?.role === "pengusaha" ? "T" : "P";
  const [form, setForm] = useState<Form | null>(null);
  const [klaimBaru, setKlaimBaru] = useState("");
  const rows = matriks(data);
  const lepas = buktiLepas(data);
  const celah = rows.filter((r) => r.celah).length;

  const submit = () => {
    if (!form) return;
    const { id, nomor, ...rest } = form;
    if (id) {
      const old = data.bukti.find((x) => x.id === id)!;
      const n = rest.pihak === old.pihak ? old.nomor : nextNomor(data.bukti, rest.pihak);
      save({ bukti: data.bukti.map((x) => (x.id === id ? { ...rest, id, nomor: n } : x)) });
    } else {
      save({ bukti: [...data.bukti, { ...rest, id: uid("bk"), nomor: nomor ?? nextNomor(data.bukti, rest.pihak) }] });
    }
    setForm(null);
  };

  const addKlaim = () => {
    const label = klaimBaru.trim();
    if (!label) return;
    save({ klaim: [...data.klaim, { id: uid("kl"), label }] });
    setKlaimBaru("");
  };

  const toggleKlaim = (id: string) =>
    form && setForm({ ...form, klaim: form.klaim.includes(id) ? form.klaim.filter((k) => k !== id) : [...form.klaim, id] });

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Pembuktian</div>
          <h1>Bukti</h1>
          <p className="sub">Katalog bukti P/T dengan halaman dokumen, dan matriks bukti terhadap hak yang dituntut.</p>
        </div>
        <div className="row no-print" style={{ gap: 8 }}>
          <CopyButton text={daftarBuktiText(data, docs, kase?.title)} label="Salin daftar" />
          <button className="btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
          <button className="btn primary" onClick={() => setForm(blank(mine))}><Plus size={14} /> Bukti</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd">
          <span className="eyebrow">Matriks bukti × klaim</span>
          {celah > 0 ? <span className="badge warn" data-testid="bb-celah"><AlertTriangle size={10} /> {celah} klaim tanpa bukti kuat</span> : <span className="badge ok" data-testid="bb-celah">semua klaim punya bukti</span>}
        </div>
        <div className="card-bd stack-3">
          {rows.map((r) => (
            <div key={r.klaim.id} className="spread" data-testid="bb-klaim" style={{ alignItems: "flex-start", gap: 12, borderBottom: "1px solid hsl(var(--line))", paddingBottom: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div className="sm" style={{ fontWeight: 600 }}>{r.klaim.label}</div>
                {r.celah && SARAN_BUKTI[r.klaim.id] && <div className="xs dim">Saran umum: {SARAN_BUKTI[r.klaim.id]}</div>}
                <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
                  {r.bukti.length === 0 ? (
                    <span className="xs muted">Belum ada bukti.</span>
                  ) : (
                    r.bukti.map((b) => <span key={b.id} className={`badge ${BUKTI_STATUS[b.status].tone}`} title={b.uraian}>{kodeBukti(b)}</span>)
                  )}
                </div>
              </div>
              <div className="row" style={{ gap: 6, flex: "none" }}>
                {r.celah ? <span className="badge warn">celah</span> : <span className="badge ok">{r.kuat} kuat</span>}
                <button className="btn icon ghost no-print" aria-label={`Hapus klaim ${r.klaim.label}`} title="Hapus klaim" onClick={() => save({ klaim: data.klaim.filter((k) => k.id !== r.klaim.id) })}><X size={13} /></button>
              </div>
            </div>
          ))}
          <div className="row no-print" style={{ gap: 8 }}>
            <input className="input" aria-label="Klaim baru" placeholder="Tambah klaim, mis. upah lembur" value={klaimBaru} onChange={(e) => setKlaimBaru(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addKlaim()} />
            <button className="btn" onClick={addKlaim} disabled={!klaimBaru.trim()}>Tambah klaim</button>
          </div>
          <p className="xs dim">Celah berarti belum ada bukti berstatus “ada” untuk klaim itu. Penilaian bukti di PHI mengikuti hukum acara perdata (UU 2/2004 Pasal 57).</p>
        </div>
      </div>

      {lepas.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Notice kind="info">{lepas.length} bukti belum dikaitkan ke klaim: {lepas.map(kodeBukti).join(", ")}.</Notice>
        </div>
      )}

      {data.bukti.length === 0 ? (
        <div className="card"><Empty title="Belum ada bukti" body="Catat bukti pertama. Kode P-1, T-1, dan seterusnya diberikan otomatis." /></div>
      ) : (
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Katalog bukti</span><span className="xs dim">{data.bukti.length} bukti</span></div>
          <div className="card-bd stack-3">
            {sortedBukti(data.bukti).map((b) => {
              const doc = docs.find((d) => d.id === b.docId);
              return (
                <div key={b.id} className="spread" data-testid="bb-bukti" style={{ alignItems: "flex-start", gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="sm"><span className="mono" style={{ fontWeight: 600 }}>{kodeBukti(b)}</span> · {b.uraian || "…"} <span className="xs dim">({b.jenis})</span></div>
                    <div className="xs dim">
                      {[b.asal, b.klaim.map((id) => data.klaim.find((k) => k.id === id)?.label).filter(Boolean).join("; ")].filter(Boolean).join(" · ")}
                    </div>
                    {doc && (
                      <button className="btn sm ghost" style={{ paddingLeft: 0 }} onClick={() => navigate(`/p/${caseId}/d/${doc.id}${b.halaman && /^\d+$/.test(b.halaman) ? `/${b.halaman}` : ""}`)}>
                        <FileText size={12} /> {doc.name}{b.halaman ? ` · hal. ${b.halaman}` : ""}
                      </button>
                    )}
                  </div>
                  <div className="row" style={{ gap: 4, flex: "none" }}>
                    <span className={`badge ${BUKTI_STATUS[b.status].tone}`}>{BUKTI_STATUS[b.status].label}</span>
                    <button className="btn icon ghost no-print" aria-label={`Ubah bukti ${kodeBukti(b)}`} title="Ubah" onClick={() => setForm({ ...b })}><Pencil size={13} /></button>
                    <button className="btn icon ghost no-print" aria-label={`Hapus bukti ${kodeBukti(b)}`} title="Hapus" onClick={() => save({ bukti: data.bukti.filter((x) => x.id !== b.id) })}><Trash2 size={13} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {form && (
        <Modal
          title={form.id ? `Ubah bukti ${kodeBukti({ pihak: form.pihak, nomor: form.nomor ?? 0 })}` : "Bukti baru"}
          onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Batal</button><button className="btn primary" onClick={submit} disabled={!form.uraian.trim()}>Simpan bukti</button></>}
        >
          <div className="stack-3">
            <div className="grid-2">
              <Field label="Pihak">
                <select className="select" aria-label="Pihak pengaju bukti" value={form.pihak} onChange={(e) => setForm({ ...form, pihak: e.target.value as BuktiData["pihak"] })}>
                  <option value="P">P (penggugat/pekerja)</option>
                  <option value="T">T (tergugat/pengusaha)</option>
                </select>
              </Field>
              <Field label="Jenis">
                <select className="select" aria-label="Jenis bukti" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>
                  {BUKTI_JENIS.map((j) => <option key={j}>{j}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Uraian" required><input className="input" aria-label="Uraian bukti" value={form.uraian} onChange={(e) => setForm({ ...form, uraian: e.target.value })} placeholder="mis. PKWT No. 017 tanggal 1 Maret 2024" /></Field>
            <Field label="Asal" hint="Siapa yang memegang atau menerbitkan"><input className="input" aria-label="Asal bukti" value={form.asal} onChange={(e) => setForm({ ...form, asal: e.target.value })} /></Field>
            <div className="grid-2">
              <Field label="Dokumen perkara">
                <select className="select" aria-label="Dokumen bukti" value={form.docId} onChange={(e) => setForm({ ...form, docId: e.target.value })}>
                  <option value="">— tidak ada —</option>
                  {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
              <Field label="Halaman"><input className="input" aria-label="Halaman bukti" value={form.halaman} onChange={(e) => setForm({ ...form, halaman: e.target.value })} placeholder="mis. 2" /></Field>
            </div>
            <Field label="Status">
              <select className="select" aria-label="Status bukti" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as BuktiData["status"] })}>
                {Object.entries(BUKTI_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Membuktikan klaim">
              <div className="stack-2">
                {data.klaim.map((k) => (
                  <label key={k.id} className="row sm" style={{ gap: 8 }}>
                    <input type="checkbox" checked={form.klaim.includes(k.id)} onChange={() => toggleKlaim(k.id)} aria-label={`Klaim ${k.label}`} /> {k.label}
                  </label>
                ))}
              </div>
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
