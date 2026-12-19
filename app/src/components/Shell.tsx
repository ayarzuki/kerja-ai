import { useEffect, useMemo, useState } from "react";
import {
  MessageSquare, FileText, Layers, Clock, Scale, Search, Gavel, Mic, Users,
  FileCheck2, Package, BookOpen, PenLine, Calculator, Settings as Cog,
  LayoutDashboard, Plus, ChevronDown, Sun, Moon, Languages, Command,
  Menu, KeyRound, LifeBuoy, Handshake, Landmark, ListChecks, Database,
  Cloud,
} from "lucide-react";
import { Link, navigate, usePath } from "../lib/router";
import { useApp } from "../lib/store";
import { PROVIDERS } from "../lib/ai";
import { CORPUS_META, searchCorpus } from "../lib/corpus";
import { Field, Modal, Notice } from "./ui";

type NavItem = { to: string; label: string; icon: typeof FileText };
const CASE_NAV: { group: string; items: NavItem[] }[] = [
  { group: "", items: [
    { to: "", label: "Ringkasan perkara", icon: LayoutDashboard },
  ]},
  { group: "Berkas", items: [
    { to: "/d", label: "Dokumen", icon: FileText },
    { to: "/pm", label: "Peta fakta", icon: Layers },
    { to: "/k", label: "Kronologi", icon: Clock },
    { to: "/pc", label: "Cari di berkas", icon: Search },
  ]},
  { group: "Analisis", items: [
    { to: "/c", label: "Tanya AI", icon: MessageSquare },
    { to: "/da", label: "Analisis hukum", icon: Scale },
    { to: "/ar", label: "Argumen", icon: BookOpen },
  ]},
  { group: "Hak pekerja", items: [
    { to: "/pesangon", label: "Kalkulator pesangon", icon: Calculator },
    { to: "/pasca-phk", label: "Navigator pasca-PHK", icon: LifeBuoy },
  ]},
  { group: "Penyelesaian", items: [
    { to: "/bp", label: "Bipartit", icon: Handshake },
    { to: "/md", label: "Mediasi Disnaker", icon: Landmark },
    { to: "/ps", label: "Sidang PHI", icon: Gavel },
    { to: "/bb", label: "Bukti", icon: Package },
    { to: "/bs", label: "Persiapan saksi", icon: Users },
    { to: "/r", label: "Rekaman", icon: Mic },
  ]},
  { group: "Surat & dokumen keluar", items: [
    { to: "/dw", label: "Draf & surat", icon: PenLine },
    { to: "/ba", label: "Risalah & PB", icon: FileCheck2 },
    { to: "/pt", label: "Checklist", icon: ListChecks },
  ]},
  { group: "Kelola", items: [
    { to: "/a", label: "Anggota", icon: Users },
    { to: "/ph", label: "Pengaturan perkara", icon: Cog },
  ]},
];

