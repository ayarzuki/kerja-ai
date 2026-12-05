import { useEffect, useMemo, useState } from "react";
import {
  MessageSquare, FileText, Layers, Clock, Scale, Search, Gavel, Mic, AudioLines, Users,
  FileCheck2, Package, ClipboardList, BookOpen, PenLine, Calculator, Settings as Cog,
  ShieldCheck, LayoutDashboard, Plus, ChevronDown, Sun, Moon, Languages, Command,
  Menu, KeyRound, Database, CircleHelp, PanelLeftClose, LifeBuoy,
} from "lucide-react";
import { Link, navigate, usePath } from "../lib/router";
import { useApp } from "../lib/store";
import { PROVIDERS } from "../lib/ai";
import { CORPUS_META, searchCorpus } from "../lib/corpus";
import { Field, Modal, Notice } from "./ui";

const CASE_NAV = [
  { group: "Perkara", items: [
    { to: "", label: "Ringkasan", icon: LayoutDashboard },
    { to: "/c", label: "Percakapan", icon: MessageSquare },
    { to: "/d", label: "Dokumen", icon: FileText },
    { to: "/pm", label: "Pemahaman", icon: Layers },
    { to: "/k", label: "Kronologi", icon: Clock },
    { to: "/da", label: "Analisis", icon: Scale },
    { to: "/pc", label: "Pencarian", icon: Search },
  ]},
  { group: "Persidangan", items: [
    { to: "/ps", label: "Sidang", icon: Gavel },
    { to: "/r", label: "Rekaman", icon: Mic },
    { to: "/su", label: "Suara & voiceprint", icon: AudioLines },
    { to: "/bs", label: "Bedah saksi", icon: Users },
    { to: "/sm", label: "Saksi meringankan", icon: ShieldCheck },
    { to: "/ba", label: "Berita acara", icon: FileCheck2 },
    { to: "/bb", label: "Bukti", icon: Package },
    { to: "/t", label: "BAP", icon: ClipboardList },
  ]},
  { group: "Strategi", items: [
    { to: "/ar", label: "Argumen", icon: BookOpen },
    { to: "/dw", label: "Draf & surat", icon: PenLine },
    { to: "/pesangon", label: "Kalkulator pesangon", icon: Calculator },
    { to: "/pasca-phk", label: "Navigator pasca-PHK", icon: LifeBuoy },
  ]},
  { group: "Kelola", items: [
    { to: "/a", label: "Anggota", icon: Users },
    { to: "/ph", label: "Pengaturan perkara", icon: Cog },
  ]},
];

