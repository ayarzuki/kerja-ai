import { Shell } from "../components/Shell";
import { KeyRound, Database, HardDrive, ShieldCheck, Trash2, BarChart3 } from "lucide-react";
import { useApp } from "../lib/store";
import { CORPUS_META, CORPUS_LABEL, LEGAL_SOURCES_URL, LEGAL_SOURCES_VERIFIED, regulations } from "../lib/corpus";
import { PROVIDERS } from "../lib/ai";
import { Notice } from "../components/ui";
import { BackupCard } from "../components/BackupCard";
import { useEffect, useState } from "react";
import { Confirm } from "../components/ui";

export function SettingsPage() {
  const app = useApp();
  const s = app.settings;
  const preset = PROVIDERS.find((p) => p.id === s.provider) ?? PROVIDERS[0];
  return (
    <Shell>
      <div className="page narrow">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Aplikasi</div>
            <h1>Pengaturan</h1>
            <p className="sub">Model, biaya token, dan data lokal.</p>
          </div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Model & provider</span><KeyRound size={14} className="dim" /></div>
          <div className="card-bd grid-2">
            <label className="field"><span className="label">Provider</span>
              <select className="select" value={s.provider} onChange={(e) => { const p = PROVIDERS.find((x) => x.id === e.target.value)!; app.setSettings({ provider: p.id, baseUrl: p.baseUrl, model: p.models[0] ?? "" }); }}>
                {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="field"><span className="label">Model</span>
              <input className="input" value={s.model} onChange={(e) => app.setSettings({ model: e.target.value })} list="models2" />
              <datalist id="models2">{preset.models.map((m) => <option key={m} value={m} />)}</datalist>
            </label>
            <label className="field"><span className="label">Base URL</span>
              <input className="input mono" value={s.baseUrl} onChange={(e) => app.setSettings({ baseUrl: e.target.value })} />
            </label>
            <label className="field"><span className="label">API key</span>
              <input className="input" type="password" value={s.apiKey} placeholder="sk-…" onChange={(e) => app.setSettings({ apiKey: e.target.value.trim() })} />
            </label>
          </div>
          <div className="card-ft row" style={{ justifyContent: "space-between" }}>
            <span className="xs dim">Disimpan di localStorage browser ini.</span>
            <span className={`badge ${s.apiKey ? "ok" : "warn"}`}>{s.apiKey ? "kunci terpasang" : "mode retrieval"}</span>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-hd"><span className="eyebrow">Perilaku</span></div>
          <div className="card-bd grid-2">
            <label className="field"><span className="label">Sumber per pertanyaan: {s.topK}</span>
              <input type="range" min={3} max={12} value={s.topK} onChange={(e) => app.setSettings({ topK: Number(e.target.value) })} />
            </label>
            <label className="field"><span className="label">Kreativitas: {s.temperature}</span>
              <input type="range" min={0} max={1} step={0.05} value={s.temperature} onChange={(e) => app.setSettings({ temperature: Number(e.target.value) })} />
            </label>
            <label className="check" style={{ gridColumn: "1 / -1" }}>
              <input type="checkbox" checked={s.verify} onChange={(e) => app.setSettings({ verify: e.target.checked })} />
              Agen verifikator (2 panggilan model; lebih lambat, lebih mahal, lebih ketat)
            </label>
            <label className="check">
              <input type="checkbox" checked={s.theme === "dark"} onChange={app.toggleTheme} /> Tema gelap
            </label>
            <label className="check">
              <input type="checkbox" checked={s.lang === "id"} onChange={() => app.setLang(s.lang === "id" ? "en" : "id")} /> Bahasa Indonesia
            </label>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-hd"><span className="eyebrow">Data</span><Database size={14} className="dim" /></div>
          <div className="card-bd grid-3">
            <Stat label="Perkara" value={String(app.cases.length)} />
            <Stat label="Dokumen" value={String(app.docs.length)} />
            <Stat label="Sumber korpus" value={`${CORPUS_META.pasal} + ${CORPUS_META.briefs}`} />
          </div>
          <div className="card-ft">
            <Notice>Data hanya ada di perangkat ini. Gunakan cadangan di bawah untuk memindahkan atau menyimpannya.</Notice>
          </div>
        </div>

        <BackupCard />
      </div>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="serif" style={{ fontSize: 24 }}>{value}</div>
    </div>
  );
}

export function Admin() {
  const app = useApp();
  const [confirm, setConfirm] = useState(false);
  const bytes = useMemoBytes();
  return (
    <Shell>
      <div className="page narrow">
        <div className="page-hd">
          <div>
            <div className="eyebrow">Lokal</div>
            <h1>Admin perangkat</h1>
            <p className="sub">Tidak ada pengguna lain, tidak ada tenant. Ini ringkasan penyimpanan browser Anda.</p>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: 14 }}>
          <div className="card pad"><div className="row" style={{ gap: 7 }}><BarChart3 size={14} className="dim" /><span className="eyebrow">Perkara</span></div><div className="serif" style={{ fontSize: 26 }}>{app.cases.length}</div></div>
          <div className="card pad"><div className="row" style={{ gap: 7 }}><HardDrive size={14} className="dim" /><span className="eyebrow">Penyimpanan browser</span></div><div className="serif" style={{ fontSize: 26 }}>{bytes}</div><div className="xs dim">IndexedDB + localStorage di perangkat ini</div></div>
          <div className="card pad"><div className="row" style={{ gap: 7 }}><Database size={14} className="dim" /><span className="eyebrow">Korpus</span></div><div className="serif" style={{ fontSize: 26 }}>{CORPUS_META.articles}</div></div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Kesehatan korpus</span><ShieldCheck size={14} style={{ color: "hsl(var(--ok))" }} /></div>
          <table className="table">
            <thead><tr><th>Regulasi</th><th>Pasal</th><th>Status parse</th><th>Sumber</th></tr></thead>
            <tbody>
              {regulations.map((r) => (
                <tr key={r.slug}>
                  <td style={{ fontWeight: 500 }}>{r.short}</td>
                  <td className="num">{r.articles}</td>
                  <td><span className="badge ok">{r.status}</span></td>
                  <td><a className="xs gold" href={r.source} target="_blank" rel="noreferrer">JDIH</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="card-ft xs dim">
            {CORPUS_LABEL}. Dibangkitkan {new Date(CORPUS_META.generatedAt).toLocaleString("id-ID")}. Angka di kalkulator dan navigator
            diverifikasi pada {new Date(LEGAL_SOURCES_VERIFIED).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} terhadap salinan resmi (
            <a className="gold" href={LEGAL_SOURCES_URL} target="_blank" rel="noreferrer">register sumber hukum</a>). Artefak OCR mungkin tersisa; verifikasi terhadap salinan resmi.
          </div>
        </div>

        <div className="card" style={{ marginTop: 14, borderColor: "hsl(var(--danger)/.3)" }}>
          <div className="card-hd"><span className="eyebrow">Reset</span></div>
          <div className="card-bd spread">
            <div><div className="sm" style={{ fontWeight: 500 }}>Hapus semua data lokal</div><div className="xs dim">Semua perkara, dokumen, chat, draf, dan kunci akan hilang dari perangkat ini.</div></div>
            <button className="btn danger" onClick={() => setConfirm(true)}><Trash2 size={13} /> Reset</button>
          </div>
        </div>

        {confirm && <Confirm title="Reset semua data?" body="Tindakan ini tidak bisa dibatalkan." onCancel={() => setConfirm(false)} onOk={() => { localStorage.clear(); indexedDB.deleteDatabase("keyval-store"); location.hash = "#/"; location.reload(); }} okLabel="Reset sekarang" />}
      </div>
    </Shell>
  );
}

function fmtBytes(n: number) {
  if (n <= 0) return "—";
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** Perkiraan ruang yang dipakai situs ini: IndexedDB (perkara, dokumen) + localStorage. */
function useMemoBytes() {
  const [label, setLabel] = useState("…");
  useEffect(() => {
    let alive = true;
    let local = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        local += ((localStorage.getItem(k) || "").length + k.length) * 2;
      }
    } catch {
      /* noop */
    }
    const est = navigator.storage?.estimate?.();
    if (!est) {
      setLabel(fmtBytes(local));
      return;
    }
    est
      .then((e) => alive && setLabel(fmtBytes(Math.max(e.usage ?? 0, local))))
      .catch(() => alive && setLabel(fmtBytes(local)));
    return () => {
      alive = false;
    };
  }, []);
  return label;
}
