import { Link } from "../lib/router";
import { Scale, ArrowRight, ShieldCheck, Code2 } from "lucide-react";
import { Bars } from "../components/Shell";

export function Login() {
  return (
    <div className="marketing" style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24 }}>
      <div className="card" style={{ width: "min(420px, 100%)", background: "hsl(var(--card))", color: "hsl(var(--ink))", padding: 26 }}>
        <Link to="/" className="brand"><Bars /> <span>kerja<b>.ai</b></span></Link>
        <h2 style={{ fontSize: 22, marginTop: 16 }}>Masuk ke ruang kerja</h2>
        <p className="sm muted" style={{ marginTop: 6 }}>
          Kerja AI tidak perlu akun. Tombol di bawah membuka ruang kerja lokal di browser ini.
        </p>
        <Link to="/dashboard" className="btn primary block lg" style={{ marginTop: 16 }}>Buka ruang kerja <ArrowRight size={15} /></Link>
        <div className="row" style={{ gap: 6, marginTop: 14 }}>
          <span className="badge"><ShieldCheck size={11} /> tanpa akun</span>
          <span className="badge"><Code2 size={11} /> MIT</span>
        </div>
        <p className="xs dim" style={{ marginTop: 14 }}>
          Ingin membuka perkara yang sama di perangkat lain? Masuk dengan email di <Link to="/akun">Akun & sinkron</Link> (opsional).
        </p>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <Legal
      title="Ketentuan penggunaan"
      intro="Kerja AI adalah perangkat lunak sumber terbuka untuk riset dan produktivitas hukum ketenagakerjaan. Dengan memakainya, Anda setuju pada ketentuan berikut."
      sections={[
        ["Bukan nasihat hukum", "Keluaran aplikasi, termasuk jawaban model, ringkasan, perhitungan, dan draf, bukan pendapat hukum dan tidak menciptakan hubungan advokat–klien. Keputusan hukum sepenuhnya milik Anda."],
        ["Akurasi", "Teks peraturan dapat mengandung artefak pemrosesan. Angka dan pasal wajib diverifikasi terhadap salinan resmi sebelum digunakan di pengadilan atau dokumen resmi."],
        ["Tanggung jawab pengguna", "Anda bertanggung jawab atas data yang Anda unggah, kepatuhan terhadap kerahasiaan klien, dan penggunaan kunci API pihak ketiga sesuai ketentuan provider."],
        ["Lisensi", "Kode dilisensikan MIT. Teks peraturan adalah dokumen publik sesuai peraturan perundang-undangan Indonesia; atribusi sumber tetap dicantumkan."],
        ["Tanpa jaminan", "Perangkat lunak disediakan apa adanya, tanpa jaminan apa pun, termasuk kelayakan untuk tujuan tertentu."],
      ]}
    />
  );
}

export function Privacy() {
  return (
    <Legal
      title="Kebijakan privasi"
      intro="Kerja AI dirancang local-first: sebanyak mungkin diproses di perangkat Anda."
      sections={[
        ["Yang tersimpan di perangkat", "Perkara, dokumen, teks hasil ekstraksi, percakapan, kronologi, draf, dan pengaturan disimpan di IndexedDB/localStorage browser Anda. Tidak ada sinkronisasi otomatis."],
        ["Akun dan sinkron (opsional)", "Bila Anda membuat akun di Akun & sinkron, alamat email, hash kata sandi (bukan kata sandinya), dan salinan perkara yang Anda sinkronkan (termasuk teks dokumen, percakapan, dan draf) disimpan di server Kerja AI di Cloudflare. Sinkron hanya berjalan saat Anda menekan Sinkronkan. API key tidak pernah dikirim ke server. Cookie sesi hanya dipakai untuk menjaga Anda tetap masuk, bukan untuk pelacakan. Hapus akun menghapus email dan semua salinan di server."],
        ["Yang dikirim keluar", "Saat Anda meminta jawaban AI, potongan sumber yang relevan (bukan seluruh dokumen) dikirim ke provider model yang Anda pilih, memakai kunci Anda. Permintaan AI tidak melewati server Kerja AI."],
        ["Tanpa telemetri", "Tidak ada analytics, cookie pelacak, atau laporan penggunaan."],
        ["Kunci API", "Kunci disimpan di localStorage dan hanya dikirim ke base URL provider yang Anda tentukan. Gunakan kunci berbatas anggaran."],
        ["Penghapusan", "Hapus per perkara di Pengaturan perkara, atau reset seluruh data di Admin. Menghapus data browser juga menghapus semuanya."],
      ]}
    />
  );
}

function Legal({ title, intro, sections }: { title: string; intro: string; sections: [string, string][] }) {
  return (
    <div className="marketing light" style={{ minHeight: "100vh", background: "hsl(var(--bg))", color: "hsl(var(--ink))" }}>
      <nav className="mk-nav" style={{ color: "hsl(var(--ink))" }}>
        <Link to="/" className="brand"><Bars /> <span>kerja<b>.ai</b></span></Link>
        <div className="row" style={{ gap: 16, fontSize: 12.5 }}>
          <Link to="/ketentuan">Ketentuan</Link>
          <Link to="/privasi">Privasi</Link>
          <Link to="/docs">Docs</Link>
        </div>
      </nav>
      <div className="page narrow" style={{ paddingTop: 24 }}>
        <div className="row" style={{ gap: 8 }}><Scale size={16} style={{ color: "hsl(var(--gold))" }} /><span className="eyebrow">Legal</span></div>
        <h1 style={{ fontSize: 34, margin: "8px 0 10px" }}>{title}</h1>
        <p className="sm muted" style={{ maxWidth: "70ch" }}>{intro}</p>
        <div className="stack-4" style={{ marginTop: 24 }}>
          {sections.map(([h, b]) => (
            <div key={h}>
              <h3 style={{ fontSize: 14.5, marginBottom: 5 }}>{h}</h3>
              <p className="sm muted" style={{ maxWidth: "78ch" }}>{b}</p>
            </div>
          ))}
        </div>
        <p className="xs dim" style={{ marginTop: 30 }}>Terakhir diperbarui: Desember 2026.</p>
      </div>
    </div>
  );
}
