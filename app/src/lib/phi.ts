// Modul sidang Pengadilan Hubungan Industrial (PHI): agenda dan tenggat menurut UU 2/2004.
//
// Pasal 57: hukum acara PHI = hukum acara perdata, kecuali diatur khusus dalam UU 2/2004.
// Pasal 81: gugatan diajukan ke PHI di PN yang daerah hukumnya meliputi tempat pekerja bekerja.
// Pasal 83 ayat (1): gugatan tanpa risalah penyelesaian melalui mediasi/konsiliasi wajib
//   dikembalikan hakim kepada penggugat.
// Pasal 89 ayat (1): sidang pertama paling lambat 7 hari kerja sejak penetapan majelis hakim.
// Pasal 103: putusan paling lambat 50 hari kerja sejak sidang pertama.
// Pasal 110: putusan PHI soal hak dan PHK berkekuatan hukum tetap bila tidak diajukan kasasi
//   paling lambat 14 hari kerja (a) sejak dibacakan bagi yang hadir, (b) sejak menerima
//   pemberitahuan putusan bagi yang tidak hadir.
// Hitungan hari kerja memakai konvensi lib/workdays.ts (Senin–Jumat, hari mulai = hari ke-0).

import type { Phi, PhiAgenda } from "./types";
import { countdown, type Countdown } from "./workdays";

export const PHI_AGENDA: Record<PhiAgenda, string> = {
  gugatan: "Pembacaan gugatan",
  jawaban: "Jawaban tergugat",
  replik: "Replik",
  duplik: "Duplik",
  bukti: "Pembuktian surat",
  saksi: "Pemeriksaan saksi",
  kesimpulan: "Kesimpulan",
  putusan: "Pembacaan putusan",
  lainnya: "Lainnya",
};

export const PHI_STATUS: Record<Phi["status"], { label: string; next: string; basis: string }> = {
  berjalan: { label: "Pemeriksaan berjalan", next: "Hadiri setiap sidang, catat agendanya, dan tautkan transkripnya.", basis: "UU 2/2004 Pasal 89 dan 103" },
  putus: { label: "Sudah diputus", next: "Putuskan menerima putusan atau mengajukan kasasi sebelum batas 14 hari kerja.", basis: "UU 2/2004 Pasal 110" },
  kasasi: { label: "Kasasi diajukan", next: "Mahkamah Agung menyelesaikan kasasi perkara hak/PHK paling lama 30 hari kerja sejak permohonan diterima.", basis: "UU 2/2004 Pasal 115" },
  inkracht: { label: "Berkekuatan hukum tetap", next: "Laksanakan putusan; bila tidak dilaksanakan, ajukan permohonan eksekusi ke PN.", basis: "UU 2/2004 Pasal 110 jo. hukum acara perdata (Pasal 57)" },
};

export interface PhiDeadline {
  key: "sidang-pertama" | "putusan" | "kasasi";
  label: string;
  basis: string;
  done: boolean;
  cd: Countdown;
}

export function firstPhiSidang(p: Pick<Phi, "sidang">): string | null {
  return p.sidang.map((s) => s.date).filter(Boolean).sort()[0] ?? null;
}

/** Awal hitungan kasasi: tanggal dibacakan bila hadir, tanggal pemberitahuan bila tidak (Pasal 110). */
export function kasasiStart(p: Pick<Phi, "tanggalPutusan" | "hadirPutusan" | "tanggalPemberitahuan">): string | null {
  return (p.hadirPutusan ? p.tanggalPutusan : p.tanggalPemberitahuan) || null;
}

export function phiDeadlines(p: Phi, today: string): PhiDeadline[] {
  const out: PhiDeadline[] = [];
  const push = (d: Omit<PhiDeadline, "cd">, start: string, days: number) => {
    const cd = countdown(start, days, today, 3);
    if (cd) out.push({ ...d, cd });
  };
  const first = firstPhiSidang(p);
  const diputus = Boolean(p.tanggalPutusan) || p.status !== "berjalan";
  if (p.tanggalPenetapanMajelis) {
    push({ key: "sidang-pertama", label: "Sidang pertama digelar", basis: "UU 2/2004 Pasal 89 ayat (1) (7 hari kerja sejak penetapan majelis)", done: Boolean(first) || diputus }, p.tanggalPenetapanMajelis, 7);
  }
  if (first) {
    push({ key: "putusan", label: "Majelis wajib memutus", basis: "UU 2/2004 Pasal 103 (50 hari kerja sejak sidang pertama)", done: diputus }, first, 50);
  }
  const k = kasasiStart(p);
  if (k) {
    push(
      { key: "kasasi", label: "Batas mengajukan kasasi", basis: `UU 2/2004 Pasal 110 huruf ${p.hadirPutusan ? "a (sejak dibacakan, bagi yang hadir)" : "b (sejak pemberitahuan, bagi yang tidak hadir)"}`, done: p.status === "kasasi" || p.status === "inkracht" },
      k,
      14,
    );
  }
  return out;
}

export function nextPhiDeadline(p: Phi, today: string): PhiDeadline | null {
  return phiDeadlines(p, today).filter((d) => !d.done).sort((a, b) => a.cd.deadline.localeCompare(b.cd.deadline))[0] ?? null;
}
