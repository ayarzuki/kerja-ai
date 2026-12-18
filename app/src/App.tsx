import { lazy, Suspense, type ReactNode } from "react";
import { usePath, navigate } from "./lib/router";
import { Shell } from "./components/Shell";
import Landing from "./pages/Landing";

// Halaman selain landing dimuat saat dibuka, supaya unduhan awal lebih kecil.
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Korpus = lazy(() => import("./pages/Korpus"));
const Docs = lazy(() => import("./pages/Docs"));
const Architecture = lazy(() => import("./pages/Architecture"));
const Login = lazy(() => import("./pages/LegalLogin").then((m) => ({ default: m.Login })));
const Terms = lazy(() => import("./pages/LegalLogin").then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => import("./pages/LegalLogin").then((m) => ({ default: m.Privacy })));
const SettingsPage = lazy(() => import("./pages/SettingsAdmin").then((m) => ({ default: m.SettingsPage })));
const Admin = lazy(() => import("./pages/SettingsAdmin").then((m) => ({ default: m.Admin })));
const CaseOverview = lazy(() => import("./pages/case/Overview"));
const ChatPage = lazy(() => import("./pages/case/Chat"));
const Documents = lazy(() => import("./pages/case/Documents"));
const Understanding = lazy(() => import("./pages/case/Understanding"));
const Chronology = lazy(() => import("./pages/case/Chronology"));
const Analysis = lazy(() => import("./pages/case/Analysis"));
const SearchPage = lazy(() => import("./pages/case/SearchPage"));
const Pesangon = lazy(() => import("./pages/case/Pesangon"));
const Drafts = lazy(() => import("./pages/case/Drafts"));
const Arguments = lazy(() => import("./pages/case/Arguments"));
const BedahSaksi = lazy(() => import("./pages/case/BedahSaksi"));
const Members = lazy(() => import("./pages/case/Members"));
const CaseSettings = lazy(() => import("./pages/case/CaseSettings"));
const Soon = lazy(() => import("./pages/case/Soon"));
const Recordings = lazy(() => import("./pages/case/Recordings"));
const PascaPhk = lazy(() => import("./pages/PascaPhk"));
const Bipartit = lazy(() => import("./pages/case/Bipartit"));
const Mediasi = lazy(() => import("./pages/case/Mediasi"));
const Phi = lazy(() => import("./pages/case/Phi"));
const Bukti = lazy(() => import("./pages/case/Bukti"));
const Checklist = lazy(() => import("./pages/case/Checklist"));

function Loading() {
  return <div className="page narrow" aria-busy="true"><p className="sm dim">Memuat…</p></div>;
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>;
}

const SOON: Record<string, any> = {
  ba: {
    title: "Risalah & Perjanjian Bersama",
    eyebrow: "Dokumen keluar",
    blurb: "Risalah bipartit, risalah mediasi, dan Perjanjian Bersama yang siap ditandatangani dan didaftarkan.",
    planned: [
      "Templat risalah bipartit dan mediasi",
      "Perjanjian Bersama dengan rincian hak yang disepakati",
      "Isi otomatis dari data perkara dan kalkulator pesangon",
      "Panduan pendaftaran PB ke PHI",
    ],
    basis: "Perjanjian Bersama wajib didaftarkan di PHI pada PN wilayah para pihak (UU 2/2004 Pasal 7).",
    schema: [
      { field: "jenis", type: "enum", note: "risalah bipartit | risalah mediasi | PB" },
      { field: "pihak[]", type: "array", note: "Nama, jabatan, tanda tangan" },
      { field: "isi", type: "markdown", note: "Kesepakatan dan nominal" },
    ],
    href: { label: "Buka draf", to: "dw" },
  },
};

export default function App() {
  return <Lazy><Routes /></Lazy>;
}

function Routes() {
  const path = usePath();
  const clean = path.split("?")[0];

  if (clean === "/" || clean === "") return <Landing />;
  if (clean === "/login") return <Login />;
  if (clean === "/ketentuan" || clean === "/syarat-ketentuan" || clean === "/terms") return <Terms />;
  if (clean === "/privasi" || clean === "/kebijakan-privasi" || clean === "/privacy") return <Privacy />;
  if (clean === "/dashboard") return <Dashboard />;
  if (clean === "/korpus") return <Korpus />;
  if (clean === "/docs") return <Docs />;
  if (clean === "/arsitektur") return <Architecture />;
  if (clean === "/settings") return <SettingsPage />;
  if (clean === "/admin") return <Admin />;
  if (clean === "/pasca-phk" || clean === "/phk") return <Shell><Lazy><PascaPhk /></Lazy></Shell>;

  const caseId = clean.match(/^\/p\/([^/]+)/)?.[1];
  if (caseId) {
    const sub = clean.slice(`/p/${caseId}`.length) || "/";
    const page = (() => {
      // Alias rute lama yang dilepas dari navigasi v1.1 — jangan biarkan tautan lama 404.
      if (sub === "/su") return <Recordings />;
      if (sub === "/sm") return <BedahSaksi />;
      if (sub === "/t") return <Soon {...SOON.ba} />;
      if (sub === "/kd") return <Documents />;
      if (sub === "/") return <CaseOverview />;
      if (sub === "/c" || sub === "/c3") return <ChatPage />;
      if (sub === "/d" || sub.startsWith("/d/")) return <Documents />;
      if (sub === "/r" || sub.startsWith("/r/")) return <Recordings />;
      if (sub === "/pm") return <Understanding />;
      if (sub === "/k") return <Chronology />;
      if (sub === "/da" || sub === "/an" || sub === "/sd") return <Analysis />;
      if (sub === "/pc") return <SearchPage />;
      if (sub === "/pesangon") return <Pesangon />;
      if (sub === "/pasca-phk") return <PascaPhk />;
      if (sub === "/dw") return <Drafts />;
      if (sub === "/ar") return <Arguments />;
      if (sub.startsWith("/bs")) return <BedahSaksi />;
      if (sub === "/bp") return <Bipartit />;
      if (sub === "/md") return <Mediasi />;
      if (sub === "/ps") return <Phi />;
      if (sub === "/bb") return <Bukti />;
      if (sub === "/pt") return <Checklist />;
      if (sub === "/a") return <Members />;
      if (sub === "/ph") return <CaseSettings />;
      const key = sub.split("/")[1] || "";
      const spec = SOON[key];
      if (spec) return <Soon {...spec} />;
      return <NotFound />;
    })();
    return <Shell><Lazy>{page}</Lazy></Shell>;
  }

  return <Landing />;
}

function NotFound() {
  return (
    <div className="page narrow">
      <div className="empty">
        <h3>Halaman tidak ditemukan</h3>
        <p className="sm dim">Tautan mungkin sudah berubah. Kembali ke dashboard atau landing.</p>
        <div className="row center" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn" onClick={() => navigate("/dashboard")}>Dashboard</button>
          <button className="btn primary" onClick={() => navigate("/")}>Landing</button>
        </div>
      </div>
    </div>
  );
}
