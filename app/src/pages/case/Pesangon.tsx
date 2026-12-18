import { useMemo, useState } from "react";
import { Calculator, Info, Scale, RotateCcw } from "lucide-react";

import { hitungPesangon, pesangonText, REASONS } from "../../lib/pesangon";
import { CopyButton, Field, Notice } from "../../components/ui";
import { Link } from "../../lib/router";

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export default function Pesangon() {

  const [f, setF] = useState({
    upahPokok: 4900000,
    tunjanganTetap: 350000,
    years: 1,
    months: 7,
    reasonId: "efisiensi-cegah",
    sisaCutiHari: 0,
    biayaPulang: 0,
    pakai15Persen: false,
    uangPisah: 0,
  });
  const r = useMemo(() => hitungPesangon(f), [f]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((v) => ({ ...v, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.type === "number" ? Number(e.target.value) : e.target.value }));

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">PP 35/2021 · Pasal 40–57</div>
          <h1>Kalkulator pesangon</h1>
          <p className="sub">Hitung UP, UPMK, penggantian hak, dan uang pisah. Semua rumus menyebut pasalnya; hasil bisa diekspor.</p>
        </div>
        <CopyButton text={pesangonText(f, r)} label="Salin rincian" />
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Input</span><Calculator size={14} className="dim" /></div>
          <div className="card-bd stack-3">
            <div className="grid-2">
              <Field label="Upah pokok / bulan"><input type="number" className="input" value={f.upahPokok} onChange={set("upahPokok")} /></Field>
              <Field label="Tunjangan tetap / bulan"><input type="number" className="input" value={f.tunjanganTetap} onChange={set("tunjanganTetap")} /></Field>
              <Field label="Masa kerja (tahun)"><input type="number" min={0} className="input" value={f.years} onChange={set("years")} /></Field>
              <Field label="Tambahan bulan"><input type="number" min={0} max={11} className="input" value={f.months} onChange={set("months")} /></Field>
            </div>
            <Field label="Alasan PHK" hint="Matriks multiplier mengikuti Pasal 41–57 PP 35/2021.">
              <select className="select" value={f.reasonId} onChange={set("reasonId")}>
                {REASONS.map((x) => <option key={x.id} value={x.id}>{x.label} — Pasal {x.pasal}</option>)}
              </select>
            </Field>
            <div className="grid-2">
              <Field label="Sisa cuti (hari)"><input type="number" min={0} className="input" value={f.sisaCutiHari} onChange={set("sisaCutiHari")} /></Field>
              <Field label="Biaya pulang"><input type="number" min={0} className="input" value={f.biayaPulang} onChange={set("biayaPulang")} /></Field>
            </div>
            {r.reason.pisah && (
              <Field label="Uang pisah (menurut PK/PP/PKB)" hint="Tidak ada angka baku di PP; isi sesuai perjanjian.">
                <input type="number" min={0} className="input" value={f.uangPisah} onChange={set("uangPisah")} />
              </Field>
            )}
            <label className="check">
              <input type="checkbox" checked={f.pakai15Persen} onChange={set("pakai15Persen")} />
              Tambahkan 15% perumahan & pengobatan (aturan lama; hanya bila diatur PK, PP, atau PKB)
            </label>
            <Notice kind="info">
              Upah = pokok + tunjangan tetap. Tunjangan tidak tetap (kehadiran, lembur) tidak masuk dasar pesangon.
            </Notice>
            <button className="btn sm" onClick={() => setF({ upahPokok: 0, tunjanganTetap: 0, years: 0, months: 0, reasonId: "efisiensi-cegah", sisaCutiHari: 0, biayaPulang: 0, pakai15Persen: false, uangPisah: 0 })}>
              <RotateCcw size={13} /> Kosongkan
            </button>
          </div>
        </div>

        <div className="stack-4">
          <div className="card" style={{ borderColor: "hsl(var(--gold)/.4)" }}>
            <div className="card-bd">
              <div className="eyebrow">Total estimasi</div>
              <div className="serif" style={{ fontSize: 38, margin: "4px 0 2px", color: "hsl(var(--gold))" }}>{rp(r.total)}</div>
              <div className="sm muted">{r.reason.label} · Pasal {r.reason.pasal}</div>
              <div className="grid-3" style={{ marginTop: 14 }}>
                <div><div className="xs dim">UP</div><div className="sm mono">{rp(r.up)}</div></div>
                <div><div className="xs dim">UPMK</div><div className="sm mono">{rp(r.upmk)}</div></div>
                <div><div className="xs dim">Hak lain</div><div className="sm mono">{rp(r.total - r.up - r.upmk)}</div></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Rincian</span><Scale size={13} className="dim" /></div>
            <table className="table">
              <thead><tr><th>Komponen</th><th className="num">Nilai</th></tr></thead>
              <tbody>
                {r.lines.map((l) => (
                  <tr key={l.label}>
                    <td>
                      <div style={{ fontSize: 12.5, fontWeight: 500 }}>{l.label}</div>
                      <div className="xs dim">{l.detail}</div>
                      <div className="xs" style={{ color: "hsl(var(--gold))" }}>{l.pasal}</div>
                    </td>
                    <td className="num mono">{rp(l.amount)}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ fontWeight: 600 }}>Total</td>
                  <td className="num mono" style={{ fontWeight: 600 }}>{rp(r.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="card pad stack-2">
            {r.warnings.map((w) => (
              <div key={w} className="row" style={{ alignItems: "flex-start", gap: 7 }}>
                <Info size={12} className="dim" style={{ marginTop: 3, flex: "none" }} />
                <span className="xs muted">{w}</span>
              </div>
            ))}
            <Link to="/korpus?q=PP%2035%2F2021%20Pasal%2040" className="xs gold">Buka Pasal 40 dan tabel lengkap →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
