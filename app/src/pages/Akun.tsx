import { useCallback, useEffect, useState } from "react";
import { Cloud, LogOut, Mail, RefreshCw, Trash2 } from "lucide-react";
import { Shell } from "../components/Shell";
import { Confirm, Notice } from "../components/ui";
import { useApp } from "../lib/store";
import { navigate, query, usePath } from "../lib/router";
import { collectLocal, type WorkspaceData } from "../lib/backup";
import { ApiError, createApi, resolveConflict, runSync, type SyncOutcome, type User } from "../lib/syncClient";

const api = createApi();

type Status = "loading" | "no_server" | "signed_out" | "signed_in";

function useWorkspace(): () => WorkspaceData {
  const app = useApp();
  return () => ({
    cases: app.cases, docs: app.docs, chats: app.chats, timeline: app.timeline, drafts: app.drafts,
    bipartit: app.bipartit, mediasi: app.mediasi, phi: app.phi, pembuktian: app.pembuktian,
    checklists: app.checklists, perjanjian: app.perjanjian, activeCaseId: app.activeCaseId, settings: app.settings,
  });
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export default function Akun() {
  const app = useApp();
  const workspace = useWorkspace();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<{ to: string; devLink?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SyncOutcome | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api.me().then(
      (u) => { setUser(u); setStatus("signed_in"); },
      (e) => setStatus(e instanceof ApiError && e.code === "no_server" ? "no_server" : "signed_out"),
    );
  }, []);

  const sync = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const o = await runSync(api, workspace(), collectLocal(localStorage), app.sync.known);
      app.applySync(o);
      setResult(o);
      if (!o.conflicts.length && !o.errors.length) app.toast(`Sinkron selesai: ${o.pushed} diunggah, ${o.pulled.length} diambil.`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setUser(null); setStatus("signed_out"); }
      setError(message(e));
    } finally {
      setBusy(false);
    }
    // workspace() membaca state terbaru saat dipanggil
  }, [app, workspace]);

  const resolve = async (caseId: string, pick: "local" | "remote", remoteRev: number) => {
    setBusy(true);
    try {
      const o = await resolveConflict(api, workspace(), collectLocal(localStorage), app.sync.known, caseId, pick, remoteRev);
      app.applySync(o);
      setResult((r) => r && { ...r, conflicts: [...r.conflicts.filter((c) => c.caseId !== caseId), ...o.conflicts], errors: [...r.errors, ...o.errors] });
    } finally {
      setBusy(false);
    }
  };

  const request = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await api.requestLogin(email);
      setSent({ to: email.trim().toLowerCase(), devLink: r.devLink });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await api.logout().catch(() => {});
    app.forgetSync();
    setUser(null);
    setResult(null);
    setStatus("signed_out");
    app.toast("Keluar. Data di perangkat ini tetap ada.");
  };

  const deleteAccount = async () => {
    setConfirmDelete(false);
    try {
      await api.deleteAccount();
      app.forgetSync();
      setUser(null);
      setStatus("signed_out");
      app.toast("Akun dan semua salinan di server dihapus. Data di perangkat ini tetap ada.");
    } catch (e) {
      setError(message(e));
    }
  };

  const caseTitle = (id: string, fallback: string) => app.cases.find((c) => c.id === id)?.title || fallback || id;

  return (
    <Shell>
      <div className="page narrow">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Akun</div>
            <h1>Akun & sinkron</h1>
            <p className="sub">Opsional. Masuk dengan email untuk menyimpan salinan perkara di server dan membukanya di perangkat lain. Tanpa akun, Kerja AI tetap berjalan penuh di browser ini.</p>
          </div>
        </div>

        {error && <div style={{ marginBottom: 12 }}><Notice kind="danger">{error}</Notice></div>}

        {status === "loading" && <div className="card pad sm muted">Memeriksa server…</div>}

        {status === "no_server" && <Notice kind="info">Server Kerja AI belum aktif di alamat ini, jadi akun dan sinkron belum tersedia. Semua fitur lain tetap berjalan lokal. Untuk berpindah perangkat, pakai Ekspor/Impor di Pengaturan.</Notice>}

        {status === "signed_out" && (
          <div className="card" data-testid="akun-masuk">
            <div className="card-hd"><span className="eyebrow">Masuk atau daftar</span><Mail size={14} className="dim" /></div>
            <div className="card-bd stack-3">
              {sent ? (
                <>
                  <p className="sm">Kami mengirim tautan masuk ke <b>{sent.to}</b>. Buka email itu di perangkat ini; tautan berlaku 15 menit dan hanya sekali pakai.</p>
                  {sent.devLink && <a className="btn sm" href={sent.devLink}>Buka tautan (mode pengembangan)</a>}
                  <button className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => setSent(null)}>Pakai email lain</button>
                </>
              ) : (
                <form className="stack-3" onSubmit={(e) => { e.preventDefault(); void request(); }}>
                  <input className="input" type="email" required aria-label="Email" placeholder="nama@contoh.id" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <button className="btn primary" disabled={busy} style={{ alignSelf: "flex-start" }}>Kirim tautan masuk</button>
                  <p className="xs dim">Tanpa kata sandi. Akun dibuat otomatis saat pertama masuk.</p>
                </form>
              )}
            </div>
          </div>
        )}

        {status === "signed_in" && user && (
          <div className="stack-4">
            <div className="card" data-testid="akun-sinkron">
              <div className="card-hd"><span className="eyebrow">Masuk sebagai {user.email}</span><Cloud size={14} className="dim" /></div>
              <div className="card-bd stack-3">
                <p className="sm">
                  {app.sync.lastSyncAt ? `Terakhir sinkron ${new Date(app.sync.lastSyncAt).toLocaleString("id-ID")}.` : "Belum pernah sinkron dari perangkat ini."} {app.cases.length} perkara di perangkat ini.
                </p>
                <p className="xs dim">Sinkron mengunggah perkara yang berubah di sini dan mengambil perkara yang berubah di perangkat lain. Bila keduanya berubah, Anda memilih versi mana yang dipakai. API key tidak pernah dikirim.</p>
                <div><button className="btn primary" disabled={busy} onClick={() => void sync()}><RefreshCw size={14} /> {busy ? "Menyinkronkan…" : "Sinkronkan sekarang"}</button></div>
                {result && (result.pushed > 0 || result.pulled.length > 0 || result.deletedRemote > 0 || result.removed.length > 0) && (
                  <p className="xs" data-testid="akun-hasil">{result.pushed} diunggah · {result.pulled.length} diambil · {result.deletedRemote + result.removed.length} dihapus</p>
                )}
              </div>
            </div>

            {result && result.conflicts.length > 0 && (
              <div className="card">
                <div className="card-hd"><span className="eyebrow">Perlu dipilih</span></div>
                <div className="card-bd stack-3">
                  {result.conflicts.map((c) => (
                    <div key={c.caseId} className="stack-2" data-testid="akun-konflik">
                      <div className="sm"><b>{caseTitle(c.caseId, c.title)}</b> berubah di perangkat ini dan di perangkat lain (versi server {new Date(c.remote.updatedAt).toLocaleString("id-ID")}).</div>
                      <div className="row" style={{ gap: 8 }}>
                        <button className="btn sm" disabled={busy} onClick={() => void resolve(c.caseId, "local", c.remote.rev)}>Pakai versi perangkat ini</button>
                        <button className="btn sm" disabled={busy} onClick={() => void resolve(c.caseId, "remote", c.remote.rev)}>Pakai versi server</button>
                      </div>
                    </div>
                  ))}
                  <p className="xs dim">Versi yang tidak dipilih akan ditimpa. Ekspor cadangan dulu bila ragu.</p>
                </div>
              </div>
            )}

            {result && result.errors.length > 0 && (
              <Notice kind="warn">Sebagian perkara gagal disinkronkan: {result.errors.map((e) => `${caseTitle(e.caseId, "")} (${e.message})`).join("; ")}</Notice>
            )}

            <div className="card">
              <div className="card-hd"><span className="eyebrow">Akun</span></div>
              <div className="card-bd row wrap" style={{ gap: 8 }}>
                <button className="btn" onClick={() => void logout()}><LogOut size={14} /> Keluar</button>
                <button className="btn danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Hapus akun</button>
              </div>
            </div>
          </div>
        )}
      </div>
      {confirmDelete && (
        <Confirm
          title="Hapus akun?"
          body="Akun dan semua salinan perkara di server dihapus permanen. Data di perangkat ini tidak ikut terhapus."
          okLabel="Hapus akun"
          onCancel={() => setConfirmDelete(false)}
          onOk={() => void deleteAccount()}
        />
      )}
    </Shell>
  );
}

/** Tujuan tautan di email: #/masuk?token=… */
export function Masuk() {
  const app = useApp();
  const path = usePath();
  const token = query(path).get("token");
  const [error, setError] = useState(token ? "" : "Tautan tidak lengkap.");
  useEffect(() => {
    if (!token) return;
    api.verify(token).then(
      (u) => {
        app.toast(`Masuk sebagai ${u.email}.`);
        navigate("/akun", true);
      },
      (e) => setError(message(e)),
    );
    // hanya sekali saat halaman dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Shell>
      <div className="page narrow">
        <h1>Masuk</h1>
        {error ? (
          <div className="stack-3"><Notice kind="danger">{error}</Notice><button className="btn" style={{ alignSelf: "flex-start" }} onClick={() => navigate("/akun")}>Minta tautan baru</button></div>
        ) : (
          <p className="sm muted">Memeriksa tautan…</p>
        )}
      </div>
    </Shell>
  );
}
