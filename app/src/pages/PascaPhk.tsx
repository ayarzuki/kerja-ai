import { useState } from "react";
import {
  LifeBuoy, CalendarClock, Wallet, HeartPulse, ShieldCheck, Printer, RotateCcw, ExternalLink,
  CheckCircle2, XCircle, Landmark, Hourglass, FileCheck2, PenLine, ArrowRight,
} from "lucide-react";
import { CopyButton, Field, Notice, useLocal } from "../components/ui";
import { Link } from "../lib/router";
import { useApp } from "../lib/store";
import { REASONS } from "../lib/pesangon";
import {
  CHECKLIST, DEFAULT_INPUT, JKP_CAP, daysBetween, fmtDate, hitungPasca, pascaText, rp,
  type Milestone, type PascaInput, type RunwayResult,
} from "../lib/pascaphk";

const KIND_ICON = { deadline: Hourglass, money: Wallet, info: FileCheck2 } as const;

export default function PascaPhk() {
  const app = useApp();
  const [f, setF] = useLocal<PascaInput>("kerja-ai/v1/pasca-phk", DEFAULT_INPUT);
  const [done, setDone] = useLocal<Record<string, boolean>>("kerja-ai/v1/pasca-phk-check", {});
  const i = { ...DEFAULT_INPUT, ...f };
  const r = hitungPasca(i);

  const set = (k: keyof PascaInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const t = e.target as HTMLInputElement;
    const v = t.type === "checkbox" ? t.checked : t.type === "number" ? Number(t.value) : t.value;
    setF((old) => ({ ...DEFAULT_INPUT, ...old, [k]: v }));
  };

  const [today] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const next = r.timeline.find((m) => m.kind === "deadline" && m.date >= today);
  const nextDays = next ? daysBetween(today, next.date) : null;
  const caseBase = app.activeCase ? `/p/${app.activeCase.id}` : null;
  const checked = CHECKLIST.filter((c) => done[c.id]).length;

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Untuk pekerja yang terkena PHK</div>
          <h1>Navigator pasca-PHK</h1>
          <p className="sub">
            Satu layar untuk semua yang sering terlewat setelah PHK: uang JKP 60% upah selama 6 bulan, pencairan JHT,
            potongan pajak pesangon, BPJS Kesehatan gratis 6 bulan, tenggat yang menghanguskan hak, dan berapa lama dana Anda bertahan.
          </p>
        </div>
        <div className="row no-print" style={{ gap: 8 }}>
          <CopyButton text={pascaText(i, r, app.settings.lang)} label="Salin ringkasan" />
          <button className="btn sm" onClick={() => window.print()}><Printer size={13} /> Cetak</button>
        </div>
      </div>

      {/* ---------------------------------------------------------- headline */}
      <div className="grid-4 pp-stats" style={{ marginBottom: 18 }}>
        <Stat label="Total dana bersih" value={rp(r.totalNet)} hint="Pesangon + JKP + JHT setelah pajak" icon={Wallet} gold />
        <Stat
          label="Dana bertahan"
          value={r.runway.capped ? "≥ 24 bln" : `${r.runway.months} bln`}
          hint={i.pengeluaran > 0 ? `Dengan pengeluaran ${rp(i.pengeluaran)}/bulan` : "Isi pengeluaran bulanan"}
          icon={LifeBuoy}
          tone={r.runway.capped || r.runway.months >= 9 ? "ok" : r.runway.months >= 4 ? "warn" : "danger"}
        />
        <Stat label="JKP per bulan" value={r.jkp.eligible ? rp(r.jkp.monthly) : "—"} hint={r.jkp.eligible ? r.jkp.rule : "Belum memenuhi syarat"} icon={Landmark} />
        <Stat
          label="Tenggat terdekat"
          value={next ? (nextDays === 0 ? "Hari ini" : `${nextDays} hari`) : "—"}
          hint={next ? `${next.title} · ${fmtDate(next.date)}` : "Isi tanggal PHK"}
          icon={CalendarClock}
          tone={nextDays !== null && nextDays <= 14 ? "danger" : undefined}
        />
      </div>

      <div className="pp-grid">
        {/* ------------------------------------------------------- inputs */}
        <div className="stack-4 no-print">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">1 · PHK Anda</span></div>
            <div className="card-bd stack-3">
              <div className="grid-2">
                <Field label="Tanggal PHK berlaku"><input type="date" className="input" value={i.tanggalPhk} onChange={set("tanggalPhk")} /></Field>
                <Field label="Surat PHK diterima" hint="Untuk menghitung batas penolakan."><input type="date" className="input" value={i.tanggalSurat} onChange={set("tanggalSurat")} /></Field>
              </div>
              <Field label="Status hubungan kerja">
                <select className="select" value={i.status} onChange={set("status")}>
                  <option value="pkwtt">Karyawan tetap (PKWTT)</option>
                  <option value="pkwt-putus">Kontrak (PKWT) — diputus sebelum kontrak habis</option>
                  <option value="pkwt-habis">Kontrak (PKWT) — kontrak habis sesuai jadwal</option>
                </select>
              </Field>
              {i.status === "pkwtt" && (
                <Field label="Alasan PHK di surat">
                  <select className="select" value={i.reasonId} onChange={set("reasonId")}>
                    {REASONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                  </select>
                </Field>
              )}
              <div className="grid-2">
                <Field label="Masa kerja (tahun)"><input type="number" min={0} className="input" value={i.years} onChange={set("years")} /></Field>
                <Field label="+ bulan"><input type="number" min={0} max={11} className="input" value={i.months} onChange={set("months")} /></Field>
              </div>
              <label className="check"><input type="checkbox" checked={i.menolakPhk} onChange={set("menolakPhk")} /> Saya tidak setuju dengan PHK / nilai pesangonnya</label>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">2 · Upah & BPJS</span></div>
            <div className="card-bd stack-3">
              <div className="grid-2">
                <Field label="Upah pokok / bulan"><input type="number" min={0} className="input" value={i.upahPokok} onChange={set("upahPokok")} /></Field>
                <Field label="Tunjangan tetap / bulan"><input type="number" min={0} className="input" value={i.tunjanganTetap} onChange={set("tunjanganTetap")} /></Field>
              </div>
              <Field label="Upah yang dilaporkan ke BPJS" hint={`Kosongkan (0) bila sama. Cek di JMO. Dasar JKP dibatasi ${rp(JKP_CAP)}.`}>
                <input type="number" min={0} className="input" value={i.upahBpjs} onChange={set("upahBpjs")} />
              </Field>
              <div className="grid-2">
                <Field label="Bulan iuran (24 bln terakhir)"><input type="number" min={0} max={24} className="input" value={i.masaIur} onChange={set("masaIur")} /></Field>
                <Field label="Saldo JHT (lihat di JMO)"><input type="number" min={0} className="input" value={i.saldoJht} onChange={set("saldoJht")} /></Field>
              </div>
              {r.jkp.regime === "pp37-2021" && (
                <label className="check"><input type="checkbox" checked={i.iurBerturut} onChange={set("iurBerturut")} /> Iuran 6 bulan terakhir dibayar berturut-turut <span className="xs dim">(syarat PP 37/2021 untuk PHK sebelum 7 Feb 2025)</span></label>
              )}
              <label className="check"><input type="checkbox" checked={i.cacatTotal} onChange={set("cacatTotal")} /> Saya dinyatakan cacat total tetap</label>
              <label className="check"><input type="checkbox" checked={i.sudahBekerja} onChange={set("sudahBekerja")} /> Sudah dapat pekerjaan baru</label>
              <Field label="Nilai yang ditawarkan perusahaan (opsional)" hint="Diisi untuk membandingkan tawaran dengan hitungan aturan.">
                <input type="number" min={0} className="input" value={i.tawaranPerusahaan} onChange={set("tawaranPerusahaan")} />
              </Field>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">3 · Keuangan rumah tangga</span></div>
            <div className="card-bd stack-3">
              <div className="grid-2">
                <Field label="Tabungan / dana darurat"><input type="number" min={0} className="input" value={i.tabungan} onChange={set("tabungan")} /></Field>
                <Field label="Pengeluaran / bulan"><input type="number" min={0} className="input" value={i.pengeluaran} onChange={set("pengeluaran")} /></Field>
              </div>
              <Field label="Pemasukan lain / bulan" hint="Pasangan, freelance, sewa, dsb."><input type="number" min={0} className="input" value={i.pemasukanLain} onChange={set("pemasukanLain")} /></Field>
              <button className="btn sm" onClick={() => setF(DEFAULT_INPUT)}><RotateCcw size={13} /> Kembalikan contoh</button>
              <p className="xs dim">Semua angka disimpan di perangkat ini saja.</p>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------ results */}
        <div className="stack-4">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Tenggat & tanggal penting</span><CalendarClock size={14} className="dim" /></div>
            <div className="card-bd">
              {r.timeline.length === 0 ? <p className="sm dim">Isi tanggal PHK untuk melihat lini masa.</p> : <Timeline items={r.timeline} today={today} />}
              <p className="xs dim" style={{ marginTop: 10 }}>Hari kerja dihitung Senin–Jumat; libur nasional belum dikurangi — majukan sendiri beberapa hari.</p>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Hak finansial</span><Wallet size={14} className="dim" /></div>
            <table className="table">
              <thead><tr><th>Komponen</th><th className="num">Bruto</th><th className="num">Pajak</th><th className="num">Bersih</th></tr></thead>
              <tbody>
                <tr>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 12.5 }}>{i.status === "pkwtt" ? "Pesangon + UPMK" : "Uang kompensasi PKWT"}{i.tawaranPerusahaan > 0 && " (tawaran)"}</div>
                    <div className="xs gold">{r.statutoryBasis} · PPh: PP 68/2009 Pasal 4</div>
                  </td>
                  <td className="num mono">{rp(r.pesangonGross)}</td>
                  <td className="num mono">{rp(r.pesangonTax.tax)}</td>
                  <td className="num mono">{rp(r.pesangonNet)}</td>
                </tr>
                <tr>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 12.5 }}>JKP — uang tunai 6 bulan</div>
                    <div className="xs gold">{r.jkp.rule} · dasar {rp(r.jkp.upahDasar)}</div>
                  </td>
                  <td className="num mono">{rp(r.jkp.total)}</td>
                  <td className="num mono">{rp(0)}</td>
                  <td className="num mono">{rp(r.jkp.total)}</td>
                </tr>
                <tr>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 12.5 }}>JHT — dicairkan sekaligus</div>
                    <div className="xs gold">Permenaker 4/2022 · PPh: PP 68/2009 Pasal 5</div>
                  </td>
                  <td className="num mono">{rp(i.saldoJht)}</td>
                  <td className="num mono">{rp(r.jhtTax.tax)}</td>
                  <td className="num mono">{rp(r.jhtNet)}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Total</td>
                  <td className="num mono">{rp(r.pesangonGross + r.jkp.total + i.saldoJht)}</td>
                  <td className="num mono">{rp(r.pesangonTax.tax + r.jhtTax.tax)}</td>
                  <td className="num mono" style={{ fontWeight: 600, color: "hsl(var(--gold))" }}>{rp(r.totalNet)}</td>
                </tr>
              </tbody>
            </table>
            <div className="card-bd stack-2" style={{ paddingTop: 12 }}>
              {r.offerGap !== null && (
                <Notice kind={r.offerGap < 0 ? "danger" : "info"}>
                  {r.offerGap < 0
                    ? <>Tawaran perusahaan <b>{rp(-r.offerGap)} lebih rendah</b> dari hitungan aturan ({rp(r.statutory)}). Anda berhak menolak dan meminta perundingan bipartit.</>
                    : <>Tawaran perusahaan {rp(r.offerGap)} di atas hitungan minimal aturan ({rp(r.statutory)}).</>}
                </Notice>
              )}
              {i.status === "pkwt-putus" && (
                <Notice kind="warn">Kontrak diputus sebelum waktunya: pihak yang mengakhiri wajib membayar ganti rugi sebesar upah sampai kontrak seharusnya berakhir (UU 13/2003 Pasal 62). Ganti rugi itu <b>belum dihitung</b> di total di atas — tambahkan sendiri sesuai sisa bulan kontrak.</Notice>
              )}
              {i.status !== "pkwtt" && (
                <Notice kind="info">
                  Pajak atas uang kompensasi PKWT diperlakukan sebagai pesangon di sini — <b>estimasi</b>. Praktik pemotongan bisa berbeda; cocokkan dengan bukti potong PPh 21 dari perusahaan.
                </Notice>
              )}
              {r.pesangonGross > 50_000_000 && (
                <p className="xs dim">Pembayaran pesangon yang dipecah dalam lebih dari 2 tahun kalender dikenai lapisan tarif terpisah per tahun — tanyakan opsi ini ke HR bila nilainya besar.</p>
              )}
              <Link to={caseBase ? `${caseBase}/pesangon` : "/dashboard"} className="xs gold">Rincian pesangon lengkap (sisa cuti, uang pisah, 15%) →</Link>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-hd">
                <span className="eyebrow">Syarat JKP</span>
                <span className={`badge ${r.jkp.eligible ? "ok" : "danger"}`}>{r.jkp.eligible ? "Memenuhi" : "Belum"}</span>
              </div>
              <div className="card-bd stack-2">
                {r.jkp.checks.map((c) => (
                  <div key={c.label} className="row" style={{ alignItems: "flex-start", gap: 8 }}>
                    {c.ok ? <CheckCircle2 size={14} style={{ color: "hsl(var(--ok))", flex: "none", marginTop: 2 }} /> : <XCircle size={14} style={{ color: "hsl(var(--danger))", flex: "none", marginTop: 2 }} />}
                    <span className="xs">{c.label}</span>
                  </div>
                ))}
                <p className="xs dim">Klaim lewat siapkerja.kemnaker.go.id paling lambat 6 bulan sejak PHK (PP 6/2025 Pasal 40).</p>
              </div>
            </div>
            <div className="card">
              <div className="card-hd"><span className="eyebrow">BPJS Kesehatan</span><HeartPulse size={14} className="dim" /></div>
              <div className="card-bd stack-2">
                <p className="sm">Anda dan keluarga yang didaftarkan perusahaan tetap dijamin <b>6 bulan tanpa iuran</b> sejak PHK.</p>
                <p className="xs muted">Bawa bukti PHK ke kantor BPJS Kesehatan atau hubungi Care Center 165 bila kartu tampil nonaktif. Bila PHK masih diperselisihkan, konfirmasi status kepesertaan Anda ke BPJS Kesehatan.</p>
                <p className="xs gold">Perpres 82/2018 Pasal 27 jo. Perpres 59/2024</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Daya tahan dana · 24 bulan</span><LifeBuoy size={14} className="dim" /></div>
            <div className="card-bd">
              <RunwayChart run={r.runway} />
              <p className="xs muted" style={{ marginTop: 8 }}>
                Asumsi: tabungan + pesangon bersih tersedia di bulan 0, JHT cair di bulan 1, JKP dibayar bulan 1–{r.jkp.months || 6}{r.jkp.eligible ? "" : " (tidak dihitung)"}.
                {!r.runway.capped && r.runway.months < 6 && " Prioritaskan kebutuhan pokok, tunda cicilan non-esensial, dan hubungi kreditur untuk restrukturisasi sebelum telat bayar."}
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-hd"><span className="eyebrow">Berkas yang disiapkan</span><span className="xs dim">{checked}/{CHECKLIST.length}</span></div>
              <div className="card-bd stack-2">
                {CHECKLIST.map((c) => (
                  <label key={c.id} className="check" style={{ alignItems: "flex-start" }}>
                    <input type="checkbox" checked={!!done[c.id]} onChange={(e) => setDone((d) => ({ ...d, [c.id]: e.target.checked }))} style={{ marginTop: 3 }} />
                    <span><span className="sm" style={{ textDecoration: done[c.id] ? "line-through" : undefined, opacity: done[c.id] ? 0.6 : 1 }}>{c.label}</span><br /><span className="xs dim">{c.for}</span></span>
                  </label>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-hd"><span className="eyebrow">Langkah berikutnya</span><ShieldCheck size={14} className="dim" /></div>
              <div className="card-bd stack-2">
                <Ext href="https://siapkerja.kemnaker.go.id" label="SIAPkerja — lapor PHK & klaim JKP" />
                <Ext href="https://www.bpjsketenagakerjaan.go.id/jaminan-kehilangan-pekerjaan.html" label="BPJS Ketenagakerjaan — info JKP" />
                <Ext href="https://karirhub.kemnaker.go.id" label="Karirhub — lowongan & konseling karier" />
                <Ext href="https://www.prakerja.go.id" label="Kartu Prakerja — pelatihan bersubsidi" />
                <Ext href="https://www.bpjs-kesehatan.go.id" label="BPJS Kesehatan — status kepesertaan" />
                <hr style={{ margin: "6px 0" }} />
                {i.menolakPhk && caseBase && (
                  <Link to={`${caseBase}/dw`} className="btn sm outline-gold"><PenLine size={13} /> Buat surat penolakan / undangan bipartit <ArrowRight size={12} /></Link>
                )}
                {i.menolakPhk && !caseBase && (
                  <Link to="/dashboard?new=1" className="btn sm outline-gold"><PenLine size={13} /> Buka perkara untuk draf surat penolakan <ArrowRight size={12} /></Link>
                )}
                <p className="xs muted">Bantuan hukum gratis: LBH setempat, serikat pekerja, atau mediator Disnaker kabupaten/kota.</p>
              </div>
            </div>
          </div>

          <Notice kind="warn">
            Estimasi berdasarkan aturan yang berlaku per Desember 2026 (JKP: PP 6/2025 untuk PHK sejak 7 Feb 2025; PHK lebih lama memakai PP 37/2021) — bukan nasihat hukum, pajak, atau keuangan. Angka akhir bergantung pada data BPJS, PK/PP/PKB, dan hasil perundingan. Konfirmasi ke BPJS Ketenagakerjaan, Disnaker, atau advokat.
          </Notice>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, hint, icon: Icon, gold, tone }: { label: string; value: string; hint: string; icon: typeof Wallet; gold?: boolean; tone?: "ok" | "warn" | "danger" }) {
  const color = gold ? "hsl(var(--gold))" : tone ? `hsl(var(--${tone}))` : undefined;
  return (
    <div className="card pad pp-stat" style={gold ? { borderColor: "hsl(var(--gold)/.45)" } : undefined}>
      <div className="spread"><span className="eyebrow">{label}</span><Icon size={14} style={{ color: "hsl(var(--ink-3))" }} /></div>
      <div className="serif" style={{ fontSize: 26, marginTop: 6, color, lineHeight: 1.15 }}>{value}</div>
      <div className="xs dim truncate" title={hint}>{hint}</div>
    </div>
  );
}

function Timeline({ items, today }: { items: Milestone[]; today: Date }) {
  return (
    <ol className="pp-tl">
      {items.map((m) => {
        const d = daysBetween(today, m.date);
        const past = d < 0;
        const Icon = KIND_ICON[m.kind];
        return (
          <li key={m.id} className={`pp-tl-item ${m.kind} ${past ? "past" : ""}`}>
            <span className="pp-tl-dot"><Icon size={12} /></span>
            <div className="spread" style={{ alignItems: "flex-start" }}>
              <div>
                <div className="sm" style={{ fontWeight: 600 }}>{m.title}</div>
                <div className="xs muted" style={{ marginTop: 2 }}>{m.detail}</div>
                <div className="xs gold" style={{ marginTop: 3 }}>{m.basis}</div>
              </div>
              <div style={{ textAlign: "right", flex: "none" }}>
                <div className="xs mono">{fmtDate(m.date)}</div>
                <span className={`badge ${past ? "" : m.kind === "deadline" && d <= 14 ? "danger" : m.kind === "money" ? "ok" : "gold"}`} style={{ marginTop: 4 }}>
                  {past ? "lewat" : d === 0 ? "hari ini" : `${d} hari lagi`}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function RunwayChart({ run }: { run: RunwayResult }) {
  const W = 640, H = 170, P = 24;
  const vals = run.series.map((s) => s.balance);
  const max = Math.max(1, ...vals), min = Math.min(0, ...vals);
  const span = max - min || 1;
  const bw = (W - P * 2) / run.series.length;
  const y = (v: number) => P / 2 + ((max - v) / span) * (H - P * 1.5);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Saldo dana per bulan" className="pp-chart">
      <line x1={P} x2={W - P} y1={y(0)} y2={y(0)} stroke="hsl(var(--line))" />
      {run.series.map((s, k) => {
        const top = Math.min(y(s.balance), y(0));
        const h = Math.max(1.5, Math.abs(y(s.balance) - y(0)));
        return (
          <g key={s.month} style={{ animationDelay: `${k * 25}ms` }} className="pp-bar">
            <rect x={P + k * bw + 2} y={top} width={bw - 4} height={h} rx={2.5} fill={s.balance >= 0 ? "hsl(var(--gold))" : "hsl(var(--danger))"} opacity={s.balance >= 0 ? 0.85 : 0.75}>
              <title>{`Bulan ${s.month}: ${rp(s.balance)}`}</title>
            </rect>
            {k % 3 === 0 && <text x={P + k * bw + bw / 2} y={H - 2} textAnchor="middle" fontSize="10" fill="hsl(var(--ink-3))">{s.month}</text>}
          </g>
        );
      })}
      {!run.capped && (
        <text x={P + (run.months + 1) * bw} y={14} fontSize="11" fill="hsl(var(--danger))">← dana habis di bulan ke-{run.months + 1}</text>
      )}
    </svg>
  );
}

function Ext({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="row sm" style={{ gap: 6 }}>
      <ExternalLink size={12} className="gold" /> <span>{label}</span>
    </a>
  );
}
