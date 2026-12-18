/**
 * Navigator pasca-PHK — hak finansial, tenggat, dan daya tahan dana
 * bagi pekerja yang baru terkena PHK.
 *
 * Dasar aturan (dicek Desember 2026; verifikasi ulang bila ada perubahan):
 * Register lengkap beserta tautan salinan resmi: docs/LEGAL-SOURCES.md.
 * - JKP: PP 37/2021 jo. PP 6/2025 (berlaku 7 Feb 2025) — manfaat tunai 60% upah × paling
 *   lama 6 bulan, batas atas upah Rp5.000.000 (Pasal 21); masa iur ≥ 12 bulan dalam 24 bulan
 *   (Pasal 19); klaim paling lambat 6 bulan sejak PHK (Pasal 40). Untuk PHK sebelum
 *   7 Feb 2025 berlaku PP 37/2021 asli: 45% × 3 bulan + 25% × 3 bulan, syarat
 *   6 bulan iuran berturut-turut, dan klaim paling lambat 3 bulan sejak PHK.
 * - JHT: Permenaker 4/2022 — dibayar tunai sekaligus setelah masa tunggu 1 bulan sejak PHK.
 * - PPh 21 final pesangon & JHT: PP 68/2009 Pasal 4 dan Pasal 5.
 * - JKN: Perpres 82/2018 Pasal 27 jo. Perpres 59/2024 — peserta PPU yang di-PHK tetap
 *   dijamin paling lama 6 bulan sejak PHK tanpa iuran (ayat 1), dengan bukti PHK yang
 *   disampaikan ke BPJS Kesehatan (ayat 2, 2a); selama perselisihan berjalan iuran tetap
 *   dibayar sampai putusan berkekuatan hukum tetap (ayat 3).
 * - Surat penolakan PHK: PP 35/2021 Pasal 39 ayat (1) — 7 hari kerja.
 * - Bipartit: UU 2/2004 Pasal 3 — paling lama 30 hari kerja.
 */

import { hitungPesangon, REASONS, type PesangonResult } from "./pesangon";

export type StatusKerja = "pkwtt" | "pkwt-putus" | "pkwt-habis";

export interface PascaInput {
  tanggalPhk: string; // yyyy-mm-dd
  tanggalSurat: string; // tanggal surat pemberitahuan PHK diterima (opsional)
  status: StatusKerja;
  reasonId: string;
  upahPokok: number;
  tunjanganTetap: number;
  upahBpjs: number; // upah yang dilaporkan ke BPJS Ketenagakerjaan; 0 = sama dengan upah
  years: number;
  months: number;
  masaIur: number; // bulan iuran JKP dalam 24 bulan terakhir
  iurBerturut: boolean; // syarat PP 37/2021 asli; dihapus PP 6/2025 (hanya untuk PHK sebelum 7 Feb 2025)
  cacatTotal: boolean; // cacat total tetap — dikecualikan dari JKP
  sudahBekerja: boolean;
  saldoJht: number;
  tawaranPerusahaan: number; // 0 = belum ada tawaran
  tabungan: number;
  pengeluaran: number;
  pemasukanLain: number;
  menolakPhk: boolean;
}

export const DEFAULT_INPUT: PascaInput = {
  tanggalPhk: new Date().toISOString().slice(0, 10),
  tanggalSurat: "",
  status: "pkwtt",
  reasonId: "efisiensi-cegah",
  upahPokok: 5200000,
  tunjanganTetap: 400000,
  upahBpjs: 0,
  years: 4,
  months: 3,
  masaIur: 24,
  iurBerturut: true,
  cacatTotal: false,
  sudahBekerja: false,
  saldoJht: 18000000,
  tawaranPerusahaan: 0,
  tabungan: 8000000,
  pengeluaran: 6500000,
  pemasukanLain: 0,
  menolakPhk: false,
};

export const JKP_CAP = 5_000_000;
export const JKP_RATE = 0.6;
export const JKP_MONTHS = 6;
/** PP 6/2025 (7 Feb 2025) mengubah Pasal 21: 60% × 6 bulan dan menghapus syarat 6 bulan berturut-turut. */
export const JKP_NEW_FROM = "2025-02-07";
export const JKP_OLD_RATE_1 = 0.45;
export const JKP_OLD_RATE_2 = 0.25;

