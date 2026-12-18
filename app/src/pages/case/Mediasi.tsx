import { useState } from "react";
import { CalendarClock, Check, ClipboardList, Plus, Trash2 } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { Mediasi as MediasiData } from "../../lib/types";
import { MEDIASI_STATUS, jawabanDianggapMenolak, mediasiDeadlines } from "../../lib/mediasi";
import { todayISO } from "../../lib/workdays";
import { Empty, Field, Modal, Notice } from "../../components/ui";

const TONE = { aman: "", dekat: "warn", "hari-ini": "warn", lewat: "danger" } as const;

export default function Mediasi() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const saved = app.mediasi.find((m) => m.caseId === caseId);
  const data: Omit<MediasiData, "updatedAt"> = saved ?? {
    caseId,
    instansi: "",
    nomor: "",
    tanggalCatat: "",
    tanggalPelimpahan: "",
    mediator: "",
    sidang: [],
    anjuranDiterima: "",
    anjuranIsi: "",
    jawaban: "belum",
    tanggalJawaban: "",
    status: "berjalan",
  };
  const save = (p: Partial<MediasiData>) => app.saveMediasi({ ...data, ...p });
  const [add, setAdd] = useState(false);
  const today = todayISO();
  const full = { ...data, updatedAt: 0 };
  const deadlines = mediasiDeadlines(full, today);
  const status = MEDIASI_STATUS[data.status];
  const bp = app.bipartit.find((b) => b.caseId === caseId);
  const sidang = [...data.sidang].sort((a, b) => a.date.localeCompare(b.date));

  const setJawaban = (jawaban: MediasiData["jawaban"]) =>
    save({
      jawaban,
      tanggalJawaban: jawaban === "belum" ? "" : data.tanggalJawaban || today,
      status: jawaban === "setuju" ? "anjuran-setuju" : jawaban === "tolak" ? "anjuran-tolak" : data.status,
    });

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Penyelesaian · tahap 2</div>
          <h1>Mediasi Disnaker</h1>
          <p className="sub">Catat pencatatan perselisihan, sidang mediasi, dan anjuran mediator, lalu pantau setiap batas hari kerjanya.</p>
        </div>
        <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Sidang</button>
      </div>

      {!bp || bp.status === "berjalan" ? (
        <div style={{ marginBottom: 12 }}>
          <Notice kind="info">Pencatatan ke Disnaker memerlukan bukti upaya bipartit (UU 2/2004 Pasal 4 ayat (1)). <button className="btn sm ghost" onClick={() => navigate(`/p/${caseId}/bp`)}>Buka bipartit</button></Notice>
        </div>
      ) : null}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd"><span className="eyebrow">Tenggat</span><CalendarClock size={13} className="dim" /></div>
        <div className="card-bd stack-3">
          {deadlines.length === 0 ? (
            <p className="sm muted">Isi tanggal pelimpahan ke mediator atau catat sidang pertama untuk menghitung tenggat.</p>
          ) : (
            deadlines.map((d) => (
              <div key={d.key} className="spread" data-testid={`md-deadline-${d.key}`} style={{ alignItems: "flex-start", gap: 12 }}>
                <div>
                  <div className="sm" style={{ fontWeight: 600 }}>{d.label}</div>
                  <div className="xs dim">{d.basis}</div>
                </div>
                <div className="col" style={{ alignItems: "flex-end", flex: "none" }}>
                  <span className="mono sm">{d.cd.deadline}</span>
                  {d.done ? (
                    <span className="badge ok"><Check size={10} /> terpenuhi</span>
                  ) : (
                    <span className={`badge ${TONE[d.cd.state]}`}>{d.cd.left < 0 ? `lewat ${-d.cd.left} hari kerja` : d.cd.left === 0 ? "hari ini" : `${d.cd.left} hari kerja lagi`}</span>
                  )}
                </div>
              </div>
            ))
          )}
          <p className="xs dim">Senin–Jumat; hari libur nasional belum dihitung. Hari mulai dihitung sebagai hari ke-0.</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Pencatatan & pelimpahan</span><ClipboardList size={13} className="dim" /></div>
          <div className="card-bd stack-3">
            <Field label="Instansi"><input className="input" aria-label="Instansi" value={data.instansi} placeholder="Disnaker Kab./Kota …" onChange={(e) => save({ instansi: e.target.value })} /></Field>
            <div className="grid-2">
              <Field label="Nomor pencatatan"><input className="input" aria-label="Nomor pencatatan" value={data.nomor} onChange={(e) => save({ nomor: e.target.value })} /></Field>
              <Field label="Tanggal pencatatan"><input type="date" className="input" aria-label="Tanggal pencatatan" value={data.tanggalCatat} onChange={(e) => save({ tanggalCatat: e.target.value })} /></Field>
            </div>
            <div className="grid-2">
              <Field label="Tanggal pelimpahan ke mediator" hint="Pasal 4 ayat (4)"><input type="date" className="input" aria-label="Tanggal pelimpahan ke mediator" value={data.tanggalPelimpahan} onChange={(e) => save({ tanggalPelimpahan: e.target.value })} /></Field>
              <Field label="Mediator"><input className="input" aria-label="Mediator" value={data.mediator} onChange={(e) => save({ mediator: e.target.value })} /></Field>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Status</span></div>
          <div className="card-bd stack-2">
            <select className="select" aria-label="Status mediasi" value={data.status} onChange={(e) => save({ status: e.target.value as MediasiData["status"] })}>
              {Object.entries(MEDIASI_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <p className="sm">{status.next}</p>
            <p className="xs dim">Dasar: {status.basis}</p>
            {data.status === "anjuran-tolak" && <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => navigate(`/p/${caseId}/ps`)}>Lanjut ke PHI</button>}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd"><span className="eyebrow">Anjuran tertulis</span></div>
        <div className="card-bd stack-3">
          <div className="grid-2">
            <Field label="Tanggal anjuran diterima"><input type="date" className="input" aria-label="Tanggal anjuran diterima" value={data.anjuranDiterima} onChange={(e) => save({ anjuranDiterima: e.target.value })} /></Field>
            <Field label="Jawaban">
              <select className="select" aria-label="Jawaban atas anjuran" value={data.jawaban} onChange={(e) => setJawaban(e.target.value as MediasiData["jawaban"])}>
                <option value="belum">Belum dijawab</option>
                <option value="setuju">Menyetujui</option>
                <option value="tolak">Menolak</option>
              </select>
            </Field>
          </div>
          <Field label="Isi pokok anjuran"><textarea className="textarea" aria-label="Isi pokok anjuran" rows={3} value={data.anjuranIsi} onChange={(e) => save({ anjuranIsi: e.target.value })} /></Field>
          {data.jawaban !== "belum" && (
            <Field label="Tanggal jawaban"><input type="date" className="input" aria-label="Tanggal jawaban" value={data.tanggalJawaban} onChange={(e) => save({ tanggalJawaban: e.target.value })} /></Field>
          )}
          {jawabanDianggapMenolak(full, today) && (
            <Notice kind="warn">Sudah lewat 10 hari kerja sejak anjuran diterima tanpa jawaban, sehingga dianggap menolak (UU 2/2004 Pasal 13 ayat (2) huruf d).</Notice>
          )}
        </div>
      </div>

      {sidang.length === 0 ? (
        <div className="card"><Empty title="Belum ada sidang mediasi" body="Catat sidang pertama. Tanggalnya menjadi awal hitungan 10 hari kerja untuk anjuran." /></div>
      ) : (
        <div className="stack-3">
          {sidang.map((s, i) => (
            <div key={s.id} className="card" data-testid="md-sidang">
              <div className="card-hd">
                <span className="eyebrow">Sidang ke-{i + 1} · <span className="mono">{s.date}</span></span>
                <button className="btn icon ghost" aria-label="Hapus sidang" title="Hapus sidang" onClick={() => save({ sidang: data.sidang.filter((x) => x.id !== s.id) })}><Trash2 size={13} /></button>
              </div>
              {s.catatan && <div className="card-bd sm">{s.catatan}</div>}
            </div>
          ))}
        </div>
      )}

      {add && <AddSidang onClose={() => setAdd(false)} onSave={(date, catatan) => { save({ sidang: [...data.sidang, { id: uid("md"), date, catatan }] }); setAdd(false); }} />}
    </div>
  );
}

function AddSidang({ onClose, onSave }: { onClose: () => void; onSave: (date: string, catatan: string) => void }) {
  const [date, setDate] = useState(todayISO());
  const [catatan, setCatatan] = useState("");
  return (
    <Modal
      title="Sidang mediasi"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" disabled={!date} onClick={() => onSave(date, catatan)}>Simpan sidang</button></>}
    >
      <div className="stack-3">
        <Field label="Tanggal" required><input type="date" className="input" aria-label="Tanggal sidang" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Catatan"><textarea className="textarea" aria-label="Catatan sidang" value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
