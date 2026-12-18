import type { Bukti, BuktiStatus, Doc, Klaim, Pembuktian } from "./types";

export const BUKTI_STATUS: Record<BuktiStatus, { label: string; tone: "ok" | "warn" | "danger" }> = {
  ada: { label: "Ada (asli/salinan sah)", tone: "ok" },
  "perlu-salinan": { label: "Perlu salinan", tone: "warn" },
  sengketa: { label: "Disengketakan", tone: "danger" },
};

export const BUKTI_JENIS = ["Surat/dokumen", "Slip gaji / bukti transfer", "Absensi", "Pesan/chat", "Foto/rekaman", "Keterangan saksi", "Lainnya"];

/**
 * Klaim awal untuk perkara PHK. Ini kategori dalil yang umum, bukan daftar hak wajib;
 * pengguna bisa mengganti, menambah, atau menghapusnya.
 */
export const DEFAULT_KLAIM: Klaim[] = [
  { id: "status", label: "Status hubungan kerja (PKWT/PKWTT)" },
  { id: "prosedur", label: "Prosedur PHK" },
  { id: "pesangon", label: "Uang pesangon, UPMK, dan UPH" },
  { id: "upah", label: "Upah yang belum dibayar" },
];

/** Saran umum jenis bukti per klaim awal. Bukan syarat hukum; hanya pengingat praktis. */
export const SARAN_BUKTI: Record<string, string> = {
  status: "PK/PKWT dan perpanjangannya, slip gaji setelah kontrak berakhir, absensi, surat penugasan",
  prosedur: "Surat pemberitahuan PHK, surat penolakan, risalah bipartit, undangan dan risalah mediasi",
  pesangon: "Slip gaji (upah pokok dan tunjangan tetap), bukti masa kerja, sisa cuti",
  upah: "Slip gaji, mutasi rekening, absensi pada periode yang tidak dibayar",
};

export function emptyPembuktian(caseId: string): Omit<Pembuktian, "updatedAt"> {
  return { caseId, klaim: DEFAULT_KLAIM.map((k) => ({ ...k })), bukti: [] };
}

export function kodeBukti(b: Pick<Bukti, "pihak" | "nomor">): string {
  return `${b.pihak}-${b.nomor}`;
}

export function nextNomor(bukti: Bukti[], pihak: Bukti["pihak"]): number {
  return bukti.filter((b) => b.pihak === pihak).reduce((n, b) => Math.max(n, b.nomor), 0) + 1;
}

export function sortedBukti(bukti: Bukti[]): Bukti[] {
  return [...bukti].sort((a, b) => (a.pihak === b.pihak ? a.nomor - b.nomor : a.pihak === "P" ? -1 : 1));
}

export interface MatriksRow {
  klaim: Klaim;
  bukti: Bukti[];
  /** Jumlah bukti berstatus "ada". */
  kuat: number;
  /** Tidak ada satu pun bukti berstatus "ada" untuk klaim ini. */
  celah: boolean;
  sengketa: number;
}

export function matriks(p: Pick<Pembuktian, "klaim" | "bukti">): MatriksRow[] {
  return p.klaim.map((k) => {
    const bukti = sortedBukti(p.bukti.filter((b) => b.klaim.includes(k.id)));
    const kuat = bukti.filter((b) => b.status === "ada").length;
    return { klaim: k, bukti, kuat, celah: kuat === 0, sengketa: bukti.filter((b) => b.status === "sengketa").length };
  });
}

/** Bukti yang belum dikaitkan ke klaim mana pun. */
export function buktiLepas(p: Pick<Pembuktian, "klaim" | "bukti">): Bukti[] {
  const ids = new Set(p.klaim.map((k) => k.id));
  return sortedBukti(p.bukti.filter((b) => !b.klaim.some((id) => ids.has(id))));
}

/** Daftar bukti sebagai teks polos untuk disalin ke berkas persidangan. */
export function daftarBuktiText(p: Pick<Pembuktian, "klaim" | "bukti">, docs: Pick<Doc, "id" | "name">[] = [], judul = ""): string {
  const name = (id: string) => docs.find((d) => d.id === id)?.name ?? "";
  const label = (id: string) => p.klaim.find((k) => k.id === id)?.label ?? "";
  const lines = [`DAFTAR BUKTI${judul ? ` — ${judul}` : ""}`, ""];
  for (const b of sortedBukti(p.bukti)) {
    const sumber = [b.asal, name(b.docId) && `${name(b.docId)}${b.halaman ? ` hal. ${b.halaman}` : ""}`].filter(Boolean).join("; ");
    lines.push(`${kodeBukti(b)}. ${b.uraian || "…"} (${b.jenis || "…"})`);
    if (sumber) lines.push(`     Sumber: ${sumber}`);
    const ks = b.klaim.map(label).filter(Boolean);
    if (ks.length) lines.push(`     Membuktikan: ${ks.join("; ")}`);
    lines.push(`     Status: ${BUKTI_STATUS[b.status].label}`);
  }
  if (p.bukti.length === 0) lines.push("(belum ada bukti)");
  return lines.join("\n");
}
