import { useMemo, useState } from "react";
import { Plus, Scale, Search, FileText, MessageSquare, Clock, ArrowRight, Trash2 } from "lucide-react";
import { Shell } from "../components/Shell";
import { Link, navigate, query, usePath } from "../lib/router";
import { useApp } from "../lib/store";
import { Confirm, Empty, Field, Modal } from "../components/ui";
import type { Case } from "../lib/types";

const FORUM: Record<string, string> = {
  phi: "Pengadilan Hubungan Industrial",
  bipartit: "Bipartit",
  mediasi: "Mediasi Disnaker",
  internal: "Internal / HR",
};

export default function Dashboard() {
  const app = useApp();
  const path = usePath();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(query(path).get("new") === "1");
  const [deleting, setDeleting] = useState<Case | null>(null);

  const list = useMemo(
    () =>
      app.cases
        .filter((c) => !c.archived)
        .filter((c) => `${c.title} ${c.number} ${c.company} ${c.worker}`.toLowerCase().includes(q.toLowerCase())),
    [app.cases, q],
  );

  const counts = {
    docs: app.docs.length,
    pages: app.docs.reduce((s, d) => s + d.pages.length, 0),
    chats: app.chats.filter((m) => m.role === "assistant").length,
  };

  return (
    <Shell>
      <div className="page">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Ruang kerja</div>
            <h1>Semua perkara</h1>
            <p className="sub">Satu perkara, satu ruang. Data tersimpan di perangkat ini; tidak ada yang dikirim ke server.</p>
          </div>
          <button className="btn primary" onClick={() => setCreating(true)}><Plus size={15} /> Perkara baru</button>
        </div>

        <div className="grid-4" style={{ marginBottom: 18 }}>
          {[
            ["Perkara aktif", String(app.cases.length), Scale],
            ["Dokumen", String(counts.docs), FileText],
            ["Halaman terbaca", String(counts.pages), FileText],
            ["Jawaban terverifikasi", String(counts.chats), MessageSquare],
          ].map(([label, value, Icon]) => {
            const I = Icon as typeof Scale;
            return (
              <div key={label as string} className="card pad">
                <div className="spread">
                  <span className="eyebrow">{label as string}</span>
                  <I size={14} style={{ color: "hsl(var(--ink-3))" }} />
                </div>
                <div className="serif" style={{ fontSize: 28, marginTop: 6 }}>{value as string}</div>
              </div>
            );
          })}
        </div>

        <div className="row" style={{ marginBottom: 12 }}>
          <div className="row grow" style={{ gap: 8, maxWidth: 420 }}>
            <Search size={15} className="dim" />
            <input className="input sm" placeholder="Cari perkara, nomor, perusahaan…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <span className="xs dim">{list.length} perkara</span>
        </div>

        {list.length === 0 ? (
          <div className="card">
            <Empty
              title="Belum ada perkara"
              body="Buat perkara pertama, lalu unggah kontrak, surat PHK, atau slip gaji. Anda bisa langsung bertanya dan meminta analisis."
              action={<button className="btn primary" onClick={() => setCreating(true)}><Plus size={15} /> Buat perkara</button>}
            />
          </div>
        ) : (
          <div className="grid-2">
            {list.map((c) => {
              const docs = app.docs.filter((d) => d.caseId === c.id);
              const msgs = app.chats.filter((m) => m.caseId === c.id && m.role === "assistant").length;
              return (
                <div key={c.id} className="card hover" style={{ padding: 16 }}>
                  <div className="spread" style={{ alignItems: "flex-start" }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="row wrap" style={{ gap: 6, marginBottom: 6 }}>
                        <span className={`badge ${c.status === "aktif" ? "ok" : c.status === "sidang" ? "gold" : ""}`}>{c.status}</span>
                        <span className="badge">{c.role}</span>
                        {c.number && <span className="xs mono dim">{c.number}</span>}
                      </div>
                      <Link to={`/p/${c.id}`} style={{ fontWeight: 600, fontSize: 14.5 }}>{c.title}</Link>
                      <p className="sm muted" style={{ marginTop: 5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{c.summary}</p>
                    </div>
                    <button className="btn icon ghost" aria-label="Hapus" title="Hapus" onClick={() => setDeleting(c)}><Trash2 size={14} /></button>
                  </div>
                  <div className="row wrap" style={{ marginTop: 12, gap: 12, fontSize: 11.5, color: "hsl(var(--ink-3))" }}>
                    <span className="row" style={{ gap: 4 }}><FileText size={12} /> {docs.length} dokumen</span>
                    <span className="row" style={{ gap: 4 }}><MessageSquare size={12} /> {msgs} jawaban</span>
                    <span className="row" style={{ gap: 4 }}><Clock size={12} /> {new Date(c.updatedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</span>
                    <Link to={`/p/${c.id}/c`} className="row" style={{ gap: 4, marginLeft: "auto", color: "hsl(var(--gold))" }}>Buka <ArrowRight size={12} /></Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {creating && <NewCase onClose={() => { setCreating(false); if (query(path).get("new")) navigate("/dashboard", true); }} />}
      {deleting && (
        <Confirm
          title="Hapus perkara?"
          body={`"${deleting.title}" beserta dokumen, chat, kronologi, dan drafnya akan dihapus dari perangkat ini. Tidak bisa dibatalkan.`}
          onCancel={() => setDeleting(null)}
          onOk={() => { app.deleteCase(deleting.id); setDeleting(null); app.toast("Perkara dihapus."); }}
        />
      )}
    </Shell>
  );
}

function NewCase({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [f, setF] = useState({
    title: "",
    number: "",
    forum: "phi",
    role: "pekerja",
    company: "",
    worker: "",
    position: "",
    summary: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  const submit = () => {
    if (!f.title.trim()) return app.toast("Judul perkara wajib diisi.", true);
    const id = app.addCase({
      title: f.title.trim(),
      number: f.number.trim(),
      forum: f.forum as Case["forum"],
      role: f.role as Case["role"],
      company: f.company.trim(),
      worker: f.worker.trim(),
      position: f.position.trim(),
      status: "aktif",
      summary: f.summary.trim(),
    });
    app.toast("Perkara dibuat.");
    onClose();
    navigate(`/p/${id}`);
  };

  return (
    <Modal
      title="Perkara baru"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" onClick={submit}>Buat perkara</button></>}
    >
      <div className="stack-3">
        <Field label="Judul perkara" required hint="Contoh: PHK Budi Santoso — PT Sinar Manufaktur">
          <input className="input" value={f.title} onChange={set("title")} autoFocus />
        </Field>
        <div className="grid-2">
          <Field label="Nomor perkara"><input className="input" value={f.number} onChange={set("number")} placeholder="PHI/…/PN…" /></Field>
          <Field label="Forum">
            <select className="select" value={f.forum} onChange={set("forum")}>
              {Object.entries(FORUM).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Posisi Anda">
            <select className="select" value={f.role} onChange={set("role")}>
              <option value="pekerja">Mewakili pekerja</option>
              <option value="pengusaha">Mewakili pengusaha</option>
              <option value="hr">HR / internal</option>
              <option value="advokat">Advokat</option>
            </select>
          </Field>
          <Field label="Jabatan pekerja"><input className="input" value={f.position} onChange={set("position")} /></Field>
          <Field label="Perusahaan"><input className="input" value={f.company} onChange={set("company")} /></Field>
          <Field label="Nama pekerja"><input className="input" value={f.worker} onChange={set("worker")} /></Field>
        </div>
        <Field label="Ringkasan sengketa" hint="Fakta inti: apa yang terjadi, kapan, dan apa yang Anda kejar.">
          <textarea className="textarea" value={f.summary} onChange={set("summary")} />
        </Field>
      </div>
    </Modal>
  );
}
