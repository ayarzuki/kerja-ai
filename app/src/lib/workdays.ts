// Hitung hari kerja untuk tenggat UU 2/2004 (bipartit, mediasi, PHI).
//
// Konvensi (lihat docs/LEGAL-SOURCES.md):
// - Hari kerja = Senin–Jumat. Hari libur nasional dan cuti bersama BELUM dihitung,
//   jadi tenggat yang ditampilkan bisa lebih awal dari tenggat sebenarnya.
// - Hari mulai (mis. tanggal perundingan pertama) adalah hari ke-0; hitungan dimulai
//   hari kerja berikutnya. Undang-undang tidak merinci ini, jadi tandai sebagai konvensi.
// Semua tanggal berupa string "YYYY-MM-DD" dan dihitung dalam UTC agar tidak bergeser
// karena zona waktu browser.

const DAY = 86_400_000;

function parse(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(t) ? null : t;
}

function fmt(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

export function isWorkday(iso: string): boolean {
  const t = parse(iso);
  if (t === null) return false;
  const d = new Date(t).getUTCDay();
  return d !== 0 && d !== 6;
}

/** Tanggal setelah `n` hari kerja dihitung sejak `start` (hari ke-0). */
export function addWorkdays(start: string, n: number): string | null {
  let t = parse(start);
  if (t === null || n < 0) return null;
  let left = n;
  while (left > 0) {
    t += DAY;
    const d = new Date(t).getUTCDay();
    if (d !== 0 && d !== 6) left--;
  }
  return fmt(t);
}

/**
 * Jumlah hari kerja dari `a` (tidak dihitung) sampai `b` (dihitung).
 * Negatif bila `b` sebelum `a`.
 */
export function workdaysBetween(a: string, b: string): number | null {
  const ta = parse(a);
  const tb = parse(b);
  if (ta === null || tb === null) return null;
  if (tb < ta) return -(workdaysBetween(b, a) ?? 0);
  let n = 0;
  for (let t = ta + DAY; t <= tb; t += DAY) {
    const d = new Date(t).getUTCDay();
    if (d !== 0 && d !== 6) n++;
  }
  return n;
}

/** Tanggal hari ini menurut jam perangkat, sebagai "YYYY-MM-DD". */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface Countdown {
  deadline: string;
  /** Sisa hari kerja sampai tenggat (0 = hari ini tenggat; negatif = lewat). */
  left: number;
  state: "aman" | "dekat" | "hari-ini" | "lewat";
}

export function countdown(start: string, days: number, today: string, warnAt = 5): Countdown | null {
  const deadline = addWorkdays(start, days);
  if (!deadline) return null;
  const left = workdaysBetween(today, deadline);
  if (left === null) return null;
  const state = left < 0 ? "lewat" : left === 0 ? "hari-ini" : left <= warnAt ? "dekat" : "aman";
  return { deadline, left, state };
}
