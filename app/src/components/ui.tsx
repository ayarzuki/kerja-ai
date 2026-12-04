import { useEffect, useRef, useState } from "react";
import { X, ExternalLink, Quote, AlertTriangle, Info } from "lucide-react";
import type { Cite } from "../lib/types";
import { articles } from "../lib/corpus";
import { Link } from "../lib/router";

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", on);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal>
        <div className="modal-hd">
          <h3 style={{ fontSize: 15 }}>{title}</h3>
          <button className="btn icon ghost" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>
        <div className="modal-bd">{children}</div>
        {footer && <div className="modal-ft">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  required,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="field">
      <label>
        {label} {required && <span style={{ color: "hsl(var(--danger))" }}>*</span>}
      </label>
      {children}
      {hint && <small className="dim">{hint}</small>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.id} className={`tab ${value === t.id ? "on" : ""}`} onClick={() => onChange(t.id)}>
          {t.label}
          {typeof t.count === "number" && <span className="dim" style={{ marginLeft: 6 }}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {body && <p className="sm" style={{ maxWidth: 480, margin: "0 auto 12px" }}>{body}</p>}
      {action}
    </div>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "danger"; children: React.ReactNode }) {
  const Icon = kind === "info" ? Info : AlertTriangle;
  return (
    <div
      className="row"
      style={{
        alignItems: "flex-start",
        gap: 9,
        padding: "10px 12px",
        borderRadius: 9,
        fontSize: 12.5,
        lineHeight: 1.55,
        background: kind === "danger" ? "hsl(var(--danger)/.08)" : kind === "warn" ? "hsl(var(--warn)/.09)" : "hsl(var(--card-2))",
        border: `1px solid ${kind === "danger" ? "hsl(var(--danger)/.28)" : kind === "warn" ? "hsl(var(--warn)/.28)" : "hsl(var(--line))"}`,
      }}
    >
      <Icon size={15} style={{ flex: "none", marginTop: 2, color: kind === "danger" ? "hsl(var(--danger))" : kind === "warn" ? "hsl(var(--warn))" : "hsl(var(--ink-3))" }} />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="stack-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} style={{ height: 12, borderRadius: 6, background: "hsl(var(--line-2))", width: `${88 - (i % 3) * 12}%` }} />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- markdown */

function inline(text: string, onCite?: (sid: string) => void, citeLabel?: (sid: string) => string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\[S\d+\])|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(_[^_]+_)|(`[^`]+`)|(https?:\/\/[^\s)]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const sid = m[1].slice(1, -1);
      out.push(
        <button key={`c${k++}`} className="cite" onClick={() => onCite?.(sid)} title="Lihat sumber">
          <Quote size={10} /> {citeLabel?.(sid) ?? sid}
        </button>,
      );
    } else if (m[2]) out.push(<strong key={`b${k++}`}>{m[2].slice(2, -2)}</strong>);
    else if (m[3]) out.push(<em key={`i${k++}`}>{m[3].slice(1, -1)}</em>);
    else if (m[4]) out.push(<em key={`i${k++}`}>{m[4].slice(1, -1)}</em>);
    else if (m[5]) out.push(<code key={`k${k++}`}>{m[5].slice(1, -1)}</code>);
    else if (m[6])
      out.push(
        <a key={`a${k++}`} href={m[6]} target="_blank" rel="noreferrer" className="gold">
          {m[6]}
        </a>,
      );
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, onCite, citeLabel }: { text: string; onCite?: (sid: string) => void; citeLabel?: (sid: string) => string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split("\n");
  let list: string[] = [];
  let ordered: string[] = [];
  let key = 0;

  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`u${key++}`} className="stack-1" style={{ margin: "8px 0" }}>
          {list.map((l, i) => (
            <li key={i}>{inline(l, onCite, citeLabel)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
    if (ordered.length) {
      blocks.push(
        <ol key={`o${key++}`} className="stack-1" style={{ margin: "8px 0" }}>
          {ordered.map((l, i) => (
            <li key={i}>{inline(l, onCite, citeLabel)}</li>
          ))}
        </ol>,
      );
      ordered = [];
    }
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) {
      flush();
      continue;
    }
    if (/^#{1,4}\s/.test(line)) {
      flush();
      const level = line.match(/^#+/)![0].length;
      const body = inline(line.replace(/^#+\s*/, ""), onCite, citeLabel);
      blocks.push(
        level <= 2 ? (
          <h3 key={`h${key++}`} style={{ fontSize: level === 1 ? 19 : 16, margin: "14px 0 6px" }}>
            {body}
          </h3>
        ) : (
          <h4 key={`h${key++}`} style={{ fontSize: 13.5, margin: "12px 0 4px" }}>
            {body}
          </h4>
        ),
      );
    } else if (/^[-*]\s/.test(line)) {
      if (ordered.length) flush();
      list.push(line.replace(/^[-*]\s*/, ""));
    } else if (/^\d+[.)]\s/.test(line)) {
      if (list.length) flush();
      ordered.push(line.replace(/^\d+[.)]\s*/, ""));
    } else if (/^>\s?/.test(line)) {
      flush();
      blocks.push(
        <blockquote key={`q${key++}`} style={{ borderLeft: "2px solid hsl(var(--gold)/.5)", paddingLeft: 12, margin: "10px 0", color: "hsl(var(--ink-2))", fontFamily: "var(--font-display)", fontSize: 13.5 }}>
          {inline(line.replace(/^>\s?/, ""), onCite, citeLabel)}
        </blockquote>,
      );
    } else if (/^---+$/.test(line)) {
      flush();
      blocks.push(<hr key={`r${key++}`} />);
    } else {
      blocks.push(
        <p key={`p${key++}`} style={{ margin: "7px 0" }}>
          {inline(line, onCite, citeLabel)}
        </p>,
      );
    }
  }
  flush();
  return <div>{blocks}</div>;
}

/* ------------------------------------------------------------- source drawer */

export function SourceDrawer({ cites, openSid, onClose }: { cites: Cite[]; openSid: string | null; onClose: () => void }) {
  const cite = cites.find((c) => c.id === openSid);
  if (!openSid) return null;
  return (
    <Modal
      title={cite ? cite.citation : openSid}
      onClose={onClose}
      footer={
        cite && (
          <Link to={`/korpus?q=${encodeURIComponent(cite.citation)}`} className="btn" onClick={onClose}>
            Buka di korpus <ExternalLink size={13} />
          </Link>
        )
      }
    >
      {cite ? (() => {
        const art = articles.find((a) => a.citation === cite.citation);
        return (
        <div className="stack-3">
          {art?.amendedBy && (
            <Notice kind="warn">
              Pasal ini diubah oleh <strong>{art.amendedBy}</strong> ({art.amendment}). Teks di bawah adalah versi asli 2003 — periksa teks
              perubahan sebelum dikutip.
            </Notice>
          )}
          <div className="row wrap">
            <span className="badge gold">{cite.reg}</span>
            {cite.pasal && <span className="badge">Pasal {cite.pasal}</span>}
            <span className="badge ok">terverifikasi lokal</span>
          </div>
          <div className="paper" style={{ padding: "18px 20px", fontSize: 13.5, fontFamily: "var(--font-ui)", lineHeight: 1.75, boxShadow: "none" }}>
            {cite.quote}
          </div>
          <p className="xs dim">
            Kutipan dipotong dari korpus resmi yang dibundel. Teks lengkap tersedia di halaman Korpus. Selalu cocokkan dengan salinan resmi sebelum
            diajukan ke pengadilan.
          </p>
        </div>
        );
      })() : (
        <p className="muted">Sumber ini tidak lagi tersedia di jawaban.</p>
      )}
    </Modal>
  );
}

/* --------------------------------------------------------------- confirm */

export function Confirm({ title, body, onCancel, onOk, okLabel = "Hapus" }: { title: string; body: string; onCancel: () => void; onOk: () => void; okLabel?: string }) {
  return (
    <Modal title={title} onClose={onCancel} footer={
      <>
        <button className="btn" onClick={onCancel}>Batal</button>
        <button className="btn danger" onClick={onOk}>{okLabel}</button>
      </>
    }>
      <p className="sm">{body}</p>
    </Modal>
  );
}

export function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {done ? "Tersalin" : label}
    </button>
  );
}

export function useLocal<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* noop */
    }
  }, [key, v]);
  return [v, setV];
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef(0);
  useEffect(() => {
    const id = ++ref.current;
    setBusy(true);
    setErr(null);
    fn()
      .then((d) => id === ref.current && setData(d))
      .catch((e) => id === ref.current && setErr(String(e?.message || e)))
      .finally(() => id === ref.current && setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, busy, err };
}
