import { describe, expect, it } from "vitest";
import { articles } from "./corpus";
import { REASONS, hitungPesangon, pesangonMonths, upmkMonths } from "./pesangon";

/**
 * Test ini membandingkan tabel di kode dengan teks resmi PP 35/2021 yang ikut
 * dibundel di korpus. Bila ada yang mengubah pengali tanpa mengubah korpus
 * (atau sebaliknya), test ini merah.
 */

const pp35 = articles.filter((a) => a.slug === "pp35-2021");

function textOf(pasal: string): string {
  // "42 ayat (2)" → pasal 42, ayat 2
  const m = pasal.match(/^(\d+)(?: ayat \((\d+)\))?/);
  if (!m) throw new Error(`pasal tidak dikenali: ${pasal}`);
  const art = pp35.find((a) => a.pasal === m[1]);
  if (!art) throw new Error(`Pasal ${m[1]} PP 35/2021 tidak ada di korpus`);
  const flat = (s: string) => s.replace(/\s+/g, " ");
  if (!m[2]) return flat(art.text);
  // Catatan: field `ayat` di korpus v1 hanya memuat baris pertama tiap ayat
  // (bug parser, dicatat untuk korpus v2), jadi potong teks pasal per penanda "(n)".
  const t = flat(art.text);
  // Penanda ayat "(n)" yang bukan rujukan "ayat (n)" / "Pasal 40 ayat (n)".
  const marks = [...t.matchAll(/(?<!ayat )\((\d+)\)\s/g)];
  const i = marks.findIndex((x) => x[1] === m[2]);
  if (i < 0) throw new Error(`ayat ${m[2]} Pasal ${m[1]} tidak ditemukan`);
  return t.slice(marks[i].index, marks[i + 1]?.index);
}

// Angka dibaca dari ejaan dalam kurung — "0,5 (nol koma lima)" — karena digit
// hasil OCR kadang rusak ("I" untuk 1, "O,75" untuk 0,75).
const EJAAN: Record<string, number> = {
  "satu": 1,
  "dua": 2,
  "nol koma lima": 0.5,
  "nol koma tujuh puluh lima": 0.75,
  "satu koma tujuh puluh lima": 1.75,
};

function multiplier(text: string, what: "uang pesangon" | "uang penghargaan masa kerja"): number {
  const m = text.match(new RegExp(`${what} sebesar \\S+ \\(([a-z ]+)\\) kali`, "i"));
  if (!m) return 0;
  const v = EJAAN[m[1].toLowerCase().trim()];
  if (v === undefined) throw new Error(`ejaan tidak dikenal: ${m[1]}`);
  return v;
}

describe("PP 35/2021 Pasal 40 — tabel bulan upah", () => {
  it.each([
    [0, 1], [0.99, 1], [1, 2], [2.5, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7.99, 8], [8, 9], [30, 9],
  ])("masa kerja %s tahun → UP %s bulan", (years, months) => {
    expect(pesangonMonths(years)).toBe(months);
  });

  it.each([
    [2.99, 0], [3, 2], [5.99, 2], [6, 3], [9, 4], [12, 5], [15, 6], [18, 7], [21, 8], [23.99, 8], [24, 10],
  ])("masa kerja %s tahun → UPMK %s bulan", (years, months) => {
    expect(upmkMonths(years)).toBe(months);
  });
});

describe("PP 35/2021 Pasal 41–57 — matriks 23 alasan PHK", () => {
  it("memuat 23 alasan dengan id unik", () => {
    expect(REASONS).toHaveLength(23);
    expect(new Set(REASONS.map((r) => r.id)).size).toBe(23);
  });

  it.each(REASONS.map((r) => [r.id, r] as const))("%s cocok dengan teks korpus", (_id, r) => {
    const t = textOf(r.pasal);
    expect(t.length).toBeGreaterThan(50);
    expect(multiplier(t, "uang pesangon")).toBe(r.up);
    expect(multiplier(t, "uang penghargaan masa kerja")).toBe(r.upmk);
    expect(/uang penggantian hak/i.test(t)).toBe(r.uph);
    expect(/uang pisah/i.test(t)).toBe(r.pisah);
  });
});

describe("hitungPesangon", () => {
  it("efisiensi mencegah kerugian, 4 tahun 3 bulan, upah 5,6 jt", () => {
    const r = hitungPesangon({
      upahPokok: 5_200_000, tunjanganTetap: 400_000, years: 4, months: 3, reasonId: "efisiensi-cegah",
      sisaCutiHari: 5, biayaPulang: 0, pakai15Persen: false, uangPisah: 0,
    });
    expect(r.upah).toBe(5_600_000);
    expect(r.upMonths).toBe(5);
    expect(r.upmkMonthsCount).toBe(2);
    expect(r.up).toBe(28_000_000);
    expect(r.upmk).toBe(11_200_000);
    expect(r.uphCuti).toBe(1_120_000);
    expect(r.total).toBe(40_320_000);
  });

  it("resign hanya UPH + uang pisah", () => {
    const r = hitungPesangon({
      upahPokok: 5_000_000, tunjanganTetap: 0, years: 10, months: 0, reasonId: "resign",
      sisaCutiHari: 0, biayaPulang: 0, pakai15Persen: false, uangPisah: 2_000_000,
    });
    expect(r.up).toBe(0);
    expect(r.upmk).toBe(0);
    expect(r.total).toBe(2_000_000);
  });
});
