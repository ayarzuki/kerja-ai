import { Construction, Sparkles, ArrowRight, Check } from "lucide-react";
import { Link } from "../../lib/router";

export interface SoonSpec {
  title: string;
  eyebrow: string;
  blurb: string;
  planned: string[];
  basis: string;
  schema?: { field: string; type: string; note: string }[];
  href?: { label: string; to: string };
}

export default function Soon(spec: SoonSpec) {
  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">{spec.eyebrow}</div>
          <h1>{spec.title}</h1>
          <p className="sub">{spec.blurb}</p>
        </div>
        <span className="badge warn"><Construction size={11} /> kerangka v1</span>
      </div>

      <div className="ph-note" style={{ marginBottom: 16 }}>
        <strong>Status jujur:</strong> halaman ini sengaja disiapkan dengan struktur data dan alur yang benar, tetapi pemrosesan beratnya (audio, diarization,
        voiceprint, OCR) belum diaktifkan di v1 open-source. Tidak ada tombol palsu yang berpura-pura bekerja.
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Yang akan diisi</span></div>
          <div className="card-bd stack-3">
            {spec.planned.map((p) => (
              <div key={p} className="row" style={{ alignItems: "flex-start", gap: 8 }}>
                <Check size={13} style={{ color: "hsl(var(--gold))", marginTop: 3, flex: "none" }} />
                <span className="sm">{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-hd"><span className="eyebrow">Dasar & rujukan</span></div>
          <div className="card-bd stack-3">
            <p className="sm muted">{spec.basis}</p>
            {spec.href && <Link to={spec.href.to} className="btn sm" style={{ alignSelf: "flex-start" }}>{spec.href.label} <ArrowRight size={12} /></Link>}
            <div className="row" style={{ gap: 6, marginTop: 4 }}>
              <span className="badge">local-first</span>
              <span className="badge">tanpa server</span>
              <span className="badge gold">BYO key</span>
            </div>
          </div>
        </div>
      </div>

      {spec.schema && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-hd"><span className="eyebrow">Struktur data yang sudah disiapkan</span><Sparkles size={13} className="dim" /></div>
          <table className="table">
            <thead><tr><th>Field</th><th>Tipe</th><th>Catatan</th></tr></thead>
            <tbody>
              {spec.schema.map((s) => (
                <tr key={s.field}><td className="mono">{s.field}</td><td><span className="badge">{s.type}</span></td><td className="muted">{s.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card pad" style={{ marginTop: 16 }}>
        <div className="sm muted">
          Ingin membantu mengimplementasikan halaman ini? Repo terbuka (MIT). Titik integrasi ada di <code>src/pages/case/Soon.tsx</code> dan model data di{" "}
          <code>src/lib/types.ts</code>. Untuk transkripsi, gunakan Whisper lokal atau API pilihan Anda — kunci tetap di browser.
        </div>
      </div>
    </div>
  );
}
