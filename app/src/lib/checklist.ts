import type { Bipartit, Checklist, ChecklistItem, ChecklistTahap, Mediasi, Phi } from "./types";
import { bipartitCountdown } from "./bipartit";
import { mediasiDeadlines } from "./mediasi";
import { phiDeadlines } from "./phi";

export const TAHAP: Record<ChecklistTahap, { label: string; route: string }> = {
  phk: { label: "PHK", route: "pasca-phk" },
  bipartit: { label: "Bipartit", route: "bp" },
  mediasi: { label: "Mediasi", route: "md" },
  phi: { label: "Sidang PHI", route: "ps" },
};

export const TAHAP_ORDER: ChecklistTahap[] = ["phk", "bipartit", "mediasi", "phi"];

/** Kunci tenggat otomatis yang diambil dari modul tahap. */
export type AutoKey = "bipartit-30" | "mediasi-jawaban" | "phi-kasasi";

interface Template {
  id: string;
  tahap: ChecklistTahap;
  label: string;
  basis: string;
  auto?: AutoKey;
}

/**
 * Templat checklist. Kolom basis hanya diisi dengan pasal yang teksnya ada di korpus
 * (lihat docs/LEGAL-SOURCES.md); langkah praktis tanpa dasar pasal dibiarkan kosong.
 */
export const TEMPLATE: Template[] = [
  { id: "phk-surat", tahap: "phk", label: "Surat pemberitahuan PHK (maksud dan alasan) diterima atau disampaikan", basis: "PP 35/2021 Pasal 37 ayat (2)–(3): paling lama 14 hari kerja sebelum PHK" },
  { id: "phk-tolak", tahap: "phk", label: "Surat penolakan PHK disertai alasan, bila menolak", basis: "PP 35/2021 Pasal 39 ayat (1): paling lama 7 hari kerja setelah surat pemberitahuan diterima" },
  { id: "phk-pk", tahap: "phk", label: "Salinan PK/PKWT, peraturan perusahaan atau PKB dikumpulkan", basis: "" },
  { id: "phk-upah", tahap: "phk", label: "Slip gaji dan bukti transfer upah dikumpulkan", basis: "" },
  { id: "bp-risalah", tahap: "bipartit", label: "Risalah setiap perundingan dibuat dan ditandatangani para pihak", basis: "UU 2/2004 Pasal 6 ayat (1)" },
  { id: "bp-30", tahap: "bipartit", label: "Bipartit selesai dalam 30 hari kerja, atau dianggap gagal", basis: "UU 2/2004 Pasal 3 ayat (2)–(3)", auto: "bipartit-30" },
  { id: "bp-pb", tahap: "bipartit", label: "Bila sepakat: Perjanjian Bersama ditandatangani dan didaftarkan ke PHI", basis: "UU 2/2004 Pasal 7" },
  { id: "md-catat", tahap: "mediasi", label: "Perselisihan dicatatkan ke dinas ketenagakerjaan dengan bukti upaya bipartit", basis: "UU 2/2004 Pasal 4 ayat (1)" },
  { id: "md-dokumen", tahap: "mediasi", label: "Keterangan dan surat yang diminta mediator disiapkan", basis: "UU 2/2004 Pasal 12 ayat (1)" },
  { id: "md-jawaban", tahap: "mediasi", label: "Jawaban tertulis atas anjuran mediator dikirim", basis: "UU 2/2004 Pasal 13 ayat (2) huruf c: 10 hari kerja sejak menerima anjuran", auto: "mediasi-jawaban" },
  { id: "md-risalah", tahap: "mediasi", label: "Risalah mediasi atau anjuran diterima untuk lampiran gugatan", basis: "UU 2/2004 Pasal 83 ayat (1)" },
  { id: "ps-tempat", tahap: "phi", label: "Gugatan diajukan ke PHI pada PN tempat pekerja bekerja", basis: "UU 2/2004 Pasal 81" },
  { id: "ps-lampiran", tahap: "phi", label: "Risalah mediasi atau konsiliasi dilampirkan pada gugatan", basis: "UU 2/2004 Pasal 83 ayat (1)" },
  { id: "ps-bukti", tahap: "phi", label: "Daftar bukti disusun (halaman Bukti)", basis: "UU 2/2004 Pasal 57: hukum acara perdata berlaku" },
  { id: "ps-kasasi", tahap: "phi", label: "Bila tidak menerima putusan: kasasi diajukan", basis: "UU 2/2004 Pasal 110: 14 hari kerja", auto: "phi-kasasi" },
];

const AUTO_BY_ID: Record<string, AutoKey | undefined> = Object.fromEntries(TEMPLATE.map((t) => [t.id, t.auto]));

export function defaultItems(): ChecklistItem[] {
  return TEMPLATE.map((t) => ({ id: t.id, tahap: t.tahap, label: t.label, basis: t.basis, pic: "", tenggat: "", done: false }));
}

export function emptyChecklist(caseId: string): Omit<Checklist, "updatedAt"> {
  return { caseId, items: defaultItems() };
}

export interface ModuleData {
  bipartit?: Bipartit | null;
  mediasi?: Mediasi | null;
  phi?: Phi | null;
}

/** Tenggat otomatis dari modul tahap untuk item templat, atau null bila belum bisa dihitung. */
export function autoTenggat(itemId: string, data: ModuleData, today: string): string | null {
  const key = AUTO_BY_ID[itemId];
  if (!key) return null;
  if (key === "bipartit-30") return data.bipartit ? bipartitCountdown(data.bipartit, today)?.deadline ?? null : null;
  if (key === "mediasi-jawaban") return data.mediasi ? mediasiDeadlines(data.mediasi, today).find((d) => d.key === "jawaban")?.cd.deadline ?? null : null;
  if (key === "phi-kasasi") return data.phi ? phiDeadlines(data.phi, today).find((d) => d.key === "kasasi")?.cd.deadline ?? null : null;
  return null;
}

export function effectiveTenggat(item: ChecklistItem, data: ModuleData, today: string): { date: string; auto: boolean } | null {
  if (item.tenggat) return { date: item.tenggat, auto: false };
  const a = autoTenggat(item.id, data, today);
  return a ? { date: a, auto: true } : null;
}

export function progress(items: ChecklistItem[], tahap?: ChecklistTahap): { done: number; total: number } {
  const xs = tahap ? items.filter((i) => i.tahap === tahap) : items;
  return { done: xs.filter((i) => i.done).length, total: xs.length };
}

/** Checklist sebagai teks polos untuk disalin atau dicetak. */
export function checklistText(items: ChecklistItem[], data: ModuleData, today: string, judul = ""): string {
  const lines = [`CHECKLIST PERKARA${judul ? ` — ${judul}` : ""}`];
  for (const t of TAHAP_ORDER) {
    const xs = items.filter((i) => i.tahap === t);
    if (!xs.length) continue;
    const pr = progress(items, t);
    lines.push("", `${TAHAP[t].label} (${pr.done}/${pr.total})`);
    for (const i of xs) {
      const tg = effectiveTenggat(i, data, today);
      const extra = [i.pic && `PJ: ${i.pic}`, tg && `tenggat ${tg.date}${tg.auto ? " (otomatis)" : ""}`].filter(Boolean).join(", ");
      lines.push(`[${i.done ? "x" : " "}] ${i.label}${extra ? ` — ${extra}` : ""}`);
      if (i.basis) lines.push(`    Dasar: ${i.basis}`);
    }
  }
  return lines.join("\n");
}
