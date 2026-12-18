// Modul mediasi Disnaker: tenggat menurut UU 2/2004.
//
// Pasal 4 ayat (4): bila para pihak tidak memilih konsiliasi/arbitrase dalam 7 hari kerja,
//   instansi melimpahkan ke mediator.
// Pasal 10: paling lambat 7 hari kerja setelah pelimpahan, mediator meneliti perkara dan
//   segera mengadakan sidang mediasi.
// Pasal 13 ayat (2): bila tidak sepakat, (b) anjuran tertulis disampaikan paling lambat 10 hari
//   kerja sejak sidang mediasi pertama; (c) para pihak menjawab tertulis paling lambat 10 hari
//   kerja setelah menerima anjuran; (d) yang tidak menjawab dianggap menolak; (e) bila anjuran
//   disetujui, Perjanjian Bersama selesai paling lambat 3 hari kerja sejak disetujui.
// Pasal 14: bila anjuran ditolak, salah satu pihak dapat mengajukan gugatan ke PHI.
// Pasal 15: mediator menyelesaikan tugas paling lambat 30 hari kerja sejak pelimpahan.
// Hitungan hari kerja memakai konvensi lib/workdays.ts (Senin–Jumat, hari mulai = hari ke-0).

import type { Mediasi } from "./types";
import { countdown, type Countdown } from "./workdays";

export const MEDIASI_STATUS: Record<Mediasi["status"], { label: string; next: string; basis: string }> = {
  berjalan: {
    label: "Berjalan",
    next: "Hadiri sidang mediasi dan catat setiap sidang.",
    basis: "UU 2/2004 Pasal 10 dan 13",
  },
  sepakat: {
    label: "Sepakat di mediasi",
    next: "Buat Perjanjian Bersama yang disaksikan mediator, lalu daftarkan ke PHI.",
    basis: "UU 2/2004 Pasal 13 ayat (1)",
  },
  "anjuran-setuju": {
    label: "Anjuran disetujui",
    next: "Mediator membantu membuat Perjanjian Bersama paling lambat 3 hari kerja, lalu daftarkan ke PHI.",
    basis: "UU 2/2004 Pasal 13 ayat (2) huruf e",
  },
  "anjuran-tolak": {
    label: "Anjuran ditolak",
    next: "Siapkan gugatan ke PHI dan lampirkan risalah penyelesaian melalui mediasi.",
    basis: "UU 2/2004 Pasal 14 dan Pasal 83 ayat (1)",
  },
};

export interface MediasiDeadline {
  key: "sidang-pertama" | "anjuran" | "jawaban" | "pb" | "mediator-selesai";
  label: string;
  basis: string;
  /** Sudah terpenuhi, jadi hitung mundur tidak lagi relevan. */
  done: boolean;
  cd: Countdown;
}

export function firstSidang(m: Pick<Mediasi, "sidang">): string | null {
  return [...m.sidang].map((s) => s.date).filter(Boolean).sort()[0] ?? null;
}

/** Daftar tenggat yang sudah bisa dihitung dari data yang diisi. */
export function mediasiDeadlines(m: Mediasi, today: string): MediasiDeadline[] {
  const out: MediasiDeadline[] = [];
  const push = (d: Omit<MediasiDeadline, "cd">, start: string, days: number) => {
    const cd = countdown(start, days, today, 3);
    if (cd) out.push({ ...d, cd });
  };
  const first = firstSidang(m);
  if (m.tanggalPelimpahan) {
    push(
      { key: "sidang-pertama", label: "Mediator meneliti perkara dan menggelar sidang", basis: "UU 2/2004 Pasal 10 (7 hari kerja sejak pelimpahan)", done: Boolean(first) },
      m.tanggalPelimpahan,
      7,
    );
  }
  if (first) {
    push(
      { key: "anjuran", label: "Anjuran tertulis disampaikan bila tidak sepakat", basis: "UU 2/2004 Pasal 13 ayat (2) huruf b (10 hari kerja sejak sidang pertama)", done: Boolean(m.anjuranDiterima) || m.status === "sepakat" },
      first,
      10,
    );
  }
  if (m.anjuranDiterima) {
    push(
      { key: "jawaban", label: "Jawaban tertulis atas anjuran", basis: "UU 2/2004 Pasal 13 ayat (2) huruf c–d (10 hari kerja; tidak menjawab = menolak)", done: m.jawaban !== "belum" },
      m.anjuranDiterima,
      10,
    );
  }
  if (m.jawaban === "setuju" && m.tanggalJawaban) {
    push(
      { key: "pb", label: "Perjanjian Bersama selesai dibuat", basis: "UU 2/2004 Pasal 13 ayat (2) huruf e (3 hari kerja sejak anjuran disetujui)", done: false },
      m.tanggalJawaban,
      3,
    );
  }
  if (m.tanggalPelimpahan) {
    push(
      { key: "mediator-selesai", label: "Mediator menyelesaikan tugas", basis: "UU 2/2004 Pasal 15 (30 hari kerja sejak pelimpahan)", done: m.status !== "berjalan" },
      m.tanggalPelimpahan,
      30,
    );
  }
  return out;
}

/** Tenggat terdekat yang belum terpenuhi, untuk ringkasan perkara. */
export function nextMediasiDeadline(m: Mediasi, today: string): MediasiDeadline | null {
  return mediasiDeadlines(m, today).filter((d) => !d.done).sort((a, b) => a.cd.deadline.localeCompare(b.cd.deadline))[0] ?? null;
}

/** Jawaban yang lewat 10 hari kerja tanpa diisi dianggap menolak (Pasal 13 ayat (2) huruf d). */
export function jawabanDianggapMenolak(m: Mediasi, today: string): boolean {
  if (!m.anjuranDiterima || m.jawaban !== "belum") return false;
  const cd = countdown(m.anjuranDiterima, 10, today);
  return Boolean(cd && cd.left < 0);
}
