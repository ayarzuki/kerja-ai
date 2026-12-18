import { useState } from "react";
import { Trash2, Archive } from "lucide-react";
import { useApp } from "../../lib/store";
import { navigate, usePath } from "../../lib/router";
import { Confirm, Field } from "../../components/ui";
import type { Case } from "../../lib/types";

export default function CaseSettings() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);
  if (!c) return <div className="page"><p className="muted">Perkara tidak ditemukan.</p></div>;
  // key: form direset bila berpindah perkara; hook dipanggil tanpa syarat di komponen anak.
  return <CaseSettingsForm key={c.id} c={c} />;
}

function CaseSettingsForm({ c }: { c: Case }) {
  const app = useApp();
  const [del, setDel] = useState(false);
  const [f, setF] = useState(c);
  const set = (k: keyof Case) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Perkara</div>
          <h1>Pengaturan perkara</h1>
          <p className="sub">Data ini dipakai sebagai konteks untuk setiap jawaban AI dan draf.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-bd stack-3">
          <Field label="Judul perkara"><input className="input" value={f.title} onChange={set("title")} /></Field>
          <div className="grid-2">
            <Field label="Nomor perkara"><input className="input" value={f.number} onChange={set("number")} /></Field>
            <Field label="Status">
              <select className="select" value={f.status} onChange={set("status")}>
                <option value="draft">Draft</option><option value="aktif">Aktif</option><option value="sidang">Sidang</option><option value="selesai">Selesai</option>
              </select>
            </Field>
            <Field label="Forum">
              <select className="select" value={f.forum} onChange={set("forum")}>
                <option value="phi">Pengadilan Hubungan Industrial</option><option value="bipartit">Bipartit</option><option value="mediasi">Mediasi Disnaker</option><option value="internal">Internal</option>
              </select>
            </Field>
            <Field label="Posisi klien">
              <select className="select" value={f.role} onChange={set("role")}>
                <option value="pekerja">Pekerja</option><option value="pengusaha">Pengusaha</option><option value="hr">HR</option><option value="advokat">Advokat</option>
              </select>
            </Field>
            <Field label="Perusahaan"><input className="input" value={f.company} onChange={set("company")} /></Field>
            <Field label="Pekerja"><input className="input" value={f.worker} onChange={set("worker")} /></Field>
            <Field label="Jabatan"><input className="input" value={f.position} onChange={set("position")} /></Field>
          </div>
          <Field label="Ringkasan sengketa" hint="Makin konkret, makin baik retrieval pasal dan kualitas jawaban.">
            <textarea className="textarea" style={{ minHeight: 120 }} value={f.summary} onChange={set("summary")} />
          </Field>
          <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
            <button className="btn" onClick={() => setF(c)}>Reset</button>
            <button className="btn primary" onClick={() => { app.updateCase(c.id, f); app.toast("Perkara disimpan."); }}>Simpan</button>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16, borderColor: "hsl(var(--danger)/.3)" }}>
        <div className="card-hd"><span className="eyebrow">Zona berbahaya</span></div>
        <div className="card-bd row wrap" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="sm" style={{ fontWeight: 500 }}>Arsipkan atau hapus perkara</div>
            <div className="xs dim">Arsip menyembunyikan perkara dari daftar; hapus menghilangkan semua data terkait di perangkat ini.</div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={() => { app.updateCase(c.id, { archived: !c.archived }); app.toast(c.archived ? "Perkara diaktifkan." : "Perkara diarsipkan."); navigate("/dashboard"); }}>
              <Archive size={13} /> {c.archived ? "Aktifkan" : "Arsipkan"}
            </button>
            <button className="btn danger" onClick={() => setDel(true)}><Trash2 size={13} /> Hapus</button>
          </div>
        </div>
      </div>

      {del && (
        <Confirm
          title="Hapus perkara permanen?"
          body="Dokumen, chat, kronologi, draf, dan argumen perkara ini akan dihapus dari perangkat. Tindakan ini tidak bisa dibatalkan."
          onCancel={() => setDel(false)}
          onOk={() => { app.deleteCase(c.id); navigate("/dashboard"); app.toast("Perkara dihapus."); }}
        />
      )}
    </div>
  );
}
