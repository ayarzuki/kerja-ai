import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Bipartit, Case, Checklist, Mediasi, Pembuktian, PerjanjianBersama, Phi, ChatMsg, Doc, Draft, Lang, Settings, TimelineEvent } from "./types";
import { DEFAULT_SETTINGS } from "./ai";
import { load, save, uid } from "./db";
import type { WorkspaceData } from "./backup";
import { applyCaseBundle, caseLocalKeys, removeCase, type Known } from "./sync";
import type { SyncOutcome } from "./syncClient";

interface State {
  cases: Case[];
  docs: Doc[];
  chats: ChatMsg[];
  timeline: TimelineEvent[];
  drafts: Draft[];
  bipartit: Bipartit[];
  mediasi: Mediasi[];
  phi: Phi[];
  pembuktian: Pembuktian[];
  checklists: Checklist[];
  perjanjian: PerjanjianBersama[];
  /** Revisi dan sidik terakhir per perkara yang disinkronkan ke server. */
  sync: { known: Record<string, Known>; lastSyncAt: number | null };
  activeCaseId: string | null;
  settings: Settings;
  hydrated: boolean;
}

const EMPTY: State = {
  cases: [],
  docs: [],
  chats: [],
  timeline: [],
  drafts: [],
  bipartit: [],
  mediasi: [],
  phi: [],
  pembuktian: [],
  checklists: [],
  perjanjian: [],
  sync: { known: {}, lastSyncAt: null },
  activeCaseId: null,
  settings: DEFAULT_SETTINGS,
  hydrated: false,
};

const SAMPLE_CONTRACT = `PERJANJIAN KERJA WAKTU TERTENTU
Nomor: PKWT/HRD/2024/017

Para pihak:
1. PT Sinar Manufaktur Nusantara, berkedudukan di Bekasi ("Perusahaan").
2. Budi Santoso, ("Pekerja").

Pasal 1 — Jabatan
Pekerja diangkat sebagai Operator Produksi dan ditempatkan di pabrik Bekasi.

Pasal 2 — Jangka Waktu
Perjanjian ini berlaku untuk 12 (dua belas) bulan sejak 1 Maret 2024 sampai 28 Februari 2025, dan dapat diperpanjang.

Pasal 3 — Upah
Upah pokok Rp4.900.000 per bulan ditambah tunjangan tetap Rp350.000 per bulan. Upah dibayarkan paling lambat tanggal 25 setiap bulan.

Pasal 4 — Waktu Kerja
Waktu kerja 40 jam per minggu, Senin sampai Jumat, pukul 08.00–17.00 dengan istirahat satu jam.

Pasal 5 — Cuti
Pekerja berhak atas cuti tahunan 12 hari setelah 12 bulan bekerja terus-menerus.

Pasal 6 — Pemutusan
Pemutusan hubungan kerja dilakukan sesuai peraturan perundang-undangan yang berlaku.

Dibuat dan ditandatangani di Bekasi, 1 Maret 2024.`;

function seed(): State {
  const now = Date.now();
  const caseId = uid("case");
  const demo: Case = {
    id: caseId,
    title: "PHK Budi Santoso — PT Sinar Manufaktur",
    number: "PHI/12/2026/PN.BKS",
    forum: "phi",
    role: "pekerja",
    company: "PT Sinar Manufaktur Nusantara",
    worker: "Budi Santoso",
    position: "Operator Produksi",
    status: "aktif",
    summary:
      "Pekerja PKWT 12 bulan tidak diperpanjang, tetapi tetap bekerja 7 bulan setelahnya. Perusahaan menyebutnya 'berakhir kontrak'. Ada indikasi PKWT berubah menjadi PKWTT dan PHK tanpa pesangon.",
    createdAt: now - 86400000 * 6,
    updatedAt: now - 3600000 * 5,
  };
  const docId = uid("doc");
  const pages = SAMPLE_CONTRACT.split(/\n(?=Pasal )/).map((t, i) => ({ n: i + 1, text: t.trim() }));
  const doc: Doc = {
    id: docId,
    caseId,
    name: "PKWT_Budi_Santoso.pdf",
    kind: "Perjanjian Kerja",
    size: 48211,
    pages,
    text: SAMPLE_CONTRACT,
    createdAt: now - 86400000 * 6,
  };
  return {
    ...EMPTY,
    hydrated: true,
    cases: [demo],
    docs: [doc],
    activeCaseId: caseId,
    timeline: [
      { id: uid("ev"), caseId, date: "2024-03-01", title: "PKWT ditandatangani", detail: "PKWT 12 bulan, upah pokok Rp4.900.000 + tunjangan tetap Rp350.000.", source: "PKWT hal. 1", weight: "kunci" },
      { id: uid("ev"), caseId, date: "2025-02-28", title: "Masa PKWT berakhir", detail: "Pekerja tetap dijadwalkan bekerja; tidak ada pemberitahuan tertulis berakhirnya kontrak.", source: "Keterangan pekerja", weight: "kunci" },
      { id: uid("ev"), caseId, date: "2025-10-03", title: "Pekerja dilarang masuk", detail: "Akses pabrik dicabut; upah Oktober tidak dibayar penuh.", source: "Keterangan pekerja", weight: "pendukung" },
    ],
    settings: { ...DEFAULT_SETTINGS, theme: "light", lang: "id" },
  };
}

