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

function Loading() {
  return <div className="page narrow" aria-busy="true"><p className="sm dim">Memuat…</p></div>;
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>;
}

const SOON: Record<string, any> = {
  bp: {
    title: "Bipartit",
    eyebrow: "Penyelesaian · tahap 1",
    blurb: "Catat setiap perundingan bipartit, siapa hadir, apa yang disepakati, dan kapan batas 30 hari kerjanya habis.",
    planned: [
      "Log perundingan per pertemuan: tanggal, peserta, usulan tiap pihak",
      "Hitung mundur batas 30 hari kerja sejak perundingan pertama",
      "Risalah perundingan siap tanda tangan (syarat pencatatan ke Disnaker)",
      "Status: sepakat → Perjanjian Bersama, gagal → lanjut mediasi",
    ],
    basis: "UU 2/2004 Pasal 3–7: bipartit wajib didahulukan, paling lama 30 hari kerja; hasil sepakat dibuat Perjanjian Bersama dan didaftarkan ke PHI.",
    schema: [
      { field: "pertemuan[]", type: "array", note: "Tanggal, tempat, peserta, ringkasan" },
      { field: "usulan", type: "object", note: "Posisi pekerja vs pengusaha" },
      { field: "hasil", type: "enum", note: "sepakat | gagal | ditolak berunding" },
    ],
    href: { label: "Buat undangan bipartit", to: "dw" },
  },
  md: {
    title: "Mediasi Disnaker",
    eyebrow: "Penyelesaian · tahap 2",
    blurb: "Siapkan pencatatan perselisihan, ikuti sidang mediasi, dan tanggapi anjuran mediator tepat waktu.",
    planned: [
      "Formulir pencatatan perselisihan ke Disnaker + lampiran risalah bipartit",
      "Jadwal sidang mediasi dan catatan per pertemuan",
      "Anjuran tertulis mediator dan batas jawaban 10 hari kerja",
      "Pilihan lanjut: Perjanjian Bersama atau gugatan PHI",
    ],
    basis: "UU 2/2004 Pasal 8–16: mediator menyelesaikan tugas paling lama 30 hari kerja; para pihak menjawab anjuran paling lama 10 hari kerja.",
    schema: [
      { field: "pencatatan", type: "object", note: "Tanggal, instansi, nomor" },
      { field: "sidang[]", type: "array", note: "Tanggal + catatan" },
      { field: "anjuran", type: "object", note: "Isi, tanggal terima, jawaban" },
    ],
    href: { label: "Lihat kronologi", to: "k" },
  },
  ps: {
    title: "Sidang PHI",
    eyebrow: "Penyelesaian · tahap 3",
    blurb: "Agenda sidang Pengadilan Hubungan Industrial, majelis, dan hasil per sesi.",
    planned: [
      "Daftar sidang: tanggal, agenda (gugatan, jawaban, replik, duplik, bukti, saksi, putusan)",
      "Peserta per sidang: majelis, panitera, kuasa para pihak",
      "Catatan hasil dan tindak lanjut",
      "Tautan ke rekaman dan transkrip",
    ],
    basis: "Hukum acara PHI mengikuti UU 2/2004 dan hukum acara perdata; putusan PHI paling lama 50 hari kerja sejak sidang pertama (Pasal 103).",
    schema: [
      { field: "sidangId", type: "string", note: "ID sesi" },
      { field: "tanggal / agenda", type: "date / string", note: "Tahap acara" },
      { field: "catatan", type: "markdown", note: "Hasil dan tindak lanjut" },
    ],
    href: { label: "Lihat rekaman", to: "r" },
  },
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
  bb: {
    title: "Bukti",
    eyebrow: "Pembuktian",
    blurb: "Daftar bukti dengan keterkaitan ke klaim dan pasal.",
    planned: [
      "Katalog bukti (P-1, P-2, …) dengan jenis dan asal",
      "Matriks bukti × hak yang dituntut (upah, pesangon, status PKWTT)",
      "Penanda bukti yang masih kurang: slip gaji, absensi, PKWT",
      "Ekspor daftar bukti untuk persidangan",
    ],
    basis: "Penilaian bukti di PHI mengikuti hukum acara perdata.",
    schema: [
      { field: "kode", type: "string", note: "P-1, T-1, dst." },
      { field: "klaim[]", type: "array", note: "Hak yang didukung" },
      { field: "status", type: "enum", note: "ada | perlu salinan | sengketa" },
    ],
    href: { label: "Lihat analisis", to: "da" },
  },
  pt: {
    title: "Checklist",
    eyebrow: "Kesiapan",
    blurb: "Daftar periksa berkas dan langkah per tahap penyelesaian perselisihan.",
    planned: [
      "Checklist per tahap: PHK, bipartit, mediasi, gugatan, pembuktian, putusan",
      "Penanda dokumen wajib yang belum ada",
      "Tenggat dan penanggung jawab",
      "Ekspor checklist ke PDF",
    ],
    basis: "Urutan bipartit → mediasi/konsiliasi/arbitrase → PHI mengikuti UU 2/2004.",
    schema: [
      { field: "tahap", type: "enum", note: "phk | bipartit | mediasi | phi" },
      { field: "item", type: "string", note: "Syarat/dokumen" },
      { field: "status", type: "enum", note: "belum | proses | selesai" },
    ],
    href: { label: "Buka kronologi", to: "k" },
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
