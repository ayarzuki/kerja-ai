import { useState } from "react";
import { UserPlus, Trash2, Shield, User } from "lucide-react";

import { usePath } from "../../lib/router";
import { CopyButton, Field, Modal, Notice, useLocal } from "../../components/ui";

interface Member {
  id: string;
  name: string;
  email: string;
  role: "admin" | "anggota";
}

export default function Members() {
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const [members, setMembers] = useLocal<Member[]>(`kerja/members/${caseId}`, [
    { id: "owner", name: "Anda", email: "pemilik perangkat", role: "admin" },
  ]);
  const [add, setAdd] = useState(false);
  const token = `k-${caseId.slice(-6)}`;

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Kolaborasi</div>
          <h1>Anggota</h1>
          <p className="sub">Di v1, daftar anggota bersifat lokal: satu perangkat, banyak profil. Tidak ada sinkronisasi server.</p>
        </div>
        <button className="btn primary" onClick={() => setAdd(true)}><UserPlus size={14} /> Anggota</button>
      </div>

      <Notice>
        <strong>Tautan undangan lokal:</strong> <code>#/p/{caseId}?invite={token}</code> hanya membuka aplikasi di perangkat ini.
        Untuk kolaborasi nyata, pasang backend (lihat <code>/arsitektur</code>) — model data dan peran sudah disiapkan.
      </Notice>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-hd"><span className="eyebrow">Anggota perkara</span><span className="badge">{members.length}</span></div>
        <table className="table">
          <thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th></th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td><div className="row" style={{ gap: 7 }}>{m.role === "admin" ? <Shield size={13} style={{ color: "hsl(var(--gold))" }} /> : <User size={13} className="dim" />} {m.name}</div></td>
                <td className="muted">{m.email}</td>
                <td><span className={`badge ${m.role === "admin" ? "gold" : ""}`}>{m.role}</span></td>
                <td style={{ width: 40 }}>
                  {m.id !== "owner" && <button className="btn icon ghost" aria-label="Hapus anggota" title="Hapus anggota" onClick={() => setMembers((x) => x.filter((y) => y.id !== m.id))}><Trash2 size={13} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card pad" style={{ marginTop: 14 }}>
        <div className="spread">
          <div>
            <div className="eyebrow">Tautan undangan</div>
            <div className="mono xs muted" style={{ marginTop: 4 }}>#/p/{caseId}?invite={token}</div>
          </div>
          <CopyButton text={`${location.origin}${location.pathname}#/p/${caseId}?invite=${token}`} label="Salin tautan" />
        </div>
      </div>

      {add && (
        <Modal
          title="Tambah anggota"
          onClose={() => setAdd(false)}
          footer={<button className="btn" onClick={() => setAdd(false)}>Batal</button>}
        >
          <AddMemberForm onAdd={(m) => { setMembers((x) => [...x, m]); setAdd(false); }} />
        </Modal>
      )}
    </div>
  );
}

function AddMemberForm({ onAdd }: { onAdd: (m: Member) => void }) {
  const [f, setF] = useState({ name: "", email: "", role: "anggota" as "admin" | "anggota" });
  return (
    <div className="stack-3">
      <Field label="Nama" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
      <Field label="Email / label"><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Peran">
        <select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as any })}>
          <option value="anggota">Anggota — baca & tanya</option>
          <option value="admin">Administrator — unggah & undang</option>
        </select>
      </Field>
      <button className="btn primary" disabled={!f.name.trim()} onClick={() => onAdd({ id: `m_${Date.now()}`, ...f, name: f.name.trim() })}>Tambah anggota</button>
    </div>
  );
}