export function Shell({ children }: { children: React.ReactNode }) {
  const app = useApp();
  const path = usePath();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [caseMenu, setCaseMenu] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? null;
  const active = app.cases.find((c) => c.id === caseId) ?? app.activeCase;
  const sub = caseId ? path.slice(`/p/${caseId}`.length) || "/" : "";

  return (
    <div className="shell">
      <aside className="sidebar" style={mobile ? { position: "fixed", inset: 0, zIndex: 60, display: "flex" } : undefined}>
        <div className="sb-top">
          <Link to="/dashboard" className="sb-brand">
            <Bars />
            <span>Kerja<span style={{ color: "hsl(var(--gold))" }}>AI</span></span>
          </Link>
          <button className="btn icon ghost" style={{ marginLeft: "auto", color: "inherit" }} onClick={() => setMobile(false)} aria-label="Tutup menu">
            <PanelLeftClose size={16} />
          </button>
        </div>

        <div style={{ padding: "0 12px 8px", position: "relative" }}>
          <button className="sb-case" style={{ width: "100%", textAlign: "left" }} onClick={() => setCaseMenu((v) => !v)}>
            <div className="xs" style={{ opacity: .55, letterSpacing: ".1em", textTransform: "uppercase" }}>Perkara aktif</div>
            <div className="row" style={{ marginTop: 3, gap: 6 }}>
              <span className="truncate" style={{ fontSize: 12.5, fontWeight: 500 }}>{active?.title ?? "Pilih perkara"}</span>
              <ChevronDown size={13} style={{ marginLeft: "auto", flex: "none", opacity: .6 }} />
            </div>
          </button>
          {caseMenu && (
            <div className="card" style={{ position: "absolute", left: 12, right: 12, top: 62, zIndex: 50, padding: 6, boxShadow: "var(--shadow-3)" }}>
              {app.cases.map((c) => (
                <button
                  key={c.id}
                  className="sb-item"
                  style={{ color: "hsl(var(--ink))", height: "auto", padding: "7px 8px", display: "block" }}
                  onClick={() => { navigate(`/p/${c.id}`); app.setActiveCase(c.id); setCaseMenu(false); }}
                >
                  <div className="truncate" style={{ fontSize: 12.5 }}>{c.title}</div>
                  <div className="xs dim">{c.number || "tanpa nomor"}</div>
                </button>
              ))}
              <hr style={{ margin: "6px 0" }} />
              <button className="sb-item" style={{ color: "hsl(var(--ink))" }} onClick={() => { setCaseMenu(false); navigate("/dashboard?new=1"); }}>
                <Plus size={14} /> Perkara baru
              </button>
            </div>
          )}
        </div>

        <nav className="sb-nav">
          {CASE_NAV.map((g) => (
            <div className="sb-group" key={g.group}>
              <div className="eyebrow">{g.group}</div>
              {g.items.map((it) => {
                const Icon = it.icon;
                const to = caseId ? `/p/${caseId}${it.to}` : it.to === "/pasca-phk" ? "/pasca-phk" : "/dashboard";
                const on = caseId && (it.to === "" ? sub === "/" : sub.startsWith(it.to));
                return (
                  <Link key={it.label} to={to} className={`sb-item ${on ? "on" : ""}`} onClick={() => setMobile(false)}>
                    <Icon size={14} />
                    <span className="truncate">{it.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
          <div className="sb-group">
            <div className="eyebrow">Lainnya</div>
            <Link to="/dashboard" className="sb-item"><LayoutDashboard size={14} /> Semua perkara</Link>
            <Link to="/korpus" className="sb-item"><BookOpen size={14} /> Korpus regulasi</Link>
            <Link to="/pasca-phk" className={`sb-item ${path.startsWith("/pasca-phk") ? "on" : ""}`}><LifeBuoy size={14} /> Navigator pasca-PHK</Link>
            <Link to="/arsitektur" className="sb-item"><Database size={14} /> Arsitektur</Link>
            <Link to="/docs" className="sb-item"><CircleHelp size={14} /> Cara pakai</Link>
          </div>
        </nav>

        <div className="sb-foot">
          <div className="center" style={{ width: 26, height: 26, borderRadius: "50%", background: "hsl(var(--gold)/.18)", color: "hsl(var(--gold))", fontSize: 11, fontWeight: 700 }}>
            {app.settings.apiKey ? "AI" : "BYO"}
          </div>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="truncate" style={{ fontSize: 11.5 }}>{app.settings.apiKey ? app.settings.model : "Belum ada API key"}</div>
            <div className="xs" style={{ opacity: .5 }}>{app.settings.apiKey ? "biaya token Anda" : "mode retrieval"}</div>
          </div>
          <button className="btn icon ghost" onClick={() => setSettingsOpen(true)} style={{ color: "inherit" }} aria-label="Pengaturan">
            <Cog size={15} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="btn icon ghost" onClick={() => setMobile(true)} aria-label="Menu" style={{ display: "none" }} id="mobile-menu">
            <Menu size={16} />
          </button>
          <div className="row grow" style={{ gap: 8, minWidth: 0 }}>
            <span className="badge gold">{(app.settings.apiKey ? app.settings.model : "retrieval").slice(0, 28)}</span>
            {active && <span className="truncate sm muted">{active.title}</span>}
          </div>
          <button className="btn sm" onClick={() => setPalette(true)} title="Cari (Ctrl K)">
            <Search size={13} /> <span className="dim">Cari</span> <span className="kbd">⌘K</span>
          </button>
          <button className="btn icon" onClick={() => app.setLang(app.settings.lang === "id" ? "en" : "id")} title="Bahasa">
            <Languages size={15} />
          </button>
          <button className="btn icon" onClick={app.toggleTheme} title="Tema">
            {app.settings.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="btn icon" onClick={() => setSettingsOpen(true)} title="Pengaturan">
            <Cog size={15} />
          </button>
        </header>
        <div className="content">{children}</div>
      </div>

      {palette && <Palette onClose={() => setPalette(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

export function Bars() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 3 4 10v12l12 7 12-7V10L16 3Z" stroke="currentColor" strokeWidth="1.1" opacity=".55" />
      <path d="M11 10.5v11M16 8v16M21 10.5v11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [q, setQ] = useState("");
  const pages = [
    ["Dashboard", "/dashboard"],
    ["Percakapan perkara", app.activeCase ? `/p/${app.activeCase.id}/c` : "/dashboard"],
    ["Dokumen", app.activeCase ? `/p/${app.activeCase.id}/d` : "/dashboard"],
    ["Pemahaman (5 lapis)", app.activeCase ? `/p/${app.activeCase.id}/pm` : "/dashboard"],
    ["Kalkulator pesangon", app.activeCase ? `/p/${app.activeCase.id}/pesangon` : "/dashboard"],
    ["Navigator pasca-PHK", app.activeCase ? `/p/${app.activeCase.id}/pasca-phk` : "/pasca-phk"],
    ["Draf & surat", app.activeCase ? `/p/${app.activeCase.id}/dw` : "/dashboard"],
    ["Korpus regulasi", "/korpus"],
    ["Arsitektur", "/arsitektur"],
    ["Cara pakai", "/docs"],
    ["Pengaturan", "/settings"],
    ["Admin", "/admin"],
  ] as const;
  const cases = app.cases.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const regs = useMemo(() => (q.length > 2 ? searchCorpus(q, 4) : []), [q]);
  const goto = (to: string) => { navigate(to); onClose(); };
  return (
    <Modal title="Cari & lompat" onClose={onClose}>
      <input autoFocus className="input" placeholder="Ketik perintah, nama perkara, atau pasal…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="stack-2" style={{ marginTop: 12 }}>
        {pages.filter((p) => p[0].toLowerCase().includes(q.toLowerCase())).slice(0, 6).map(([label, to]) => (
          <button key={label} className="sb-item" style={{ color: "hsl(var(--ink))" }} onClick={() => goto(to)}>
            <Command size={13} /> {label}
          </button>
        ))}
        {cases.map((c) => (
          <button key={c.id} className="sb-item" style={{ color: "hsl(var(--ink))" }} onClick={() => { app.setActiveCase(c.id); goto(`/p/${c.id}`); }}>
            <Scale size={13} /> {c.title}
          </button>
        ))}
        {regs.map((r) => (
          <button key={r.article.id} className="sb-item" style={{ color: "hsl(var(--ink))" }} onClick={() => goto(`/korpus?q=${encodeURIComponent(r.article.citation)}`)}>
            <BookOpen size={13} /> {r.article.citation}
          </button>
        ))}
      </div>
    </Modal>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const s = app.settings;
  const preset = PROVIDERS.find((p) => p.id === s.provider) ?? PROVIDERS[0];
  return (
    <Modal
      title="Pengaturan & model AI"
      onClose={onClose}
      wide
      footer={<><button className="btn" onClick={onClose}>Tutup</button></>}
    >
      <div className="grid-2">
        <Field label="Provider">
          <select
            className="select"
            value={s.provider}
            onChange={(e) => {
              const p = PROVIDERS.find((x) => x.id === e.target.value)!;
              app.setSettings({ provider: p.id, baseUrl: p.baseUrl, model: p.models[0] ?? "" });
            }}
          >
            {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </Field>
        <Field label="Model">
          <input className="input" list="model-list" value={s.model} onChange={(e) => app.setSettings({ model: e.target.value })} />
          <datalist id="model-list">{preset.models.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        <Field label="Base URL" hint="Endpoint harus kompatibel OpenAI (/chat/completions).">
          <input className="input mono" value={s.baseUrl} onChange={(e) => app.setSettings({ baseUrl: e.target.value })} />
        </Field>
        <Field label="API key" hint={preset.keyUrl ? `Dapatkan di ${preset.keyUrl}` : "Disimpan hanya di browser ini (localStorage)."}>
          <input className="input" type="password" value={s.apiKey} placeholder="sk-…" onChange={(e) => app.setSettings({ apiKey: e.target.value.trim() })} />
        </Field>
      </div>

      {preset.note && <div style={{ marginTop: 10 }}><Notice>{preset.note}</Notice></div>}

      <div className="grid-2" style={{ marginTop: 12 }}>
        <Field label={`Sumber yang diambil per pertanyaan: ${s.topK}`}>
          <input type="range" min={3} max={12} value={s.topK} onChange={(e) => app.setSettings({ topK: Number(e.target.value) })} />
        </Field>
        <Field label={`Kreativitas model: ${s.temperature}`}>
          <input type="range" min={0} max={1} step={0.05} value={s.temperature} onChange={(e) => app.setSettings({ temperature: Number(e.target.value) })} />
        </Field>
      </div>

      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={s.verify} onChange={(e) => app.setSettings({ verify: e.target.checked })} />
        Jalankan agen verifikator (2 panggilan model per jawaban, lebih lambat & lebih mahal)
      </label>

      <hr />
      <div className="row wrap" style={{ justifyContent: "space-between" }}>
        <div className="row wrap">
          <span className="badge"><Database size={11} /> {CORPUS_META.articles} pasal lokal</span>
          <span className="badge"><KeyRound size={11} /> key tidak pernah dikirim ke server kami</span>
        </div>
        <button
          className="btn danger sm"
          onClick={() => {
            if (confirm("Hapus semua data lokal (perkara, dokumen, chat) dan mulai dari demo?")) {
              app.reset();
              onClose();
            }
          }}
        >
          Reset data lokal
        </button>
      </div>
      <p className="xs dim" style={{ marginTop: 10 }}>
        Kerja AI tidak punya backend. Permintaan AI dikirim langsung dari browser Anda ke provider yang dipilih, memakai kunci Anda. Biaya token
        sepenuhnya milik akun provider Anda.
      </p>
    </Modal>
  );
}
