import { describe, expect, it } from "vitest";
import { butirDariPesangon, emptyPb, pbKurang, pbText, totalPb } from "./perjanjian";
import { hitungPesangon } from "./pesangon";
import type { Bipartit, Mediasi } from "./types";

const bp: Bipartit = { caseId: "c1", pihakPekerja: "Budi Santoso, Bekasi", pihakPengusaha: "PT Sinar Manufaktur Nusantara, Bekasi", pokok: "PHK tanpa pesangon", status: "gagal", meetings: [], updatedAt: 0 };
const md: Mediasi = { caseId: "c1", instansi: "", nomor: "", tanggalCatat: "", tanggalPelimpahan: "", mediator: "Siti Aminah", sidang: [], anjuranDiterima: "", anjuranIsi: "", jawaban: "belum", tanggalJawaban: "", status: "sepakat" as Mediasi["status"], updatedAt: 0 };

describe("Perjanjian Bersama", () => {
  it("diisi dari data bipartit dan mediasi", () => {
    expect(emptyPb("c1", { ...bp, status: "sepakat" }, md)).toMatchObject({ forum: "bipartit", pihakPekerja: "Budi Santoso, Bekasi", pokok: "PHK tanpa pesangon" });
    expect(emptyPb("c1", bp, md)).toMatchObject({ forum: "mediasi", mediator: "Siti Aminah" });
  });

  it("butir dari kalkulator pesangon melewati baris nol dan membawa pasal", () => {
    const r = hitungPesangon({ upahPokok: 5_000_000, tunjanganTetap: 0, years: 4, months: 0, reasonId: "efisiensi-cegah", sisaCutiHari: 0, biayaPulang: 0, pakai15Persen: false, uangPisah: 0 });
    let n = 0;
    const butir = butirDariPesangon(r, () => `b${++n}`);
    expect(butir.map((b) => b.nominal)).toEqual([25_000_000, 10_000_000]);
    expect(butir[0].uraian).toContain("PP 35/2021 Pasal 40 ayat (2)");
    expect(totalPb(butir)).toBe(35_000_000);
  });

  it("teks PB memuat para pihak, butir, total, saksi mediator, dan dasar Pasal 7", () => {
    const pb = { ...emptyPb("c1", bp, md), tempat: "Bekasi", tanggal: "2025-03-10", tanggalBayar: "2025-03-20", caraBayar: "transfer", pengadilan: "PHI pada PN Bandung", butir: [{ id: "1", uraian: "Hubungan kerja berakhir 31 Maret 2025", nominal: 0 }, { id: "2", uraian: "Uang pesangon", nominal: 25_000_000 }] };
    const t = pbText(pb);
    expect(t).toContain("PERJANJIAN BERSAMA");
    expect(t).toContain("Pada 10 Maret 2025, bertempat di Bekasi");
    expect(t).toContain("1. PT Sinar Manufaktur Nusantara, Bekasi, selanjutnya disebut PIHAK PERTAMA");
    expect(t).toContain("1. Hubungan kerja berakhir 31 Maret 2025\n2. Uang pesangon: Rp25.000.000");
    expect(t).toContain("3. Jumlah yang dibayarkan PIHAK PERTAMA kepada PIHAK KEDUA seluruhnya Rp25.000.000, dibayar paling lambat 20 Maret 2025");
    expect(t).toContain("4. Perjanjian Bersama ini mengikat");
    expect(t).toContain("5. Perjanjian Bersama ini didaftarkan pada PHI pada PN Bandung");
    expect(t).toContain("Disaksikan oleh mediator");
    expect(t).toContain("(Siti Aminah)");
    expect(pbKurang(pb)).toEqual([]);
  });

  it("menandai bagian yang masih kosong", () => {
    const t = pbText(emptyPb("c1"));
    expect(t).toContain("1. …");
    expect(t).not.toContain("Disaksikan oleh mediator");
    expect(pbKurang(emptyPb("c1"))).toEqual(["Pihak pengusaha", "Pihak pekerja", "Tempat dan tanggal", "Pokok perselisihan", "Butir kesepakatan", "PHI tempat pendaftaran"]);
  });
});
