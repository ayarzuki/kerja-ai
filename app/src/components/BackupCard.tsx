import { useEffect, useState } from "react";
import { Download, HardDrive, Lock, Upload } from "lucide-react";
import { useApp } from "../lib/store";
import { COLLECTIONS, COLLECTION_LABEL, applyBackup, applyLocal, backupFileName, collectLocal, buildBackup, counts, formatBytes, mergePreview, parseBackup, type ParseResult, type WorkspaceData } from "../lib/backup";
import { Confirm, Notice } from "./ui";

function useStorageEstimate() {
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => e.quota && setEst({ usage: e.usage ?? 0, quota: e.quota })).catch(() => {});
  }, []);
  return est;
}

export function BackupCard() {
  const app = useApp();
  const est = useStorageEstimate();
  const [encrypt, setEncrypt] = useState(false);
  const [pass, setPass] = useState("");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [openPass, setOpenPass] = useState("");
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const current: WorkspaceData = {
    cases: app.cases, docs: app.docs, chats: app.chats, timeline: app.timeline, drafts: app.drafts,
    bipartit: app.bipartit, mediasi: app.mediasi, phi: app.phi, pembuktian: app.pembuktian,
    checklists: app.checklists, perjanjian: app.perjanjian, activeCaseId: app.activeCaseId, settings: app.settings,
  };
  const now = counts(current);

  const doExport = async () => {
    if (encrypt && pass.length < 8) return app.toast("Frasa sandi minimal 8 karakter.", true);
    const at = new Date();
    const backup = await buildBackup(current, at, encrypt ? pass : undefined, collectLocal(localStorage));
    const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName(at, encrypt);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    app.toast(encrypt ? "Cadangan terenkripsi diunduh. Simpan frasa sandinya; tanpa itu cadangan tidak bisa dibuka." : "Cadangan diunduh. API key tidak ikut diekspor.");
  };

  const onFile = async (f: File | undefined) => {
    setParsed(null);
    setOpenPass("");
    if (!f) return setFile(null);
    const text = await f.text();
    setFile({ name: f.name, text });
    setParsed(await parseBackup(text));
  };

  const unlock = async () => file && setParsed(await parseBackup(file.text, openPass));

  const finish = (mode: "gabung" | "ganti") => {
    if (!parsed?.ok) return;
    try {
      applyLocal(localStorage, parsed.local, mode);
    } catch {
      app.toast("Sebagian data modul tidak bisa ditulis; penyimpanan browser mungkin penuh.", true);
    }
    app.replaceWorkspace(applyBackup(current, parsed.data, mode));
    app.toast(mode === "ganti" ? "Workspace diganti dengan isi cadangan." : "Cadangan digabungkan ke workspace.");
    setFile(null);
    setParsed(null);
    setConfirmReplace(false);
  };

  const added = parsed?.ok ? mergePreview(current, parsed.data) : null;
  const addedTotal = added ? COLLECTIONS.reduce((n, k) => n + added[k], 0) : 0;
  const nearFull = est ? est.usage / est.quota > 0.8 : false;

  return (
    <div className="card" style={{ marginTop: 14 }} data-testid="backup-card">
      <div className="card-hd"><span className="eyebrow">Cadangan & pindah perangkat</span><HardDrive size={14} className="dim" /></div>
      <div className="card-bd stack-4">
        {est && (
          <div className="sm" data-testid="backup-quota">
            Penyimpanan browser terpakai {formatBytes(est.usage)} dari kuota {formatBytes(est.quota)}.
            {nearFull && <div style={{ marginTop: 6 }}><Notice kind="warn">Penyimpanan hampir penuh. Ekspor cadangan lalu hapus perkara atau dokumen yang tidak dipakai.</Notice></div>}
          </div>
        )}

        <div className="stack-3">
          <div className="sm" style={{ fontWeight: 600 }}>Ekspor</div>
          <p className="sm muted">Satu berkas JSON berisi semua perkara, dokumen (teks), chat, kronologi, draf, modul penyelesaian, argumen, saksi, dan transkrip. API key tidak ikut.</p>
          <label className="check"><input type="checkbox" checked={encrypt} onChange={(e) => setEncrypt(e.target.checked)} /> Enkripsi dengan frasa sandi (AES-GCM di browser)</label>
          {encrypt && <input className="input" type="password" aria-label="Frasa sandi ekspor" placeholder="Minimal 8 karakter" value={pass} onChange={(e) => setPass(e.target.value)} />}
          <div><button className="btn primary" onClick={doExport}><Download size={14} /> Ekspor cadangan</button></div>
        </div>

        <div className="stack-3">
          <div className="sm" style={{ fontWeight: 600 }}>Impor</div>
          <label className="btn" style={{ alignSelf: "flex-start" }}>
            <Upload size={14} /> Pilih berkas cadangan
            <input type="file" accept="application/json,.json" aria-label="Berkas cadangan" style={{ display: "none" }} onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {file && <div className="xs dim">{file.name}</div>}

          {parsed && !parsed.ok && (
            <>
              <Notice kind={parsed.needsPassphrase ? "info" : "danger"}>{parsed.error}</Notice>
              {parsed.needsPassphrase && (
                <div className="row" style={{ gap: 8 }}>
                  <input className="input" type="password" aria-label="Frasa sandi impor" value={openPass} onChange={(e) => setOpenPass(e.target.value)} />
                  <button className="btn" onClick={unlock}><Lock size={13} /> Buka</button>
                </div>
              )}
            </>
          )}

          {parsed?.ok && added && (
            <div className="stack-3" data-testid="backup-preview">
              <div className="sm">Cadangan {parsed.exportedAt ? `dibuat ${new Date(parsed.exportedAt).toLocaleString("id-ID")}` : ""} berisi:</div>
              <table className="xs" style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><th style={{ textAlign: "left" }}>Bagian</th><th style={{ textAlign: "right" }}>Di cadangan</th><th style={{ textAlign: "right" }}>Di perangkat ini</th><th style={{ textAlign: "right" }}>Baru bila digabung</th></tr></thead>
                <tbody>
                  {COLLECTIONS.filter((k) => parsed.counts[k] || now[k]).map((k) => (
                    <tr key={k}><td>{COLLECTION_LABEL[k]}</td><td style={{ textAlign: "right" }}>{parsed.counts[k]}</td><td style={{ textAlign: "right" }}>{now[k]}</td><td style={{ textAlign: "right" }}>{added[k]}</td></tr>
                  ))}
                  {Object.keys(parsed.local).length > 0 && <tr><td>Data modul lain (argumen, saksi, fakta, transkrip)</td><td style={{ textAlign: "right" }}>{Object.keys(parsed.local).length}</td><td /><td /></tr>}
                </tbody>
              </table>
              <p className="xs dim">Gabungkan hanya menambah yang belum ada dan tidak menimpa data di perangkat ini. Ganti semua menghapus data perkara di perangkat ini lalu memakai isi cadangan.</p>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn" disabled={addedTotal === 0 && Object.keys(parsed.local).length === 0} onClick={() => finish("gabung")}>Gabungkan ({addedTotal} baru)</button>
                <button className="btn danger" onClick={() => setConfirmReplace(true)}>Ganti semua</button>
                <button className="btn ghost" onClick={() => { setFile(null); setParsed(null); }}>Batal</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {confirmReplace && (
        <Confirm
          title="Ganti seluruh workspace?"
          body={`${now.cases} perkara dan semua datanya di perangkat ini akan diganti isi cadangan. Ekspor dulu bila masih perlu.`}
          okLabel="Ganti sekarang"
          onCancel={() => setConfirmReplace(false)}
          onOk={() => finish("ganti")}
        />
      )}
    </div>
  );
}
