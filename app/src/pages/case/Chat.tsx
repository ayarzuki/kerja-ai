import { useEffect, useRef, useState } from "react";
import { Send, Square, Quote, Sparkles, Trash2, FileSearch } from "lucide-react";
import { useApp } from "../../lib/store";
import { ask } from "../../lib/ai";
import { Link, usePath } from "../../lib/router";
import { Markdown, Notice, SourceDrawer } from "../../components/ui";
import type { Cite, ChatMsg } from "../../lib/types";

const SUGGEST = [
  "Apa titik terlemah dari alasan PHK yang dipakai perusahaan?",
  "Apakah PKWT klien saya sudah berubah menjadi PKWTT?",
  "Hitung pesangon berdasarkan upah dan masa kerja di dokumen.",
  "Pasal apa yang mengatur kewajiban memberi surat peringatan sebelum PHK?",
  "Apa yang perlu kami buktikan agar PHK dinyatakan tidak sah?",
  "Susun kerangka argumen utama untuk gugatan PHI.",
];

export default function ChatPage() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const kase = app.cases.find((c) => c.id === caseId) ?? null;
  const msgs = app.caseChats;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [drawer, setDrawer] = useState<{ cites: Cite[]; sid: string | null }>({ cites: [], sid: null });
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length, draft]);

  useEffect(() => {
    if (taRef.current) {
      taRef.current.style.height = "0px";
      taRef.current.style.height = `${Math.min(180, taRef.current.scrollHeight)}px`;
    }
  }, [text]);

  const send = async (q?: string) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    setText("");
    setError(null);
    setBusy(true);
    setDraft("");
    app.addChat({ caseId, role: "user", content: question, citations: [] });
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await ask(question, kase, app.caseDocs, app.settings, {
        signal: ctrl.signal,
        onStage: setStage,
        onToken: (t) => setDraft((d) => d + t),
      });
      app.addChat({ caseId, role: "assistant", content: res.content, citations: res.citations, meta: res.meta });
    } catch (e: any) {
      if (e?.name === "AbortError") {
        if (draft) app.addChat({ caseId, role: "assistant", content: draft, citations: [], meta: { mode: "ai" } });
      } else {
        setError(String(e?.message || e));
      }
    } finally {
      setBusy(false);
      setStage(null);
      setDraft("");
      abort.current = null;
    }
  };

  return (
    <div className="chat">
      <div className="chat-log" ref={logRef}>
        <div className="chat-col">
          {msgs.length === 0 && !draft && (
            <div style={{ paddingTop: 26 }}>
              <div className="eyebrow">Percakapan perkara</div>
              <h1 style={{ fontSize: 30, margin: "8px 0 6px" }}>{kase?.title ?? "Perkara"}</h1>
              <p className="sm muted" style={{ maxWidth: "64ch" }}>
                Jawaban disusun dari {app.caseDocs.length} dokumen perkara dan korpus regulasi, lalu diperiksa agen verifikator. Setiap chip sitasi membuka pasal aslinya.
              </p>
              {!app.settings.apiKey && (
                <div style={{ marginTop: 14 }}>
                  <Notice kind="warn">
                    Belum ada API key. Anda tetap bisa memakai mode retrieval (mencari pasal) dan kalkulator pesangon.{" "}
                    <Link to="/settings" className="gold">Tambah kunci</Link> untuk jawaban yang dianalisis.
                  </Notice>
                </div>
              )}
              <div className="grid-2" style={{ marginTop: 18 }}>
                {SUGGEST.map((s) => (
                  <button key={s} className="card hover" style={{ textAlign: "left", padding: 13, background: "hsl(var(--card))" }} onClick={() => send(s)}>
                    <div className="row" style={{ alignItems: "flex-start", gap: 8 }}>
                      <Sparkles size={13} style={{ color: "hsl(var(--gold))", marginTop: 3, flex: "none" }} />
                      <span className="sm">{s}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {msgs.map((m) => (
            <Message key={m.id} m={m} onCite={(sid) => setDrawer({ cites: m.citations, sid })} />
          ))}

          {(draft || busy) && (
            <div className="msg assistant">
              <div className="msg-role">
                <Sparkles size={12} style={{ color: "hsl(var(--gold))" }} /> Kerja AI
                <span className="badge gold" style={{ marginLeft: 6 }}>{app.settings.model}</span>
              </div>
              <div className="msg-body">
                {draft ? <Markdown text={draft} onCite={(sid) => setDrawer({ cites: [], sid })} /> : <Typing stage={stage} />}
              </div>
            </div>
          )}

          {error && (
            <Notice kind="danger">
              <strong>Permintaan gagal.</strong> {error}
              <div className="xs" style={{ marginTop: 4 }}>
                Cek base URL, model, dan kunci di <Link to="/settings" className="gold">Pengaturan</Link>. Untuk Ollama, jalankan dengan OLLAMA_ORIGINS=*.
              </div>
            </Notice>
          )}
        </div>
      </div>

      <div className="composer">
        <div className="composer-in">
          <textarea
            ref={taRef}
            value={text}
            placeholder={app.settings.apiKey ? "Tanya apa saja tentang perkara ini…" : "Mode retrieval: cari pasal, atau tambahkan API key…"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <div className="composer-ft">
            <div className="pipeline">
              {["retrieval", "menyusun", "memverifikasi"].map((s, i) => (
                <span key={s} className="row" style={{ gap: 5 }}>
                  <span className={`dot ${busy && stage === s ? "on" : ""}`} />
                  <span className="xs" style={{ opacity: busy && stage === s ? 1 : 0.55 }}>{["Ambil sumber", "Draf", "Verifikasi"][i]}</span>
                  {i < 2 && <span className="dim">→</span>}
                </span>
              ))}
            </div>
            <div className="row" style={{ gap: 6 }}>
              {msgs.length > 0 && !busy && (
                <button className="btn icon ghost" aria-label="Bersihkan percakapan" title="Bersihkan percakapan" onClick={() => { if (confirm("Hapus seluruh percakapan perkara ini?")) app.clearChat(caseId); }}>
                  <Trash2 size={14} />
                </button>
              )}
              {busy ? (
                <button className="btn" onClick={() => abort.current?.abort()}><Square size={12} /> Stop</button>
              ) : (
                <button className="btn primary" disabled={!text.trim()} onClick={() => send()}><Send size={14} /> Kirim</button>
              )}
            </div>
          </div>
        </div>
        <div className="xs dim" style={{ maxWidth: 860, margin: "7px auto 0", textAlign: "center" }}>
          {app.settings.apiKey
            ? `Model ${app.settings.model} · biaya token ke akun provider Anda · verifikasi ${app.settings.verify ? "aktif" : "nonaktif"}`
            : "Tanpa API key: jawaban berisi kutipan pasal, tanpa analisis model."}
        </div>
      </div>

      <SourceDrawer cites={drawer.cites} openSid={drawer.sid} onClose={() => setDrawer({ cites: [], sid: null })} />
    </div>
  );
}

function Message({ m, onCite }: { m: ChatMsg; onCite: (sid: string) => void }) {
  // Inline markers become compact numbers; the full citation lives in the
  // numbered source list under the answer.
  const label = (sid: string) => {
    const i = m.citations.findIndex((x) => x.id === sid);
    return i >= 0 ? String(i + 1) : sid;
  };
  if (m.role === "user")
    return (
      <div className="msg user">
        <div className="msg-role">Anda</div>
        <div className="msg-body">{m.content}</div>
      </div>
    );
  return (
    <div className="msg assistant">
      <div className="msg-role">
        <Sparkles size={12} style={{ color: "hsl(var(--gold))" }} /> Kerja AI
        {m.meta?.mode === "retrieval" && <span className="badge">retrieval</span>}
        {m.meta?.mode === "ai" && <span className="badge gold">{m.meta.stages?.includes("verifikasi") ? "terverifikasi" : "draf"}</span>}
        {m.meta?.model && <span className="xs dim">{m.meta.model}</span>}
      </div>
      <div className="msg-body">
        <Markdown text={m.content} onCite={onCite} citeLabel={label} />
        {m.citations.length > 0 && (
          <div className="msg-src">
            {m.citations.map((c, i) => (
              <button key={c.id} className="cite" onClick={() => onCite(c.id)} title={c.quote}>
                <Quote size={10} /> {i + 1}. {c.citation}
              </button>
            ))}
          </div>
        )}
        {m.meta?.mode === "ai" && (
          <div className="xs dim" style={{ marginTop: 8 }}>
            {m.meta.stages?.join(" → ")} · {m.meta.tokens ? `${m.meta.tokens} token` : "token tidak dilaporkan"}
          </div>
        )}
      </div>
    </div>
  );
}

function Typing({ stage }: { stage: string | null }) {
  return (
    <div className="row" style={{ gap: 8, color: "hsl(var(--ink-3))", fontSize: 12.5 }}>
      <FileSearch size={13} />
      {stage === "memverifikasi" ? "Memeriksa setiap klaim terhadap sumber…" : stage === "menyusun" ? "Menyusun jawaban dengan sitasi…" : "Mengambil pasal yang relevan…"}
    </div>
  );
}
