/**
 * Kalkulator pesangon — PP 35/2021 (pelaksana UU 6/2023).
 *
 * The tables and the reason matrix below are transcribed from the shipped
 * corpus (corpus/regulations/pp35-2021.json, Pasal 40–57). Any change to the
 * law must be made here AND in the corpus, with the pasal cited in the UI.
 */

export interface Reason {
  id: string;
  label: string;
  pasal: string;
  up: number; // multiplier of uang pesangon
  upmk: number; // multiplier of uang penghargaan masa kerja
  uph: boolean; // uang penggantian hak
  pisah: boolean; // uang pisah (amount set by PK/PP/PKB)
  note?: string;
}

export const REASONS: Reason[] = [
  { id: "merger", label: "Penggabungan, peleburan, atau pemisahan perusahaan", pasal: "41", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "akuisisi", label: "Pengambilalihan perusahaan", pasal: "42 ayat (1)", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "akuisisi-syarat", label: "Pengambilalihan yang mengubah syarat kerja", pasal: "42 ayat (2)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "efisiensi-rugi", label: "Efisiensi karena perusahaan merugi", pasal: "43 ayat (1)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "efisiensi-cegah", label: "Efisiensi untuk mencegah kerugian", pasal: "43 ayat (2)", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "tutup-rugi", label: "Perusahaan tutup karena rugi", pasal: "44 ayat (1)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "tutup-bukan-rugi", label: "Perusahaan tutup bukan karena rugi", pasal: "44 ayat (2)", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "force-majeure-tutup", label: "Force majeure yang mengakibatkan perusahaan tutup", pasal: "45 ayat (1)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "force-majeure", label: "Force majeure tanpa penutupan perusahaan", pasal: "45 ayat (2)", up: 0.75, upmk: 1, uph: true, pisah: false },
  { id: "pkpu-rugi", label: "PKPU karena perusahaan merugi", pasal: "46 ayat (1)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "pkpu", label: "PKPU bukan karena kerugian", pasal: "46 ayat (2)", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "pailit", label: "Perusahaan pailit", pasal: "47", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "pekerja-melanggar", label: "Permohonan pekerja karena pengusaha melanggar (Pasal 36 huruf g)", pasal: "48", up: 1, upmk: 1, uph: true, pisah: false },
  { id: "putusan-tidak-melanggar", label: "Putusan menyatakan pengusaha tidak melanggar", pasal: "49", up: 0, upmk: 0, uph: true, pisah: true },
  { id: "resign", label: "Mengundurkan diri atas kemauan sendiri", pasal: "50", up: 0, upmk: 0, uph: true, pisah: true, note: "Syarat Pasal 36 huruf i harus dipenuhi." },
  { id: "mangkir", label: "Mangkir 5 hari kerja atau lebih", pasal: "51", up: 0, upmk: 0, uph: true, pisah: true, note: "Perlu panggilan tertulis 2 kali." },
  { id: "pelanggaran-sp", label: "Pelanggaran dengan SP1–SP3 berturut-turut", pasal: "52 ayat (1)", up: 0.5, upmk: 1, uph: true, pisah: false },
  { id: "pelanggaran-mendesak", label: "Pelanggaran bersifat mendesak", pasal: "52 ayat (2)", up: 0, upmk: 0, uph: true, pisah: true },
  { id: "ditahan-rugi", label: "Ditahan 6 bulan dan merugikan perusahaan", pasal: "54 ayat (1)", up: 0, upmk: 0, uph: true, pisah: true },
  { id: "ditahan", label: "Ditahan 6 bulan tanpa kerugian perusahaan", pasal: "54 ayat (2)", up: 0, upmk: 1, uph: true, pisah: false },
  { id: "sakit", label: "Sakit berkepanjangan atau cacat akibat kecelakaan kerja", pasal: "55", up: 2, upmk: 1, uph: true, pisah: false },
  { id: "pensiun", label: "Memasuki usia pensiun", pasal: "56", up: 1.75, upmk: 1, uph: true, pisah: false },
  { id: "meninggal", label: "Pekerja meninggal dunia", pasal: "57", up: 2, upmk: 1, uph: true, pisah: false },
];

export function pesangonMonths(masaKerjaYears: number): number {
  if (masaKerjaYears < 1) return 1;
  if (masaKerjaYears >= 8) return 9;
  return Math.floor(masaKerjaYears) + 1;
}

export function upmkMonths(masaKerjaYears: number): number {
  if (masaKerjaYears < 3) return 0;
  if (masaKerjaYears < 6) return 2;
  if (masaKerjaYears < 9) return 3;
  if (masaKerjaYears < 12) return 4;
  if (masaKerjaYears < 15) return 5;
  if (masaKerjaYears < 18) return 6;
  if (masaKerjaYears < 21) return 7;
  if (masaKerjaYears < 24) return 8;
  return 10;
}

export interface PesangonInput {
  upahPokok: number;
  tunjanganTetap: number;
  years: number;
  months: number;
  reasonId: string;
  sisaCutiHari: number;
  biayaPulang: number;
  pakai15Persen: boolean;
  uangPisah: number;
}

export interface PesangonLine {
  label: string;
  detail: string;
  amount: number;
  pasal: string;
}

export interface PesangonResult {
  upah: number;
  masaKerja: number;
  upMonths: number;
  upmkMonthsCount: number;
  up: number;
  upmk: number;
  uphCuti: number;
  uph15: number;
  uphPulang: number;
  pisah: number;
  total: number;
  lines: PesangonLine[];
  reason: Reason;
  warnings: string[];
}

const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function hitungPesangon(i: PesangonInput): PesangonResult {
  const reason = REASONS.find((r) => r.id === i.reasonId) ?? REASONS[0];
  const upah = Math.max(0, i.upahPokok) + Math.max(0, i.tunjanganTetap);
  const masaKerja = Math.max(0, i.years + i.months / 12);
  const upM = pesangonMonths(masaKerja);
  const upmkM = upmkMonths(masaKerja);

  const up = upah * upM * reason.up;
  const upmk = upah * upmkM * reason.upmk;
  const cutiHari = Math.max(0, i.sisaCutiHari);
  const uphCuti = (upah / 25) * cutiHari;
  const uph15 = i.pakai15Persen ? (up + upmk) * 0.15 : 0;
  const uphPulang = Math.max(0, i.biayaPulang);
  const pisah = reason.pisah ? Math.max(0, i.uangPisah) : 0;

  const lines: PesangonLine[] = [
    {
      label: "Uang pesangon (UP)",
      detail: `${rupiah(upah)} × ${upM} bulan × ${reason.up} kali`,
      amount: up,
      pasal: `PP 35/2021 Pasal 40 ayat (2), Pasal ${reason.pasal}`,
    },
    {
      label: "Uang penghargaan masa kerja (UPMK)",
      detail: upmkM === 0 ? "Masa kerja < 3 tahun — tidak ada UPMK" : `${rupiah(upah)} × ${upmkM} bulan × ${reason.upmk} kali`,
      amount: upmk,
      pasal: "PP 35/2021 Pasal 40 ayat (3)",
    },
  ];
  if (reason.uph) {
    lines.push({ label: "Penggantian sisa cuti", detail: `${cutiHari} hari × (upah / 25)`, amount: uphCuti, pasal: "PP 35/2021 Pasal 40 ayat (4) huruf a" });
    lines.push({ label: "Biaya/ongkos pulang", detail: "Sesuai bukti", amount: uphPulang, pasal: "PP 35/2021 Pasal 40 ayat (4) huruf b" });
    if (i.pakai15Persen)
      lines.push({
        label: "Penggantian perumahan & pengobatan (15%)",
        detail: `15% × (UP + UPMK)`,
        amount: uph15,
        pasal: "UU 13/2003 Pasal 156 ayat (4) huruf c versi lama — dihapus UU 6/2023 Pasal 81 angka 47; masukkan hanya bila diatur PK/PP/PKB",
      });
  }
  if (reason.pisah) {
    lines.push({ label: "Uang pisah", detail: "Nominal menurut PK/PP/PKB", amount: pisah, pasal: `PP 35/2021 Pasal ${reason.pasal}` });
  }

  const total = lines.reduce((s, l) => s + l.amount, 0);
  const warnings: string[] = [];
  if (upah === 0) warnings.push("Upah masih 0 — isi upah pokok dan tunjangan tetap.");
  if (reason.up === 0 && reason.upmk === 0) warnings.push("Alasan ini tidak memberikan uang pesangon/UPMK; hanya penggantian hak dan/atau uang pisah.");
  if (i.sisaCutiHari > 0 && reason.uph) warnings.push("Sisa cuti dihitung upah/25 per hari — sesuaikan dengan kebiasaan perusahaan.");
  warnings.push("Ini estimasi, bukan keputusan hukum. Nilai akhir bergantung pada bukti, PK/PP/PKB, dan putusan PHI.");

  return {
    upah,
    masaKerja,
    upMonths: upM,
    upmkMonthsCount: upmkM,
    up,
    upmk,
    uphCuti,
    uph15,
    uphPulang,
    pisah,
    total,
    lines,
    reason,
    warnings,
  };
}

export function pesangonText(i: PesangonInput, r: PesangonResult): string {
  return [
    "PERHITUNGAN PESANGON (estimasi)",
    `Alasan PHK: ${r.reason.label} — PP 35/2021 Pasal ${r.reason.pasal}`,
    `Upah bulanan: ${rupiah(r.upah)} (pokok ${rupiah(i.upahPokok)} + tunjangan tetap ${rupiah(i.tunjanganTetap)})`,
    `Masa kerja: ${i.years} tahun ${i.months} bulan`,
    "",
    ...r.lines.map((l) => `${l.label}: ${rupiah(l.amount)}\n  ${l.detail}\n  Dasar: ${l.pasal}`),
    "",
    `TOTAL: ${rupiah(r.total)}`,
    "",
    ...r.warnings.map((w) => `- ${w}`),
  ].join("\n");
}