/* --------------------------------------------------------------- pajak */

export interface TaxLine { bracket: string; base: number; rate: number; tax: number }

function progressive(gross: number, tiers: [number, number][]): { tax: number; lines: TaxLine[] } {
  let prev = 0;
  let tax = 0;
  const lines: TaxLine[] = [];
  for (const [limit, rate] of tiers) {
    if (gross <= prev) break;
    const base = Math.min(gross, limit) - prev;
    const t = base * rate;
    lines.push({ bracket: limit === Infinity ? `> ${short(prev)}` : `${short(prev)}–${short(limit)}`, base, rate, tax: t });
    tax += t;
    prev = limit;
  }
  return { tax, lines };
}

/** PP 68/2009 Pasal 4 — PPh 21 final atas uang pesangon (termasuk UPMK & UPH). */
export function pphPesangon(gross: number) {
  return progressive(Math.max(0, gross), [
    [50_000_000, 0],
    [100_000_000, 0.05],
    [500_000_000, 0.15],
    [Infinity, 0.25],
  ]);
}

/** PP 68/2009 Pasal 5 — PPh 21 final atas JHT yang dibayarkan sekaligus. */
export function pphJht(gross: number) {
  return progressive(Math.max(0, gross), [
    [50_000_000, 0],
    [Infinity, 0.05],
  ]);
}

/* ----------------------------------------------------------------- JKP */

const JKP_EXCLUDED: Record<string, string> = {
  resign: "Mengundurkan diri tidak termasuk PHK yang dijamin JKP.",
  pensiun: "Memasuki usia pensiun tidak termasuk PHK yang dijamin JKP.",
  meninggal: "Pekerja meninggal dunia — manfaat JKP tidak berlaku.",
};

export interface JkpResult {
  eligible: boolean;
  checks: { ok: boolean; label: string }[];
  upahDasar: number;
  monthly: number;
  total: number;
  months: number;
  rule: string;
  regime: "pp6-2025" | "pp37-2021";
}

export function hitungJkp(i: PascaInput): JkpResult {
  const upah = i.upahBpjs > 0 ? i.upahBpjs : i.upahPokok + i.tunjanganTetap;
  const upahDasar = Math.min(Math.max(0, upah), JKP_CAP);
  const excluded = JKP_EXCLUDED[i.reasonId];
  const phk = parseDate(i.tanggalPhk);
  // PP 6/2025 berlaku untuk PHK sejak 7 Februari 2025. Untuk PHK sebelumnya,
  // PP 37/2021 asli masih memakai 45%/25% dan mensyaratkan 6 bulan berturut-turut.
  const regime: "pp6-2025" | "pp37-2021" =
    phk && phk.getTime() < new Date(JKP_NEW_FROM + "T00:00:00").getTime() ? "pp37-2021" : "pp6-2025";
  const checks = [
    { ok: i.status !== "pkwt-habis", label: i.status === "pkwt-habis" ? "Kontrak PKWT yang berakhir sesuai jangka waktunya tidak dijamin JKP" : "Jenis hubungan kerja termasuk yang dijamin JKP" },
    { ok: !excluded, label: excluded ?? "Alasan PHK termasuk yang dijamin JKP" },
    { ok: !i.cacatTotal, label: i.cacatTotal ? "Cacat total tetap dikecualikan dari JKP (PP 6/2025 Pasal 20)" : "Bukan cacat total tetap" },
    { ok: i.masaIur >= 12, label: `Masa iur ${i.masaIur} bulan dalam 24 bulan terakhir (minimal 12)` },
    ...(regime === "pp37-2021"
      ? [{ ok: i.iurBerturut, label: "Iuran 6 bulan berturut-turut sebelum PHK (syarat PP 37/2021 asli)" }]
      : []),
    { ok: !i.sudahBekerja, label: i.sudahBekerja ? "Sudah mendapat pekerjaan baru — hak JKP gugur" : "Belum mendapat pekerjaan baru" },
  ];
  const eligible = checks.every((c) => c.ok);
  const monthly = eligible ? upahDasar * (regime === "pp6-2025" ? JKP_RATE : JKP_OLD_RATE_1) : 0;
  const total = !eligible
    ? 0
    : regime === "pp6-2025"
      ? upahDasar * JKP_RATE * JKP_MONTHS
      : upahDasar * (JKP_OLD_RATE_1 * 3 + JKP_OLD_RATE_2 * 3);
  const rule =
    regime === "pp6-2025"
      ? "PP 6/2025 Pasal 21 · 60% × 6 bulan"
      : "PP 37/2021 asli · 45% × 3 + 25% × 3 bulan";
  return { eligible, checks, upahDasar, monthly, total, months: eligible ? JKP_MONTHS : 0, rule, regime };
}

