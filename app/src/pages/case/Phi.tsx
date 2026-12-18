import { useState } from "react";
import { CalendarClock, Check, FileAudio, Gavel, Plus, Trash2 } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { Phi as PhiData, PhiAgenda } from "../../lib/types";
import { PHI_AGENDA, PHI_STATUS, phiDeadlines } from "../../lib/phi";
import { todayISO } from "../../lib/workdays";
import { Empty, Field, Modal, Notice } from "../../components/ui";

const TONE = { aman: "", dekat: "warn", "hari-ini": "warn", lewat: "danger" } as const;

export default function Phi() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const kase = app.cases.find((c) => c.id === caseId);
  const saved = app.phi.find((p) => p.caseId === caseId);
  const data: Omit<PhiData, "updatedAt"> = saved ?? {
    caseId,
    pengadilan: "",
    nomorPerkara: kase?.forum === "phi" ? kase.number : "",
    tanggalGugatan: "",
    tanggalPenetapanMajelis: "",
    majelis: "",
    sidang: [],
    tanggalPutusan: "",
    hadirPutusan: true,
    tanggalPemberitahuan: "",
    amar: "",
    status: "berjalan",
  };
  const save = (p: Partial<PhiData>) => app.savePhi({ ...data, ...p });
  const [add, setAdd] = useState(false);
  const today = todayISO();
  const deadlines = phiDeadlines({ ...data, updatedAt: 0 }, today);
  const status = PHI_STATUS[data.status];
  const md = app.mediasi.find((m) => m.caseId === caseId);
  const transkrip = app.docs.filter((d) => d.caseId === caseId && d.kind === "Transkrip");
  const sidang = [...data.sidang].sort((a, b) => a.date.localeCompare(b.date));
  const mediasiSelesai = md && md.status !== "berjalan";

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Penyelesaian · tahap 3</div>
          <h1>Sidang PHI</h1>
          <p className="sub">Agenda sidang Pengadilan Hubungan Industrial, tautan transkrip per sesi, dan batas putusan serta kasasi.</p>
        </div>
        <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Sidang</button>
      </div>

      {!mediasiSelesai && (
        <div style={{ marginBottom: 12 }}>
          <Notice kind="warn">Gugatan wajib dilampiri risalah penyelesaian melalui mediasi atau konsiliasi; tanpa itu hakim mengembalikan gugatan (UU 2/2004 Pasal 83 ayat (1)). <button className="btn sm ghost" onClick={() => navigate(`/p/${caseId}/md`)}>Buka mediasi</button></Notice>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd"><span className="eyebrow">Tenggat</span><CalendarClock size={13} className="dim" /></div>
        <div className="card-bd stack-3">
          {deadlines.length === 0 ? (
            <p className="sm muted">Isi tanggal penetapan majelis atau catat sidang pertama untuk menghitung tenggat.</p>
          ) : (
            deadlines.map((d) => (
              <div key={d.key} className="spread" data-testid={`ps-deadline-${d.key}`} style={{ alignItems: "flex-start", gap: 12 }}>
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
          <p className="xs dim">Senin–Jumat; hari libur nasional belum dihitung. Hari mulai dihitung sebagai hari ke-0. Batas 50 hari kerja adalah kewajiban majelis, bukan batas bagi para pihak.</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Perkara</span><Gavel size={13} className="dim" /></div>
          <div className="card-bd stack-3">
            <Field label="Pengadilan" hint="PHI pada PN tempat pekerja bekerja (Pasal 81)"><input className="input" aria-label="Pengadilan" value={data.pengadilan} onChange={(e) => save({ pengadilan: e.target.value })} /></Field>
            <div className="grid-2">
              <Field label="Nomor perkara"><input className="input" aria-label="Nomor perkara" value={data.nomorPerkara} onChange={(e) => save({ nomorPerkara: e.target.value })} /></Field>
              <Field label="Tanggal gugatan"><input type="date" className="input" aria-label="Tanggal gugatan" value={data.tanggalGugatan} onChange={(e) => save({ tanggalGugatan: e.target.value })} /></Field>
            </div>
            <div className="grid-2">
              <Field label="Penetapan majelis"><input type="date" className="input" aria-label="Tanggal penetapan majelis" value={data.tanggalPenetapanMajelis} onChange={(e) => save({ tanggalPenetapanMajelis: e.target.value })} /></Field>
              <Field label="Majelis hakim"><input className="input" aria-label="Majelis hakim" value={data.majelis} onChange={(e) => save({ majelis: e.target.value })} /></Field>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Status & putusan</span></div>
          <div className="card-bd stack-3">
            <select className="select" aria-label="Status perkara PHI" value={data.status} onChange={(e) => save({ status: e.target.value as PhiData["status"] })}>
              {Object.entries(PHI_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <p className="sm">{status.next}</p>
            <p className="xs dim">Dasar: {status.basis}</p>
            <div className="grid-2">
              <Field label="Tanggal putusan dibacakan"><input type="date" className="input" aria-label="Tanggal putusan dibacakan" value={data.tanggalPutusan} onChange={(e) => save({ tanggalPutusan: e.target.value, status: e.target.value && data.status === "berjalan" ? "putus" : data.status })} /></Field>
              <Field label="Hadir saat dibacakan?">
                <select className="select" aria-label="Hadir saat putusan dibacakan" value={data.hadirPutusan ? "ya" : "tidak"} onChange={(e) => save({ hadirPutusan: e.target.value === "ya" })}>
                  <option value="ya">Hadir</option>
                  <option value="tidak">Tidak hadir</option>
                </select>
              </Field>
            </div>
            {!data.hadirPutusan && (
              <Field label="Tanggal menerima pemberitahuan putusan"><input type="date" className="input" aria-label="Tanggal menerima pemberitahuan putusan" value={data.tanggalPemberitahuan} onChange={(e) => save({ tanggalPemberitahuan: e.target.value })} /></Field>
            )}
            <Field label="Amar putusan (ringkas)"><textarea className="textarea" aria-label="Amar putusan" rows={2} value={data.amar} onChange={(e) => save({ amar: e.target.value })} /></Field>
          </div>
        </div>
      </div>

      {sidang.length === 0 ? (
        <div className="card"><Empty title="Belum ada sidang" body="Catat sidang pertama. Tanggalnya menjadi awal hitungan 50 hari kerja untuk putusan." /></div>
      ) : (
        <div className="stack-3">
          {sidang.map((s, i) => {
            const doc = transkrip.find((d) => d.id === s.transkripDocId);
            return (
              <div key={s.id} className="card" data-testid="ps-sidang">
                <div className="card-hd">
                  <span className="eyebrow">Sidang ke-{i + 1} · <span className="mono">{s.date}</span> · {PHI_AGENDA[s.agenda]}</span>
                  <button className="btn icon ghost" aria-label="Hapus sidang" title="Hapus sidang" onClick={() => save({ sidang: data.sidang.filter((x) => x.id !== s.id) })}><Trash2 size={13} /></button>
                </div>
                <div className="card-bd stack-2 sm">
                  {s.catatan && <div>{s.catatan}</div>}
                  {doc ? (
                    <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => navigate(`/p/${caseId}/d/${doc.id}`)}><FileAudio size={13} /> {doc.name}</button>
                  ) : (
                    <span className="xs dim">Belum ada transkrip tertaut.</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {add && (
        <AddSidang
          transkrip={transkrip.map((d) => ({ id: d.id, name: d.name }))}
          onRekam={() => navigate(`/p/${caseId}/r`)}
          onClose={() => setAdd(false)}
          onSave={(x) => { save({ sidang: [...data.sidang, { ...x, id: uid("ps") }] }); setAdd(false); }}
        />
      )}
    </div>
  );
}

function AddSidang({ transkrip, onRekam, onClose, onSave }: {
  transkrip: { id: string; name: string }[];
  onRekam: () => void;
  onClose: () => void;
  onSave: (s: { date: string; agenda: PhiAgenda; catatan: string; transkripDocId: string }) => void;
}) {
  const [f, setF] = useState({ date: todayISO(), agenda: "gugatan" as PhiAgenda, catatan: "", transkripDocId: "" });
  return (
    <Modal
      title="Sidang PHI"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" disabled={!f.date} onClick={() => onSave(f)}>Simpan sidang</button></>}
    >
      <div className="stack-3">
        <div className="grid-2">
          <Field label="Tanggal" required><input type="date" className="input" aria-label="Tanggal sidang" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Agenda">
            <select className="select" aria-label="Agenda sidang" value={f.agenda} onChange={(e) => setF({ ...f, agenda: e.target.value as PhiAgenda })}>
              {Object.entries(PHI_AGENDA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Catatan"><textarea className="textarea" aria-label="Catatan sidang" value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Field>
        <Field label="Transkrip" hint={transkrip.length ? "Dari halaman Rekaman" : undefined}>
          {transkrip.length ? (
            <select className="select" aria-label="Transkrip sidang" value={f.transkripDocId} onChange={(e) => setF({ ...f, transkripDocId: e.target.value })}>
              <option value="">Tanpa transkrip</option>
              {transkrip.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          ) : (
            <button type="button" className="btn sm" onClick={onRekam}>Buat transkrip di Rekaman</button>
          )}
        </Field>
      </div>
    </Modal>
  );
}