const TOP_NAV = [
  { to: "/dashboard", label: "Perkara", match: (p: string) => p.startsWith("/dashboard") || p.startsWith("/p/") },
  { to: "/pasca-phk", label: "Pasca-PHK", match: (p: string) => p.startsWith("/pasca-phk") },
  { to: "/korpus", label: "Pasal", match: (p: string) => p.startsWith("/korpus") },
  { to: "/docs", label: "Panduan", match: (p: string) => p.startsWith("/docs") || p.startsWith("/arsitektur") },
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
  const sub = caseId ? path.split("?")[0].slice(`/p/${caseId}`.length) || "/" : "";
  const close = () => setMobile(false);

  return (
    <div className={`app ${caseId ? "has-rail" : ""}`}>
      <header className="appbar">
        <button className="btn icon ghost appbar-menu" onClick={() => setMobile((v) => !v)} aria-label="Menu">
          <Menu size={17} />
        </button>
        <Link to="/" className="brand" aria-label="Kerja AI">
          <Bars /> <span>kerja<b>.ai</b></span>
        </Link>
        <nav className="appnav">
          {TOP_NAV.map((n) => (
            <Link key={n.to} to={n.to} className={n.match(path) ? "on" : ""}>{n.label}</Link>
          ))}
        </nav>
        <div className="row" style={{ marginLeft: "auto", gap: 6 }}>
          <button className="searchbtn" onClick={() => setPalette(true)} title="Cari (Ctrl K)">
            <Search size={14} /> <span>Cari perkara, pasal, menu…</span> <span className="kbd">Ctrl K</span>
          </button>
          <button className={`keychip ${app.settings.apiKey ? "on" : ""}`} onClick={() => setSettingsOpen(true)} title="Model AI">
            <KeyRound size={13} /> <span>{app.settings.apiKey ? app.settings.model.slice(0, 22) : "Tanpa API key"}</span>
          </button>
          <button className="btn icon ghost" onClick={() => app.setLang(app.settings.lang === "id" ? "en" : "id")} aria-label="Bahasa" title="Bahasa">
            <Languages size={16} />
          </button>
          <button className="btn icon ghost" onClick={app.toggleTheme} aria-label="Tema" title="Tema">
            {app.settings.theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <Link to="/akun" className="btn icon ghost" aria-label="Akun & sinkron" title="Akun & sinkron">
            <Cloud size={16} />
          </Link>
          <button className="btn icon ghost" onClick={() => setSettingsOpen(true)} aria-label="Pengaturan" title="Pengaturan">
            <Cog size={16} />
          </button>
        </div>
      </header>

      <div className="app-body">
        {(caseId || mobile) && (
          <aside className={`rail ${mobile ? "open" : ""}`}>
            <nav className="appnav mobile-only">
              {TOP_NAV.map((n) => <Link key={n.to} to={n.to} className={n.match(path) ? "on" : ""} onClick={close}>{n.label}</Link>)}
            </nav>
            {caseId && (
              <>
                <div className="rail-case">
                  <button onClick={() => setCaseMenu((v) => !v)}>
                    <span className="rail-case-label">Perkara</span>
                    <span className="row" style={{ gap: 6 }}>
                      <span className="truncate" style={{ fontWeight: 600 }}>{active?.title ?? "Pilih perkara"}</span>
                      <ChevronDown size={14} style={{ marginLeft: "auto", flex: "none", opacity: .6 }} />
                    </span>
                    {active?.number && <span className="mono xs dim truncate">{active.number}</span>}
                  </button>
                  {caseMenu && (
                    <div className="card rail-case-menu">
                      {app.cases.map((c) => (
                        <button key={c.id} className="rail-item" style={{ height: "auto", padding: "7px 9px", display: "block" }}
                          onClick={() => { navigate(`/p/${c.id}`); app.setActiveCase(c.id); setCaseMenu(false); close(); }}>
                          <div className="truncate" style={{ fontSize: 13 }}>{c.title}</div>
                          <div className="xs dim">{c.number || "tanpa nomor"}</div>
                        </button>
                      ))}
                      <hr style={{ margin: "6px 0" }} />
                      <button className="rail-item" onClick={() => { setCaseMenu(false); close(); navigate("/dashboard?new=1"); }}>
                        <Plus size={14} /> Perkara baru
                      </button>
                    </div>
                  )}
                </div>
                <nav className="rail-nav">
                  {CASE_NAV.map((g, gi) => (
                    <div className="rail-group" key={gi}>
                      {g.group && <div className="rail-group-hd">{g.group}</div>}
                      {g.items.map((it) => {
                        const Icon = it.icon;
                        const on = it.to === "" ? sub === "/" : sub === it.to || sub.startsWith(it.to + "/");
                        return (
                          <Link key={it.to} to={`/p/${caseId}${it.to}`} className={`rail-item ${on ? "on" : ""}`} onClick={close}>
                            <Icon size={15} />
                            <span className="truncate">{it.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </nav>
              </>
            )}
          </aside>
        )}
        {mobile && <div className="rail-scrim" onClick={close} />}
        <main className="content">{children}</main>
      </div>

      {palette && <Palette onClose={() => setPalette(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

export function Bars() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden className="logo">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="currentColor" />
      <path d="M11 9v14M11 16.5 20 9M14.5 13.6 21 23" stroke="var(--logo-ink, #fff)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.5" cy="9.5" r="2.2" fill="var(--logo-dot, #f6e48a)" />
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
    ["Peta fakta", app.activeCase ? `/p/${app.activeCase.id}/pm` : "/dashboard"],
    ["Kalkulator pesangon", app.activeCase ? `/p/${app.activeCase.id}/pesangon` : "/dashboard"],
    ["Navigator pasca-PHK", app.activeCase ? `/p/${app.activeCase.id}/pasca-phk` : "/pasca-phk"],
    ["Draf & surat", app.activeCase ? `/p/${app.activeCase.id}/dw` : "/dashboard"],
    ["Korpus regulasi", "/korpus"],
    ["Arsitektur", "/arsitektur"],
    ["Cara pakai", "/docs"],
    ["Pengaturan", "/settings"],
    ["Akun & sinkron", "/akun"],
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
          <button key={label} className="rail-item" style={{ color: "hsl(var(--ink))" }} onClick={() => goto(to)}>
            <Command size={13} /> {label}
          </button>
        ))}
        {cases.map((c) => (
          <button key={c.id} className="rail-item" style={{ color: "hsl(var(--ink))" }} onClick={() => { app.setActiveCase(c.id); goto(`/p/${c.id}`); }}>
            <Scale size={13} /> {c.title}
          </button>
        ))}
        {regs.map((r) => (
          <button key={r.article.id} className="rail-item" style={{ color: "hsl(var(--ink))" }} onClick={() => goto(`/korpus?q=${encodeURIComponent(r.article.citation)}`)}>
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
          <span className="badge"><Database size={11} /> {CORPUS_META.articles} sumber lokal</span>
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