/* ------------------------------------------------------------ tanggal */

export function parseDate(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}
export function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function addMonths(d: Date, n: number) {
  const x = new Date(d);
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
}
/** Hari kerja Senin–Jumat. Libur nasional tidak diperhitungkan — beri jeda aman. */
export function addWorkdays(d: Date, n: number) {
  const x = new Date(d);
  let left = n;
  while (left > 0) {
    x.setDate(x.getDate() + 1);
    const w = x.getDay();
    if (w !== 0 && w !== 6) left--;
  }
  return x;
}
export function daysBetween(a: Date, b: Date) { return Math.round((b.getTime() - a.getTime()) / 86_400_000); }
export function fmtDate(d: Date, lang: "id" | "en" = "id") {
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export interface Milestone {
  id: string;
  date: Date;
  title: string;
  detail: string;
  basis: string;
  kind: "deadline" | "money" | "info";
}

export function buildTimeline(i: PascaInput, jkp: JkpResult): Milestone[] {
  const phk = parseDate(i.tanggalPhk);
  if (!phk) return [];
  const out: Milestone[] = [];
  const surat = parseDate(i.tanggalSurat);
  if (surat) {
    out.push({
      id: "tolak",
      date: addWorkdays(surat, 7),
      title: "Batas surat penolakan PHK",
      detail: "Jika tidak setuju, kirim surat penolakan tertulis beserta alasannya. Diam dan menerima pesangon bisa dibaca sebagai setuju.",
      basis: "PP 35/2021 Pasal 39 ayat (1)",
      kind: "deadline",
    });
  }
  if (i.menolakPhk) {
    const start = surat ? addWorkdays(surat, 7) : phk;
    out.push({
      id: "bipartit",
      date: addWorkdays(start, 30),
      title: "Batas perundingan bipartit",
      detail: "Bipartit paling lama 30 hari kerja. Jika gagal atau perusahaan menolak berunding, catat dan ajukan ke Disnaker (mediasi) dengan bukti risalah bipartit.",
      basis: "UU 2/2004 Pasal 3",
      kind: "deadline",
    });
  }
  out.push({
    id: "lapor",
    date: phk,
    title: "Hari PHK — lapor & buat akun",
    detail: "Buat/aktifkan akun SIAPkerja dan aplikasi JMO. Minta surat PHK, paklaring, dan bukti potong PPh dari HR.",
    basis: "Prosedur BPJS Ketenagakerjaan & Kemnaker",
    kind: "info",
  });
  out.push({
    id: "jht",
    date: addMonths(phk, 1),
    title: "JHT bisa dicairkan",
    detail: "Saldo JHT dibayar tunai sekaligus setelah masa tunggu 1 bulan. Ajukan lewat JMO atau kantor cabang.",
    basis: "Permenaker 4/2022",
    kind: "money",
  });
  if (jkp.eligible) {
    out.push({
      id: "jkp",
      // PP 37/2021 asli memberi 3 bulan; PP 6/2025 mengubahnya menjadi 6 bulan sejak PHK.
      date: addMonths(phk, jkp.regime === "pp6-2025" ? 6 : 3),
      title: "Batas akhir klaim JKP",
      detail: "Lewat dari ini, hak JKP hangus. Ajukan sedini mungkin — uang tunai dibayar bulanan selama 6 bulan setelah klaim diverifikasi.",
      basis: jkp.regime === "pp6-2025" ? "PP 6/2025 (perubahan PP 37/2021) Pasal 40 huruf a" : "PP 37/2021 Pasal 40 huruf a (sebelum diubah PP 6/2025)",
      kind: "deadline",
    });
  }
  out.push({
    id: "jkn",
    date: addMonths(phk, 6),
    title: "Jaminan BPJS Kesehatan tanpa iuran berakhir",
    detail: i.menolakPhk
      ? "Selama perselisihan PHK berjalan, pemberi kerja dan pekerja tetap membayar iuran sampai ada putusan berkekuatan hukum tetap, jadi tanggal ini bisa bergeser. Siapkan bukti PHK (laporan ke Disnaker, perjanjian bersama, atau putusan PHI) untuk BPJS Kesehatan."
      : "Butuh bukti PHK ke BPJS Kesehatan: tanda terima laporan PHK dari Disnaker, perjanjian bersama, atau putusan PHI. Sebelum tanggal ini, pindah ke peserta mandiri (PBPU), ikut BPJS keluarga, atau ajukan PBI ke Dinas Sosial bila memenuhi syarat.",
    basis: "Perpres 82/2018 Pasal 27 jo. Perpres 59/2024",
    kind: "deadline",
  });
  if (i.menolakPhk) {
    out.push({
      id: "phi",
      date: addMonths(surat ?? phk, 12),
      title: "Batas aman gugatan PHI",
      detail: "Pasal 82 UU 2/2004 memakai tenggang 1 tahun untuk gugatan PHK. Penerapannya pasca-UU Cipta Kerja masih diperdebatkan — perlakukan sebagai batas paling aman.",
      basis: "UU 2/2004 Pasal 82",
      kind: "deadline",
    });
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/* ------------------------------------------------------- daya tahan */

export interface RunwayPoint { month: number; balance: number; inflow: number }
export interface RunwayResult { months: number; capped: boolean; series: RunwayPoint[] }

export function simulateRunway(start: number, jhtNet: number, jkpMonthly: number, jkpMonths: number, expense: number, other: number, horizon = 24): RunwayResult {
  let bal = start;
  const series: RunwayPoint[] = [{ month: 0, balance: bal, inflow: start }];
  let months = horizon;
  let found = false;
  for (let m = 1; m <= horizon; m++) {
    const inflow = (m === 1 ? jhtNet : 0) + (m <= jkpMonths ? jkpMonthly : 0) + other;
    bal = bal + inflow - expense;
    series.push({ month: m, balance: bal, inflow });
    if (!found && bal < 0) { months = m - 1; found = true; }
  }
  if (expense <= 0) return { months: horizon, capped: true, series };
  return { months, capped: !found, series };
}

/* ---------------------------------------------------------- ringkasan */

export interface PascaResult {
  pesangon: PesangonResult;
  statutory: number;
  statutoryBasis: string;
  pesangonGross: number;
  pesangonTax: ReturnType<typeof pphPesangon>;
  pesangonNet: number;
  offerGap: number | null;
  jkp: JkpResult;
  jhtTax: ReturnType<typeof pphJht>;
  jhtNet: number;
  totalNet: number;
  timeline: Milestone[];
  runway: RunwayResult;
}

export function hitungPasca(i: PascaInput): PascaResult {
  const pesangon = hitungPesangon({
    upahPokok: i.upahPokok,
    tunjanganTetap: i.tunjanganTetap,
    years: i.years,
    months: i.months,
    reasonId: i.status === "pkwt-habis" ? "efisiensi-cegah" : i.reasonId,
    sisaCutiHari: 0,
    biayaPulang: 0,
    pakai15Persen: false,
    uangPisah: 0,
  });
  // PKWT tidak menerima pesangon Pasal 40 — mereka menerima uang kompensasi
  // PP 35/2021 Pasal 15–16: (masa kerja bulan / 12) × upah, bila masa kerja ≥ 1 bulan.
  const bulanKerja = Math.max(0, i.years * 12 + i.months);
  const pkwtKompensasi = i.status !== "pkwtt" && bulanKerja >= 1 ? (i.upahPokok + i.tunjanganTetap) * (bulanKerja / 12) : 0;
  const statutory = i.status === "pkwtt" ? pesangon.total : pkwtKompensasi;
  const pesangonGross = i.tawaranPerusahaan > 0 ? i.tawaranPerusahaan : statutory;
  const pesangonTax = pphPesangon(pesangonGross);
  const pesangonNet = pesangonGross - pesangonTax.tax;
  const offerGap = i.tawaranPerusahaan > 0 ? i.tawaranPerusahaan - statutory : null;

  const jkp = hitungJkp(i);
  const jhtTax = pphJht(i.saldoJht);
  const jhtNet = Math.max(0, i.saldoJht) - jhtTax.tax;

  const timeline = buildTimeline(i, jkp);
  const runway = simulateRunway(Math.max(0, i.tabungan) + pesangonNet, jhtNet, jkp.monthly, jkp.months, Math.max(0, i.pengeluaran), Math.max(0, i.pemasukanLain));

  return {
    pesangon,
    statutory,
    statutoryBasis: i.status === "pkwtt" ? `PP 35/2021 Pasal 40 jo. Pasal ${pesangon.reason.pasal}` : "PP 35/2021 Pasal 15–16 (uang kompensasi PKWT)",
    pesangonGross,
    pesangonTax,
    pesangonNet,
    offerGap,
    jkp,
    jhtTax,
    jhtNet,
    totalNet: pesangonNet + jkp.total + jhtNet,
    timeline,
    runway,
  };
}

export const rp = (n: number) => (n < 0 ? "−Rp" : "Rp") + Math.round(Math.abs(n)).toLocaleString("id-ID");
function short(n: number) { return n >= 1e9 ? `${n / 1e9}M` : n >= 1e6 ? `${n / 1e6}jt` : String(n); }

export const CHECKLIST = [
  { id: "ktp", label: "KTP elektronik & Kartu Keluarga", for: "JHT, JKP, BPJS Kesehatan" },
  { id: "kartu", label: "Nomor/kartu peserta BPJS Ketenagakerjaan", for: "JHT, JKP" },
  { id: "surat", label: "Surat PHK / perjanjian bersama / anjuran mediator / putusan PHI", for: "JKP, JHT, BPJS Kesehatan" },
  { id: "paklaring", label: "Paklaring (surat keterangan kerja)", for: "Lamaran kerja, JHT" },
  { id: "rekening", label: "Buku tabungan atas nama sendiri", for: "Pencairan JHT & JKP" },
  { id: "npwp", label: "NPWP / NIK terpadan + bukti potong PPh 21 final", for: "Pajak pesangon & JHT" },
  { id: "slip", label: "Slip gaji 3 bulan terakhir", for: "Bukti upah, negosiasi pesangon" },
  { id: "siapkerja", label: "Akun SIAPkerja aktif (siapkerja.kemnaker.go.id)", for: "Klaim JKP" },
  { id: "jmo", label: "Aplikasi JMO terpasang & terverifikasi", for: "Klaim JHT online" },
  { id: "pk", label: "Salinan PK / PP / PKB", for: "Uang pisah, hak tambahan" },
];

export function pascaText(i: PascaInput, r: PascaResult, lang: "id" | "en" = "id"): string {
  return [
    "RINGKASAN HAK PASCA-PHK (estimasi)",
    `Tanggal PHK: ${i.tanggalPhk} · Alasan: ${REASONS.find((x) => x.id === i.reasonId)?.label ?? "-"}`,
    "",
    `Pesangon/kompensasi bruto: ${rp(r.pesangonGross)} · PPh 21 final: ${rp(r.pesangonTax.tax)} · bersih: ${rp(r.pesangonNet)}`,
    r.offerGap !== null ? `Selisih tawaran vs hitungan aturan: ${rp(r.offerGap)}` : "",
    `JKP: ${r.jkp.eligible ? `${r.jkp.rule} = ${rp(r.jkp.total)}` : "tidak memenuhi syarat"}`,
    `JHT bersih: ${rp(r.jhtNet)} (PPh ${rp(r.jhtTax.tax)})`,
    `Total dana bersih: ${rp(r.totalNet)}`,
    `Dana bertahan: ${r.runway.capped ? "≥ 24" : r.runway.months} bulan`,
    "",
    "TENGGAT:",
    ...r.timeline.map((m) => `- ${fmtDate(m.date, lang)} — ${m.title} (${m.basis})`),
    "",
    "Estimasi, bukan nasihat hukum atau keuangan. Cek ke BPJS Ketenagakerjaan, Disnaker, atau advokat.",
  ].filter(Boolean).join("\n");
}
