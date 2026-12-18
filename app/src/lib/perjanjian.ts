// Perjanjian Bersama (PB) menurut UU 2/2004.
//
// Pasal 7 ayat (1): bila bipartit sepakat, dibuat PB yang ditandatangani para pihak.
// Pasal 7 ayat (2): PB mengikat, menjadi hukum, dan wajib dilaksanakan para pihak.
// Pasal 7 ayat (3): PB wajib didaftarkan pada PHI di PN wilayah para pihak mengadakan PB.
// Pasal 7 ayat (4): PB yang didaftar diberi akta bukti pendaftaran.
// Pasal 7 ayat (5)–(6): bila tidak dilaksanakan, pihak yang dirugikan memohon eksekusi.
// Pasal 13 ayat (1): PB hasil mediasi ditandatangani para pihak dan disaksikan mediator.

import type { Bipartit, Mediasi, PbButir, PerjanjianBersama } from "./types";
import type { PesangonResult } from "./pesangon";
import { tgl } from "./bipartit";

export const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function emptyPb(caseId: string, bp?: Bipartit | null, md?: Mediasi | null): Omit<PerjanjianBersama, "updatedAt"> {
  return {
    caseId,
    forum: md && bp?.status !== "sepakat" ? "mediasi" : "bipartit",
    tempat: "",
    tanggal: "",
    pihakPekerja: bp?.pihakPekerja ?? "",
    pihakPengusaha: bp?.pihakPengusaha ?? "",
    mediator: md?.mediator ?? "",
    pokok: bp?.pokok ?? "",
    butir: [],
    tanggalBayar: "",
    caraBayar: "",
    pengadilan: "",
  };
}

export function totalPb(butir: PbButir[]): number {
  return butir.reduce((s, b) => s + Math.max(0, b.nominal || 0), 0);
}

/** Butir PB dari hasil kalkulator pesangon; baris bernilai 0 dilewati. */
export function butirDariPesangon(r: PesangonResult, newId: () => string): PbButir[] {
  return r.lines.filter((l) => l.amount > 0).map((l) => ({ id: newId(), uraian: `${l.label} (${l.pasal})`, nominal: Math.round(l.amount) }));
}

const blank = (s: string | undefined) => (s && s.trim() ? s.trim() : "…");

/** Draf PB sebagai teks biasa. Bagian kosong ditandai "…"; perlu diperiksa para pihak sebelum ditandatangani. */
export function pbText(pb: Omit<PerjanjianBersama, "updatedAt">): string {
  const total = totalPb(pb.butir);
  const lines = [
    "PERJANJIAN BERSAMA",
    "",
    `Pada ${tgl(pb.tanggal)}, bertempat di ${blank(pb.tempat)}, yang bertanda tangan di bawah ini:`,
    "",
    `1. ${blank(pb.pihakPengusaha)}, selanjutnya disebut PIHAK PERTAMA (pengusaha);`,
    `2. ${blank(pb.pihakPekerja)}, selanjutnya disebut PIHAK KEDUA (pekerja/buruh).`,
    "",
    `Para pihak telah menyelesaikan perselisihan hubungan industrial mengenai: ${blank(pb.pokok)},`,
    pb.forum === "mediasi"
      ? `melalui mediasi dengan mediator ${blank(pb.mediator)}, dan sepakat sebagai berikut:`
      : "melalui perundingan bipartit, dan sepakat sebagai berikut:",
    "",
  ];
  if (pb.butir.length === 0) lines.push("1. …");
  pb.butir.forEach((b, i) => lines.push(`${i + 1}. ${blank(b.uraian)}${b.nominal > 0 ? `: ${rupiah(b.nominal)}` : ""}`));
  const n = Math.max(pb.butir.length, 1);
  if (total > 0) {
    lines.push(`${n + 1}. Jumlah yang dibayarkan PIHAK PERTAMA kepada PIHAK KEDUA seluruhnya ${rupiah(total)}, dibayar paling lambat ${tgl(pb.tanggalBayar)} dengan cara ${blank(pb.caraBayar)}.`);
  }
  const m = n + (total > 0 ? 2 : 1);
  lines.push(
    `${m}. Perjanjian Bersama ini mengikat dan menjadi hukum serta wajib dilaksanakan oleh para pihak (UU 2/2004 Pasal 7 ayat (2)).`,
    `${m + 1}. Perjanjian Bersama ini didaftarkan pada ${blank(pb.pengadilan)} (UU 2/2004 Pasal 7 ayat (3)).`,
    "",
    `${blank(pb.tempat).split(",")[0]}, ${tgl(pb.tanggal)}`,
    "",
    "   PIHAK PERTAMA,                    PIHAK KEDUA,",
    "",
    "",
    "   (______________________)          (______________________)",
  );
  if (pb.forum === "mediasi") {
    lines.push("", "   Disaksikan oleh mediator,", "", "", `   (${pb.mediator.trim() || "______________________"})`);
  }
  lines.push(
    "",
    `Dasar: UU 2/2004 Pasal 7${pb.forum === "mediasi" ? " dan Pasal 13 ayat (1)" : ""}. Draf ini dibuat dengan Kerja AI dan perlu diperiksa para pihak sebelum ditandatangani.`,
  );
  return lines.join("\n");
}

/** Bagian yang masih kosong di PB, untuk ditampilkan sebelum dicetak. */
export function pbKurang(pb: Omit<PerjanjianBersama, "updatedAt">): string[] {
  const out: string[] = [];
  if (!pb.pihakPengusaha.trim()) out.push("Pihak pengusaha");
  if (!pb.pihakPekerja.trim()) out.push("Pihak pekerja");
  if (!pb.tempat.trim() || !pb.tanggal) out.push("Tempat dan tanggal");
  if (!pb.pokok.trim()) out.push("Pokok perselisihan");
  if (pb.butir.length === 0) out.push("Butir kesepakatan");
  if (totalPb(pb.butir) > 0 && !pb.tanggalBayar) out.push("Tanggal pembayaran");
  if (pb.forum === "mediasi" && !pb.mediator.trim()) out.push("Nama mediator (saksi)");
  if (!pb.pengadilan.trim()) out.push("PHI tempat pendaftaran");
  return out;
}

export const LANGKAH_PENDAFTARAN: { judul: string; isi: string; basis: string }[] = [
  { judul: "Tanda tangani PB", isi: "Para pihak menandatangani PB; untuk hasil mediasi, mediator ikut menyaksikan.", basis: "UU 2/2004 Pasal 7 ayat (1), Pasal 13 ayat (1)" },
  { judul: "Daftarkan ke PHI", isi: "Daftarkan PB ke PHI pada Pengadilan Negeri di wilayah para pihak mengadakan PB. Syarat berkas bisa berbeda per pengadilan; tanyakan ke kepaniteraan PHI setempat.", basis: "UU 2/2004 Pasal 7 ayat (3)" },
  { judul: "Simpan akta bukti pendaftaran", isi: "PB yang sudah didaftar diberi akta bukti pendaftaran, yang menjadi bagian tak terpisahkan dari PB.", basis: "UU 2/2004 Pasal 7 ayat (4)" },
  { judul: "Bila PB tidak dilaksanakan", isi: "Pihak yang dirugikan dapat memohon penetapan eksekusi ke PHI tempat PB didaftar, atau lewat PHI di domisili pemohon untuk diteruskan.", basis: "UU 2/2004 Pasal 7 ayat (5)–(6)" },
];