interface Ctx extends State {
  toast: (msg: string, bad?: boolean) => void;
  setSettings: (p: Partial<Settings>) => void;
  setLang: (l: Lang) => void;
  toggleTheme: () => void;
  addCase: (c: Omit<Case, "id" | "createdAt" | "updatedAt">) => string;
  updateCase: (id: string, p: Partial<Case>) => void;
  deleteCase: (id: string) => void;
  setActiveCase: (id: string | null) => void;
  addDoc: (d: Omit<Doc, "id" | "createdAt">) => string;
  deleteDoc: (id: string) => void;
  addChat: (m: Omit<ChatMsg, "id" | "createdAt">) => string;
  clearChat: (caseId: string) => void;
  addTimeline: (e: Omit<TimelineEvent, "id">) => void;
  removeTimeline: (id: string) => void;
  addDraft: (d: Omit<Draft, "id" | "createdAt">) => string;
  updateDraft: (id: string, body: string) => void;
  deleteDraft: (id: string) => void;
  saveBipartit: (b: Omit<Bipartit, "updatedAt">) => void;
  saveMediasi: (m: Omit<Mediasi, "updatedAt">) => void;
  savePhi: (p: Omit<Phi, "updatedAt">) => void;
  savePembuktian: (p: Omit<Pembuktian, "updatedAt">) => void;
  saveChecklist: (c: Omit<Checklist, "updatedAt">) => void;
  savePerjanjian: (p: Omit<PerjanjianBersama, "updatedAt">) => void;
  replaceWorkspace: (w: WorkspaceData) => void;
  applySync: (o: SyncOutcome) => void;
  forgetSync: () => void;
  reset: () => void;
  activeCase: Case | null;
  caseDocs: Doc[];
  caseChats: ChatMsg[];
  caseTimeline: TimelineEvent[];
  caseDrafts: Draft[];
  caseBipartit: Bipartit | null;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [toasts, setToasts] = useState<{ id: string; msg: string; bad?: boolean }[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      const saved = await load<State | null>("state", null);
      if (saved && saved.cases) {
        setState({ ...EMPTY, ...saved, settings: { ...DEFAULT_SETTINGS, ...saved.settings }, hydrated: true });
      } else {
        setState(seed());
      }
      loaded.current = true;
    })();
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => save("state", state), 350);
    // Mirror only the settings for the boot script in index.html (theme/lang
    // must apply before first paint; the full state stays in IndexedDB).
    try {
      localStorage.setItem("kerja-ai/v1/state", JSON.stringify({ settings: state.settings }));
    } catch {
      /* private mode */
    }
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(state.settings.theme);
    root.lang = state.settings.lang;
  }, [state.settings.theme, state.settings.lang]);

  const toast = useCallback((msg: string, bad = false) => {
    const id = uid("t");
    setToasts((t) => [...t, { id, msg, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const api = useMemo<Ctx>(() => {
    const patch = (p: Partial<State>) => setState((s) => ({ ...s, ...p }));
    return {
      ...state,
      toast,
      activeCase: state.cases.find((c) => c.id === state.activeCaseId) ?? null,
      caseDocs: state.docs.filter((d) => d.caseId === state.activeCaseId),
      caseChats: state.chats.filter((m) => m.caseId === state.activeCaseId),
      caseTimeline: state.timeline.filter((e) => e.caseId === state.activeCaseId).sort((a, b) => a.date.localeCompare(b.date)),
      caseDrafts: state.drafts.filter((d) => d.caseId === state.activeCaseId),
      caseBipartit: state.bipartit.find((b) => b.caseId === state.activeCaseId) ?? null,
      setSettings: (p) => setState((s) => ({ ...s, settings: { ...s.settings, ...p } })),
      setLang: (l) => setState((s) => ({ ...s, settings: { ...s.settings, lang: l } })),
      toggleTheme: () => setState((s) => ({ ...s, settings: { ...s.settings, theme: s.settings.theme === "dark" ? "light" : "dark" } })),
      addCase: (c) => {
        const id = uid("case");
        const now = Date.now();
        setState((s) => ({ ...s, cases: [{ ...c, id, createdAt: now, updatedAt: now }, ...s.cases], activeCaseId: id }));
        return id;
      },
      updateCase: (id, p) =>
        setState((s) => ({ ...s, cases: s.cases.map((c) => (c.id === id ? { ...c, ...p, updatedAt: Date.now() } : c)) })),
      deleteCase: (id) =>
        setState((s) => ({
          ...s,
          cases: s.cases.filter((c) => c.id !== id),
          docs: s.docs.filter((d) => d.caseId !== id),
          chats: s.chats.filter((m) => m.caseId !== id),
          timeline: s.timeline.filter((e) => e.caseId !== id),
          drafts: s.drafts.filter((d) => d.caseId !== id),
          bipartit: s.bipartit.filter((b) => b.caseId !== id),
          mediasi: s.mediasi.filter((m) => m.caseId !== id),
          phi: s.phi.filter((p) => p.caseId !== id),
          pembuktian: s.pembuktian.filter((p) => p.caseId !== id),
          checklists: s.checklists.filter((c) => c.caseId !== id),
          perjanjian: s.perjanjian.filter((p) => p.caseId !== id),
          activeCaseId: s.activeCaseId === id ? null : s.activeCaseId,
        })),
      setActiveCase: (id) => patch({ activeCaseId: id }),
      addDoc: (d) => {
        const id = uid("doc");
        setState((s) => ({ ...s, docs: [{ ...d, id, createdAt: Date.now() }, ...s.docs] }));
        return id;
      },
      deleteDoc: (id) => setState((s) => ({ ...s, docs: s.docs.filter((d) => d.id !== id) })),
      addChat: (m) => {
        const id = uid("m");
        setState((s) => ({ ...s, chats: [...s.chats, { ...m, id, createdAt: Date.now() }] }));
        return id;
      },
      clearChat: (caseId) => setState((s) => ({ ...s, chats: s.chats.filter((m) => m.caseId !== caseId) })),
      addTimeline: (e) => setState((s) => ({ ...s, timeline: [...s.timeline, { ...e, id: uid("ev") }] })),
      removeTimeline: (id) => setState((s) => ({ ...s, timeline: s.timeline.filter((e) => e.id !== id) })),
      addDraft: (d) => {
        const id = uid("draft");
        setState((s) => ({ ...s, drafts: [{ ...d, id, createdAt: Date.now() }, ...s.drafts] }));
        return id;
      },
      updateDraft: (id, body) => setState((s) => ({ ...s, drafts: s.drafts.map((d) => (d.id === id ? { ...d, body } : d)) })),
      deleteDraft: (id) => setState((s) => ({ ...s, drafts: s.drafts.filter((d) => d.id !== id) })),
      saveBipartit: (b) =>
        setState((s) => ({
          ...s,
          bipartit: [...s.bipartit.filter((x) => x.caseId !== b.caseId), { ...b, updatedAt: Date.now() }],
        })),
      saveMediasi: (m) =>
        setState((s) => ({
          ...s,
          mediasi: [...s.mediasi.filter((x) => x.caseId !== m.caseId), { ...m, updatedAt: Date.now() }],
        })),
      savePhi: (p) =>
        setState((s) => ({
          ...s,
          phi: [...s.phi.filter((x) => x.caseId !== p.caseId), { ...p, updatedAt: Date.now() }],
        })),
      savePembuktian: (p) =>
        setState((s) => ({
          ...s,
          pembuktian: [...s.pembuktian.filter((x) => x.caseId !== p.caseId), { ...p, updatedAt: Date.now() }],
        })),
      saveChecklist: (c) =>
        setState((s) => ({
          ...s,
          checklists: [...s.checklists.filter((x) => x.caseId !== c.caseId), { ...c, updatedAt: Date.now() }],
        })),
      savePerjanjian: (p) =>
        setState((s) => ({
          ...s,
          perjanjian: [...s.perjanjian.filter((x) => x.caseId !== p.caseId), { ...p, updatedAt: Date.now() }],
        })),
      replaceWorkspace: (w) => setState((s) => ({ ...EMPTY, ...w, sync: s.sync, settings: { ...DEFAULT_SETTINGS, ...w.settings }, hydrated: true })),
      applySync: (o) => {
        // Data modul di localStorage ikut dipasang; baris state dipasang lewat updater
        // supaya perubahan yang dibuat selama sinkron tidak hilang.
        try {
          for (const b of o.pulled) {
            for (const k of caseLocalKeys(b.case.id, b.rows.docs.map((d) => d.id))) if (!(k in b.local)) localStorage.removeItem(k);
            for (const [k, v] of Object.entries(b.local)) if (k.startsWith("kerja/")) localStorage.setItem(k, v);
          }
        } catch {
          /* penyimpanan penuh: state tetap dipasang */
        }
        setState((s) => {
          let w = s as unknown as WorkspaceData;
          for (const b of o.pulled) w = applyCaseBundle(w, b);
          for (const id of o.removed) w = removeCase(w, id);
          const next = { ...s, ...w, sync: { known: o.known, lastSyncAt: Date.now() } } as State;
          if (!next.activeCaseId && next.cases.length) next.activeCaseId = next.cases[0].id;
          return next;
        });
      },
      forgetSync: () => setState((s) => ({ ...s, sync: { known: {}, lastSyncAt: null } })),
      reset: () => {
        setState(seed());
        toast("Data lokal direset ke perkara demo.");
      },
    };
  }, [state, toast]);

  return (
    <AppCtx.Provider value={api}>
      {children}
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.bad ? "bad" : ""}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}
