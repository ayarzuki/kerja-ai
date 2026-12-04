import { usePath, navigate } from "./lib/router";
import { Shell } from "./components/Shell";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Korpus from "./pages/Korpus";
import Docs from "./pages/Docs";
import Architecture from "./pages/Architecture";
import { Login, Privacy, Terms } from "./pages/LegalLogin";
import { Admin, SettingsPage } from "./pages/SettingsAdmin";
import CaseOverview from "./pages/case/Overview";
import ChatPage from "./pages/case/Chat";
import Documents from "./pages/case/Documents";
import Understanding from "./pages/case/Understanding";
import Chronology from "./pages/case/Chronology";
import Analysis from "./pages/case/Analysis";
import SearchPage from "./pages/case/SearchPage";
import Pesangon from "./pages/case/Pesangon";
import Drafts from "./pages/case/Drafts";
import Arguments from "./pages/case/Arguments";
import BedahSaksi from "./pages/case/BedahSaksi";
import Members from "./pages/case/Members";
import CaseSettings from "./pages/case/CaseSettings";
import Soon from "./pages/case/Soon";

const SOON: Record<string, any> = {
  ps: {
    title: "Sidang",
    eyebrow: "Persidangan",
    blurb: "Agenda sidang, peserta, dan hasil per sesi.",
    planned: [
      "Daftar sidang dengan tanggal, agenda, dan majelis",
      "Peserta per sidang (hakim, PP, kuasa hukum, saksi)",
      "Catatan hasil sidang dan tindak lanjut",
      "Tautan ke rekaman dan transkrip per sesi",
    ],
    basis: "Untuk PHI, agenda mengikuti HIR/RBG dan praktik Pengadilan Hubungan Industrial. Struktur ini juga dipakai perkara bipartit/mediasi.",
    schema: [
      { field: "sidangId", type: "string", note: "ID sesi, unik per perkara" },
      { field: "tanggal / agenda", type: "date / string", note: "Agenda: jawaban, bukti, saksi, putusan" },
      { field: "peserta[]", type: "array", note: "Peran + nama + organisasi" },
      { field: "catatan", type: "markdown", note: "Hasil dan tindak lanjut" },
    ],
    href: { label: "Lihat rekaman", to: "r" },
  },
  r: {
    title: "Rekaman sidang",
    eyebrow: "Audio",
    blurb: "Transkripsi, pencarian fonetik, dan klip momen penting.",
    planned: [
      "Unggah audio/video sidang; transkripsi dengan Whisper lokal atau API pilihan",
      "Penanda waktu per segmen dan pencarian frasa",
      "Klip yang bisa diunduh untuk kutipan",
      "Deteksi pembicara (butuh diarization)",
    ],
    basis: "Transkripsi bukan alat bukti resmi. Risalah sidang tetap mengacu pada berita acara pengadilan.",
    schema: [
      { field: "mediaId", type: "string", note: "File audio/video di IndexedDB" },
      { field: "segments[]", type: "array", note: "start, end, speaker, text" },
      { field: "speakerMap", type: "object", note: "Label speaker → nama/peran" },
    ],
    href: { label: "Lihat voiceprint", to: "su" },
  },
  su: {
    title: "Suara & voiceprint",
    eyebrow: "Identifikasi pembicara",
    blurb: "Kenali siapa berbicara dari sidik suara, lalu koreksi manual.",
    planned: [
      "Pendaftaran sampel suara per orang",
      "Pencocokan voiceprint dengan ambang keyakinan",
      "Antrean verifikasi manual untuk hasil ambigu",
      "Penghapusan sampel suara sesuai permintaan",
    ],
    basis: "Voiceprint adalah data biometrik. Di v1 tidak ada pemrosesan biometrik; bila diaktifkan, perlu dasar hukum dan persetujuan.",
    schema: [
      { field: "personId", type: "string", note: "Orang yang dikenal" },
      { field: "samples[]", type: "array", note: "Klip referensi + kualitas" },
      { field: "match", type: "object", note: "skor, ambang, status verifikasi" },
    ],
    href: { label: "Kembali ke sidang", to: "ps" },
  },
  sm: {
    title: "Saksi meringankan",
    eyebrow: "Persidangan",
    blurb: "Kumpulkan keterangan yang menguatkan posisi klien.",
    planned: [
      "Daftar saksi meringankan dan pokok keterangannya",
      "Kaitkan ke pasal dan bukti",
      "Catatan kontradiksi dengan saksi lawan",
      "Komentar tim internal",
    ],
    basis: "Praktik pembuktian PHI mengikuti Pasal 56–58 UU 2/2004 dan hukum acara perdata.",
    schema: [
      { field: "saksiId", type: "string", note: "ID saksi" },
      { field: "pokok[]", type: "array", note: "Butir keterangan + sumber" },
      { field: "komentar[]", type: "array", note: "Catatan tim, tidak dibacakan" },
    ],
    href: { label: "Bedah saksi", to: "bs" },
  },
  ba: {
    title: "Berita acara",
    eyebrow: "Dokumen",
    blurb: "Berita acara sidang, bipartit, dan mediasi.",
    planned: [
      "Templat berita acara per jenis forum",
      "Isi otomatis dari data sidang dan peserta",
      "Tanda tangan/paraf dan lampiran",
      "Versi final terkunci",
    ],
    basis: "Berita acara bipartit adalah dokumen prasyarat mediasi (UU 2/2004 Pasal 3).",
    schema: [
      { field: "jenis", type: "enum", note: "sidang | bipartit | mediasi" },
      { field: "peserta[]", type: "array", note: "Nama, peran, tanda tangan" },
      { field: "isi", type: "markdown", note: "Hasil kesepakatan" },
    ],
    href: { label: "Buka draf", to: "dw" },
  },
  bb: {
    title: "Bukti",
    eyebrow: "Pembuktian",
    blurb: "Daftar bukti dengan keterkaitan ke klaim dan pasal.",
    planned: [
      "Katalog bukti (P-1, P-2, …) dengan jenis dan asal",
      "Matriks bukti × elemen yang dibuktikan",
      "Penanda bukti yang masih kurang",
      "Ekspor daftar bukti untuk persidangan",
    ],
    basis: "Beban pembuktian dan penilaian bukti mengikuti hukum acara perdata yang berlaku di PHI.",
    schema: [
      { field: "kode", type: "string", note: "P-1, T-1, dst." },
      { field: "elemen[]", type: "array", note: "Elemen hukum yang didukung" },
      { field: "status", type: "enum", note: "ada | perlu salinan | sengketa" },
    ],
    href: { label: "Celah bukti", to: "da" },
  },
  pt: {
    title: "Petunjuk & checklist",
    eyebrow: "Kesiapan",
    blurb: "Daftar periksa berkas dan langkah sebelum sidang berikutnya.",
    planned: [
      "Checklist per tahap: pra-litigasi, gugatan, jawaban, pembuktian, putusan",
      "Penanda dokumen wajib yang belum ada",
      "Tenggat dan penanggung jawab",
      "Ekspor checklist ke PDF",
    ],
    basis: "Alur acara PHI mengikuti UU 2/2004 dan HIR/RBG; checklist adalah alat kerja internal, bukan dokumen pengadilan.",
    schema: [
      { field: "tahap", type: "enum", note: "pra | gugatan | jawaban | bukti | putusan" },
      { field: "item", type: "string", note: "Syarat/dokumen" },
      { field: "status", type: "enum", note: "belum | proses | selesai" },
    ],
    href: { label: "Buka kronologi", to: "k" },
  },
  kd: {
    title: "Koreksi data",
    eyebrow: "Kualitas data",
    blurb: "Perbaiki hasil ekstraksi dokumen sebelum dipakai sebagai dasar analisis.",
    planned: [
      "Antrean halaman dengan keyakinan ekstraksi rendah",
      "Koreksi nama, tanggal, dan angka langsung di teks",
      "Riwayat perubahan per halaman",
      "Sinkron ulang fakta setelah koreksi",
    ],
    basis: "Sampah masuk, sampah keluar: analisis hukum hanya sebaik teks yang dikoreksi.",
    schema: [
      { field: "pageId", type: "string", note: "Dokumen + nomor halaman" },
      { field: "original / corrected", type: "text", note: "Teks sebelum/sesudah" },
      { field: "confidence", type: "number", note: "Skor ekstraksi 0–1" },
    ],
    href: { label: "Buka dokumen", to: "d" },
  },
  t: {
    title: "BAP",
    eyebrow: "Keterangan",
    blurb: "BAP saksi dan keterangan tertulis lainnya.",
    planned: [
      "Unggah BAP dan tandai bagian penting",
      "Kaitkan pernyataan ke kronologi dan bedah saksi",
      "Deteksi perbedaan antar-BAP",
      "Kutipan dengan nomor halaman",
    ],
    basis: "BAP bukan alat bukti langsung di PHI, tetapi berguna untuk uji konsistensi keterangan.",
    schema: [
      { field: "saksiId", type: "string", note: "Pemilik keterangan" },
      { field: "halaman[]", type: "array", note: "Teks per halaman + anotasi" },
      { field: "pernyataan[]", type: "array", note: "Kutipan + topik + status" },
    ],
    href: { label: "Bedah saksi", to: "bs" },
  },
};

export default function App() {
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

  const caseId = clean.match(/^\/p\/([^/]+)/)?.[1];
  if (caseId) {
    const sub = clean.slice(`/p/${caseId}`.length) || "/";
    const page = (() => {
      if (sub === "/") return <CaseOverview />;
      if (sub === "/c" || sub === "/c3") return <ChatPage />;
      if (sub === "/d" || sub.startsWith("/d/")) return <Documents />;
      if (sub === "/pm") return <Understanding />;
      if (sub === "/k") return <Chronology />;
      if (sub === "/da" || sub === "/an" || sub === "/sd") return <Analysis />;
      if (sub === "/pc") return <SearchPage />;
      if (sub === "/pesangon") return <Pesangon />;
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
    return <Shell>{page}</Shell>;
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
