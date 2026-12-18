import { useState } from "react";
import { CalendarClock, FileText, Plus, Trash2, Users } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { Bipartit as BipartitData, BipartitMeeting } from "../../lib/types";
import { BIPARTIT_HARI_KERJA, BIPARTIT_STATUS, bipartitCountdown, risalahText, sortedMeetings } from "../../lib/bipartit";
import { todayISO } from "../../lib/workdays";
import { CopyButton, Empty, Field, Modal, Notice } from "../../components/ui";

const STATE_TONE = { aman: "", dekat: "warn", "hari-ini": "warn", lewat: "danger" } as const;

export default function Bipartit() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const kase = app.cases.find((c) => c.id === caseId);
  const saved = app.bipartit.find((b) => b.caseId === caseId);
  const data: Omit<BipartitData, "updatedAt"> = saved ?? {
    caseId,
    pihakPekerja: kase?.worker ?? "",
    pihakPengusaha: kase?.company ?? "",
    pokok: kase?.summary ?? "",
    status: "berjalan",
    meetings: [],
  };
  const save = (p: Partial<BipartitData>) => app.saveBipartit({ ...data, ...p });
  const [add, setAdd] = useState(false);
  const [risalah, setRisalah] = useState<{ text: string; ke: number } | null>(null);

  const meetings = sortedMeetings(data);
  const cd = bipartitCountdown(data, todayISO());
  const status = BIPARTIT_STATUS[data.status];

  const saveRisalah = (text: string, ke: number) => {
    app.addDraft({ caseId, kind: "Risalah bipartit", title: `Risalah perundingan bipartit ke-${ke}`, body: text });
    app.toast("Risalah disimpan di Draf.");
    setRisalah(null);
  };

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Penyelesaian · tahap 1</div>
          <h1>Bipartit</h1>
          <p className="sub">Catat setiap perundingan, pantau batas {BIPARTIT_HARI_KERJA} hari kerja, dan buat risalahnya.</p>
        </div>
        <button className="btn primary" onClick={() => setAdd(true)}><Plus size={14} /> Pertemuan</button>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Batas waktu</span><CalendarClock size={13} className="dim" /></div>
          <div className="card-bd stack-2">
            {cd ? (
              <>
                <div className="row" style={{ gap: 8, alignItems: "baseline" }}>
                  <strong style={{ fontSize: 26 }} data-testid="bp-sisa">{cd.left < 0 ? `Lewat ${-cd.left}` : cd.left}</strong>
                  <span className="sm muted">hari kerja {cd.left < 0 ? "" : "tersisa"}</span>
                  {cd.state !== "aman" && <span className={`badge ${STATE_TONE[cd.state]}`}>{cd.state === "lewat" ? "lewat batas" : cd.state === "hari-ini" ? "hari ini" : "segera"}</span>}
                </div>
                <p className="sm muted">Batas: <strong>{cd.deadline}</strong>, {BIPARTIT_HARI_KERJA} hari kerja sejak perundingan pertama ({meetings[0].date}).</p>
                {cd.left < 0 && data.status === "berjalan" && (
                  <Notice kind="warn">Sudah lewat {BIPARTIT_HARI_KERJA} hari kerja tanpa kesepakatan, jadi bipartit dianggap gagal (UU 2/2004 Pasal 3 ayat (3)). Ubah status lalu catatkan ke Disnaker.</Notice>
                )}
              </>
            ) : (
              <p className="sm muted">Batas dihitung otomatis setelah pertemuan pertama dicatat.</p>
            )}
            <p className="xs dim">Senin–Jumat; hari libur nasional belum dihitung, jadi batas sebenarnya bisa sedikit lebih lambat. Dasar: UU 2/2004 Pasal 3 ayat (2).</p>
          </div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Status</span></div>
          <div className="card-bd stack-2">
            <select className="select" aria-label="Status bipartit" value={data.status} onChange={(e) => save({ status: e.target.value as BipartitData["status"] })}>
              {Object.entries(BIPARTIT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <p className="sm">{status.next}</p>
            <p className="xs dim">Dasar: {status.basis}</p>
            {(data.status === "gagal" || data.status === "ditolak") && (
              <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => navigate(`/p/${caseId}/md`)}>Lanjut ke mediasi</button>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd"><span className="eyebrow">Para pihak & pokok masalah</span><Users size={13} className="dim" /></div>
        <div className="card-bd stack-3">
          <div className="grid-2">
            <Field label="Pihak pekerja" hint="Nama lengkap dan alamat">
              <textarea className="textarea" aria-label="Pihak pekerja" rows={2} value={data.pihakPekerja} onChange={(e) => save({ pihakPekerja: e.target.value })} />
            </Field>
            <Field label="Pihak pengusaha" hint="Nama perusahaan, wakil, dan alamat">
              <textarea className="textarea" aria-label="Pihak pengusaha" rows={2} value={data.pihakPengusaha} onChange={(e) => save({ pihakPengusaha: e.target.value })} />
            </Field>
          </div>
          <Field label="Pokok masalah">
            <textarea className="textarea" aria-label="Pokok masalah" rows={3} value={data.pokok} onChange={(e) => save({ pokok: e.target.value })} />
          </Field>
        </div>
      </div>

      {meetings.length === 0 ? (
        <div className="card"><Empty title="Belum ada pertemuan" body="Catat perundingan pertama. Tanggalnya menjadi awal hitungan 30 hari kerja." /></div>
      ) : (
        <div className="stack-3">
          {meetings.map((m, i) => (
            <div key={m.id} className="card" data-testid="bp-meeting">
              <div className="card-hd">
                <span className="eyebrow">Perundingan ke-{i + 1} · <span className="mono">{m.date}</span></span>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn sm" onClick={() => setRisalah({ text: risalahText({ ...data, updatedAt: 0 }, m, i + 1), ke: i + 1 })}><FileText size={13} /> Risalah</button>
                  <button className="btn icon ghost" aria-label="Hapus pertemuan" title="Hapus pertemuan" onClick={() => save({ meetings: data.meetings.filter((x) => x.id !== m.id) })}><Trash2 size={13} /></button>
                </div>
              </div>
              <div className="card-bd stack-2 sm">
                {m.place && <div><span className="dim">Tempat:</span> {m.place}</div>}
                {m.attendees && <div><span className="dim">Hadir:</span> {m.attendees}</div>}
                {m.usulanPekerja && <div><span className="dim">Pendapat pekerja:</span> {m.usulanPekerja}</div>}
                {m.usulanPengusaha && <div><span className="dim">Pendapat pengusaha:</span> {m.usulanPengusaha}</div>}
                {m.hasil && <div><span className="dim">Hasil:</span> {m.hasil}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {add && <AddMeeting onClose={() => setAdd(false)} onSave={(m) => { save({ meetings: [...data.meetings, m] }); setAdd(false); }} />}

      {risalah && (
        <Modal
          title={`Risalah perundingan ke-${risalah.ke}`}
          wide
          onClose={() => setRisalah(null)}
          footer={<><CopyButton text={risalah.text} /><button className="btn primary" onClick={() => saveRisalah(risalah.text, risalah.ke)}>Simpan ke Draf</button></>}
        >
          <pre className="mono xs" style={{ whiteSpace: "pre-wrap", margin: 0 }} data-testid="bp-risalah">{risalah.text}</pre>
        </Modal>
      )}
    </div>
  );
}

function AddMeeting({ onClose, onSave }: { onClose: () => void; onSave: (m: BipartitMeeting) => void }) {
  const [f, setF] = useState({ date: todayISO(), place: "", attendees: "", usulanPekerja: "", usulanPengusaha: "", hasil: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal
      title="Pertemuan bipartit"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" disabled={!f.date} onClick={() => onSave({ ...f, id: uid("bp") })}>Simpan pertemuan</button></>}
    >
      <div className="stack-3">
        <div className="grid-2">
          <Field label="Tanggal" required><input type="date" className="input" aria-label="Tanggal" value={f.date} onChange={set("date")} /></Field>
          <Field label="Tempat"><input className="input" aria-label="Tempat" value={f.place} onChange={set("place")} placeholder="Kota, ruang rapat" /></Field>
        </div>
        <Field label="Yang hadir"><input className="input" aria-label="Yang hadir" value={f.attendees} onChange={set("attendees")} /></Field>
        <Field label="Pendapat pihak pekerja"><textarea className="textarea" aria-label="Pendapat pihak pekerja" value={f.usulanPekerja} onChange={set("usulanPekerja")} /></Field>
        <Field label="Pendapat pihak pengusaha"><textarea className="textarea" aria-label="Pendapat pihak pengusaha" value={f.usulanPengusaha} onChange={set("usulanPengusaha")} /></Field>
        <Field label="Hasil atau kesimpulan"><textarea className="textarea" aria-label="Hasil atau kesimpulan" value={f.hasil} onChange={set("hasil")} /></Field>
      </div>
    </Modal>
  );
}
