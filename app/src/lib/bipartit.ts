// Modul bipartit: tenggat dan risalah menurut UU 2/2004.
//
// Pasal 3 ayat (2): bipartit paling lama 30 hari kerja sejak tanggal dimulainya perundingan.
// Pasal 3 ayat (3): bila dalam jangka itu salah satu pihak menolak berunding, atau sudah
//   berunding tetapi tidak sepakat, bipartit dianggap gagal.
// Pasal 4 ayat (1): bila gagal, perselisihan dicatatkan ke instansi ketenagakerjaan dengan
//   bukti upaya bipartit (risalah).
// Pasal 6: setiap perundingan dibuat risalah yang ditandatangani para pihak, sekurang-kurangnya
//   memuat huruf a–f (lihat `risalahText`).
// Pasal 7: bila sepakat, dibuat Perjanjian Bersama dan didaftarkan ke PHI.

import type { Bipartit, BipartitMeeting } from "./types";
import { countdown, type Countdown } from "./workdays";

export const BIPARTIT_HARI_KERJA = 30;

export const BIPARTIT_STATUS: Record<Bipartit["status"], { label: string; next: string; basis: string }> = {
  berjalan: {
    label: "Berjalan",
    next: "Catat setiap pertemuan dan buat risalahnya.",
    basis: "UU 2/2004 Pasal 3 ayat (2) dan Pasal 6",
  },
  sepakat: {
    label: "Sepakat",
    next: "Buat Perjanjian Bersama, tanda tangani, lalu daftarkan ke PHI di PN wilayah para pihak.",
    basis: "UU 2/2004 Pasal 7",
  },
  gagal: {
    label: "Gagal (tidak sepakat)",
    next: "Catatkan perselisihan ke Disnaker setempat dengan melampirkan risalah bipartit.",
    basis: "UU 2/2004 Pasal 3 ayat (3) dan Pasal 4 ayat (1)",
  },
  ditolak: {
    label: "Gagal (ditolak berunding)",
    next: "Simpan bukti ajakan berunding (surat, pesan, tanda terima), lalu catatkan ke Disnaker.",
    basis: "UU 2/2004 Pasal 3 ayat (3) dan Pasal 4 ayat (1)",
  },
};

export function sortedMeetings(b: Pick<Bipartit, "meetings">): BipartitMeeting[] {
  return [...b.meetings].sort((x, y) => x.date.localeCompare(y.date));
}

/** Tanggal dimulainya perundingan = pertemuan paling awal. */
export function startDate(b: Pick<Bipartit, "meetings">): string | null {
  return sortedMeetings(b)[0]?.date || null;
}

export function bipartitCountdown(b: Pick<Bipartit, "meetings">, today: string): Countdown | null {
  const start = startDate(b);
  return start ? countdown(start, BIPARTIT_HARI_KERJA, today) : null;
}

export function tgl(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso || "…";
  const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `${+m[3]} ${bulan[+m[2] - 1]} ${m[1]}`;
}

const blank = (s: string | undefined) => (s && s.trim() ? s.trim() : "…");

/**
 * Risalah satu perundingan bipartit dengan isi minimum UU 2/2004 Pasal 6 ayat (2) huruf a–f.
 * Teks biasa agar bisa disalin ke pengolah kata; bagian kosong ditandai "…".
 */
export function risalahText(b: Bipartit, meeting: BipartitMeeting, ke: number): string {
  return [
    "RISALAH PERUNDINGAN BIPARTIT",
    `Perundingan ke-${ke}`,
    "",
    "a. Para pihak",
    `   Pihak pekerja    : ${blank(b.pihakPekerja)}`,
    `   Pihak pengusaha  : ${blank(b.pihakPengusaha)}`,
    "",
    "b. Tanggal dan tempat perundingan",
    `   ${tgl(meeting.date)}, ${blank(meeting.place)}`,
    `   Hadir: ${blank(meeting.attendees)}`,
    "",
    "c. Pokok masalah atau alasan perselisihan",
    `   ${blank(b.pokok)}`,
    "",
    "d. Pendapat para pihak",
    `   Pihak pekerja    : ${blank(meeting.usulanPekerja)}`,
    `   Pihak pengusaha  : ${blank(meeting.usulanPengusaha)}`,
    "",
    "e. Kesimpulan atau hasil perundingan",
    `   ${blank(meeting.hasil)}`,
    "",
    "f. Tanggal dan tanda tangan para pihak",
    `   ${blank(meeting.place).split(",")[0]}, ${tgl(meeting.date)}`,
    "",
    "   Pihak pekerja,                    Pihak pengusaha,",
    "",
    "",
    "   (______________________)          (______________________)",
    "",
    "Dasar: UU 2/2004 Pasal 6. Risalah ini dibuat dengan Kerja AI dan perlu diperiksa para pihak sebelum ditandatangani.",
  ].join("\n");
}
