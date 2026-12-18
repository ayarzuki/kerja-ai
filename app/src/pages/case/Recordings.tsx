import { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, UploadCloud, FileText, Trash2, Download, Clock, Cpu } from "lucide-react";
import { useApp } from "../../lib/store";
import { Link, navigate, usePath } from "../../lib/router";
import { fmtTime, MODELS, toSrt, transcribe, type Progress, type Segment } from "../../lib/asr";
import { Confirm, Notice, useLocal } from "../../components/ui";

export default function Recordings() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const docs = app.caseDocs.filter((d) => d.kind === "Transkrip");
  const [model, setModel] = useLocal<string>("kerja/asr-model", MODELS[1].id);
  const [lang, setLang] = useLocal<"id" | "en">("kerja/asr-lang", "id");
  const [busy, setBusy] = useState<string | null>(null);
  const [prog, setProg] = useState<Progress | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [del, setDel] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const run = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setErr(null);
    setElapsed(0);
    setBusy(file.name);
    setProg({ phase: "audio", detail: "menyiapkan" });
    try {
      const tr = await transcribe(file, model, lang, setProg);
      if (!tr.text.trim()) throw new Error("Tidak ada ucapan yang terdeteksi. Coba rekaman yang lebih jernih atau model lebih besar.");
      const pages = tr.segments.map((s, i) => ({ n: i + 1, text: `[${fmtTime(s.start)}–${fmtTime(s.end)}] ${s.text}` }));
      const text =
        `TRANSKRIP: ${file.name}\nModel: ${model} · ${fmtTime(tr.duration)} · RMS ${tr.rms?.toFixed(3) ?? "?"} · dibuat ${new Date().toLocaleString("id-ID")}\n\n` +
        (pages.length ? pages.map((p) => p.text).join("\n") : tr.text);
      const id = app.addDoc({
        caseId,
        name: `Transkrip — ${file.name}`,
        kind: "Transkrip",
        size: file.size,
        pages: pages.length ? pages : [{ n: 1, text: tr.text }],
        text,
      });
      try {
        localStorage.setItem(`kerja/segments/${id}`, JSON.stringify(tr.segments));
      } catch {
        /* quota */
      }
      app.toast(`Transkrip selesai: ${tr.segments.length} segmen.`);
      navigate(`/p/${caseId}/d/${id}`);
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(null);
      setProg(null);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Audio sidang</div>
          <h1>Rekaman & transkrip</h1>
          <p className="sub">Transkripsi berjalan di browser dengan Whisper (WASM). Tidak ada audio yang dikirim ke server dan tidak ada biaya token.</p>
        </div>
        <button className="btn primary" onClick={() => input.current?.click()} disabled={Boolean(busy)}>
          <UploadCloud size={14} /> Unggah audio
        </button>
      </div>

      <input ref={input} type="file" hidden accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.ogg,.mp4" onChange={(e) => run(e.target.files)} />

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-bd" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "start" }}>
          <div>
            <div className="row" style={{ gap: 8, marginBottom: 6 }}>
              <Cpu size={14} style={{ color: "hsl(var(--gold))" }} />
              <span className="eyebrow">Model lokal</span>
            </div>
            <select className="select" style={{ maxWidth: 360 }} value={model} onChange={(e) => setModel(e.target.value)} disabled={Boolean(busy)}>
              {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
            <div className="xs dim" style={{ marginTop: 5 }}>{MODELS.find((m) => m.id === model)?.note}</div>
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <span className="xs dim">Bahasa rekaman</span>
              <select className="select" style={{ width: 150, height: 30 }} value={lang} onChange={(e) => setLang(e.target.value as "id" | "en")} disabled={Boolean(busy)}>
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
          <div className="xs muted" style={{ maxWidth: 320, lineHeight: 1.6 }}>
            Unduhan model terjadi sekali per browser (disimpan di cache). Setelah itu transkripsi bisa berjalan offline. Runtime ONNX diambil dari jsDelivr.
            Audio tidak disimpan — hanya transkrip yang masuk ke perkara.
          </div>
        </div>
        <div className="card-ft">
          <Notice kind="warn">
            Tanpa diarization, transkrip belum membedakan pembicara. Jangan menganggap urutan bicara sebagai bukti identitas.
          </Notice>
        </div>
      </div>

      <div
        className={`drop ${over ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); run(e.dataTransfer.files); }}
      >
        <AudioLines size={22} style={{ color: "hsl(var(--gold))", marginBottom: 6 }} />
        <div style={{ fontWeight: 500 }}>Seret M4A, MP3, WAV, atau MP4 ke sini</div>
        <div className="xs dim" style={{ marginTop: 4 }}>Rekomendasi: rekaman jernih, ≤ 2 jam per file</div>
        {busy && (
          <div style={{ marginTop: 12, maxWidth: 460, marginLeft: "auto", marginRight: "auto" }}>
            <div className="spread" style={{ fontSize: 12 }}>
              <span className="truncate">{busy}</span>
              <span className="mono xs dim">{fmtTime(elapsed)}</span>
            </div>
            <div className="bar" style={{ marginTop: 6, height: 5, borderRadius: 99, background: "hsl(var(--line))", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${prog?.phase === "model" ? prog.pct ?? 0 : prog?.phase === "transcribe" ? 100 : 15}%`, background: "hsl(var(--gold))", transition: ".3s" }} />
            </div>
            <div className="xs dim" style={{ marginTop: 4 }}>
              {prog?.phase === "model" ? `Mengunduh model ${prog.pct ?? 0}% — ${prog.detail ?? ""}` : prog?.phase === "transcribe" ? "Mentranskripsi… jangan tutup tab ini." : prog?.detail}
            </div>
          </div>
        )}
      </div>

      {err && <div style={{ marginTop: 12 }}><Notice kind="danger">{err}</Notice></div>}

      <div className="row" style={{ margin: "18px 0 10px" }}>
        <span className="eyebrow">Transkrip perkara</span>
        <span className="xs dim" style={{ marginLeft: "auto" }}>{docs.length} rekaman</span>
      </div>

      {docs.length === 0 ? (
        <div className="card pad">
          <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
            <Mic size={16} style={{ color: "hsl(var(--gold))", flex: "none", marginTop: 2 }} />
            <div className="sm muted">
              Belum ada transkrip. Setelah dibuat, transkrip otomatis menjadi dokumen perkara: bisa dicari, dibaca per segmen, dan dikutip oleh chat AI.
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead><tr><th>Rekaman</th><th className="num">Segmen</th><th className="num">Durasi</th><th></th></tr></thead>
            <tbody>
              {docs.map((d) => {
                const segs: Segment[] = (() => { try { return JSON.parse(localStorage.getItem(`kerja/segments/${d.id}`) || "[]"); } catch { return []; } })();
                const dur = segs.length ? segs[segs.length - 1].end : 0;
                return (
                  <tr key={d.id}>
                    <td>
                      <Link to={`/p/${caseId}/d/${d.id}`} className="row" style={{ gap: 7, fontWeight: 500 }}>
                        <FileText size={14} style={{ color: "hsl(var(--gold))" }} /> {d.name.replace(/^Transkrip — /, "")}
                      </Link>
                      <div className="xs dim">{new Date(d.createdAt).toLocaleString("id-ID")}</div>
                    </td>
                    <td className="num">{d.pages.length}</td>
                    <td className="num">{dur ? fmtTime(dur) : "—"}</td>
                    <td style={{ width: 86 }}>
                      <div className="row" style={{ gap: 2 }}>
                        {segs.length > 0 && (
                          <button
                            className="btn icon ghost"
                            aria-label="Unduh SRT" title="Unduh SRT"
                            onClick={() => {
                              const blob = new Blob([toSrt(segs)], { type: "text/plain;charset=utf-8" });
                              const a = document.createElement("a");
                              a.href = URL.createObjectURL(blob);
                              a.download = `${d.name.replace(/^Transkrip — /, "").replace(/\.\w+$/, "")}.srt`;
                              a.click();
                            }}
                          >
                            <Download size={13} />
                          </button>
                        )}
                        <button className="btn icon ghost" aria-label="Hapus" title="Hapus" onClick={() => setDel(d.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="card pad" style={{ marginTop: 14 }}>
        <div className="row" style={{ gap: 8, marginBottom: 4 }}><Clock size={13} className="dim" /><span className="eyebrow">Cara pakai di sidang</span></div>
        <ol className="sm muted stack-1" style={{ paddingLeft: 18 }}>
          <li>Unggah rekaman, pilih model Base untuk rekaman jernih atau Small untuk istilah teknis.</li>
          <li>Buka transkrip sebagai dokumen; setiap segmen punya penanda waktu.</li>
          <li>Tanyakan ke chat: "cari bagian tentang rapat 14 Maret" — kutipan akan menunjuk segmen dan waktunya.</li>
          <li>Unduh SRT untuk dipakai di pemutar video atau lampiran.</li>
        </ol>
      </div>

      {del && (
        <Confirm
          title="Hapus transkrip?"
          body="Transkrip dan segmennya dihapus dari perangkat ini. Audio asli tidak pernah disimpan."
          onCancel={() => setDel(null)}
          onOk={() => { localStorage.removeItem(`kerja/segments/${del}`); app.deleteDoc(del); setDel(null); app.toast("Transkrip dihapus."); }}
        />
      )}
    </div>
  );
}
