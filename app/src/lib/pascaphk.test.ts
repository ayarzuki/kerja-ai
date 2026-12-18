import { describe, expect, it } from "vitest";
import { DEFAULT_INPUT, addWorkdays, buildTimeline, hitungJkp, parseDate, pphJht, pphPesangon } from "./pascaphk";

const base = { ...DEFAULT_INPUT, upahPokok: 6_000_000, tunjanganTetap: 0, upahBpjs: 0, masaIur: 24, iurBerturut: true };

describe("JKP — rezim per tanggal PHK", () => {
  it("PHK sejak 7 Feb 2025 memakai PP 6/2025: 60% × 6 bulan, batas upah Rp5 jt", () => {
    const r = hitungJkp({ ...base, tanggalPhk: "2025-02-07" });
    expect(r.regime).toBe("pp6-2025");
    expect(r.upahDasar).toBe(5_000_000);
    expect(r.monthly).toBe(3_000_000);
    expect(r.total).toBe(18_000_000);
  });

  it("PHK sebelum 7 Feb 2025 memakai PP 37/2021 asli: 45% × 3 + 25% × 3", () => {
    const r = hitungJkp({ ...base, tanggalPhk: "2025-02-06" });
    expect(r.regime).toBe("pp37-2021");
    expect(r.monthly).toBe(2_250_000);
    expect(r.total).toBe(5_000_000 * (0.45 * 3 + 0.25 * 3));
  });

  it("syarat 6 bulan berturut-turut hanya berlaku di rezim lama", () => {
    expect(hitungJkp({ ...base, tanggalPhk: "2024-12-01", iurBerturut: false }).eligible).toBe(false);
    expect(hitungJkp({ ...base, tanggalPhk: "2025-06-01", iurBerturut: false }).eligible).toBe(true);
  });

  it("masa iur kurang dari 12 bulan tidak memenuhi syarat", () => {
    expect(hitungJkp({ ...base, tanggalPhk: "2025-06-01", masaIur: 11 }).eligible).toBe(false);
  });

  it("PKWT yang habis sesuai jangka waktu dan resign tidak dijamin", () => {
    expect(hitungJkp({ ...base, status: "pkwt-habis" }).eligible).toBe(false);
    expect(hitungJkp({ ...base, reasonId: "resign" }).eligible).toBe(false);
  });
});

describe("PP 68/2009 — PPh 21 final", () => {
  it("pesangon: 0% s.d. 50 jt, 5% s.d. 100 jt, 15% s.d. 500 jt, 25% di atasnya", () => {
    expect(pphPesangon(50_000_000).tax).toBe(0);
    expect(pphPesangon(100_000_000).tax).toBe(2_500_000);
    expect(pphPesangon(500_000_000).tax).toBe(2_500_000 + 60_000_000);
    expect(pphPesangon(600_000_000).tax).toBe(2_500_000 + 60_000_000 + 25_000_000);
  });

  it("JHT sekaligus: 0% s.d. 50 jt, 5% di atasnya", () => {
    expect(pphJht(50_000_000).tax).toBe(0);
    expect(pphJht(80_000_000).tax).toBe(1_500_000);
  });
});

describe("hari kerja", () => {
  it("melewati Sabtu–Minggu", () => {
    const fri = parseDate("2026-12-18")!; // Jumat
    expect(addWorkdays(fri, 1).toISOString().slice(0, 10)).toBe(new Date(2026, 11, 21).toISOString().slice(0, 10));
    expect(addWorkdays(fri, 5).getDay()).toBe(5);
  });
});

describe("lini masa pasca-PHK", () => {
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const timeline = (tanggalPhk: string, menolakPhk = false) => {
    const i = { ...base, tanggalPhk, tanggalSurat: "", menolakPhk };
    return buildTimeline(i, hitungJkp(i));
  };

  it("batas klaim JKP 6 bulan untuk PHK sejak 7 Feb 2025 (PP 6/2025 Pasal 40 huruf a)", () => {
    const jkp = timeline("2025-06-01").find((m) => m.id === "jkp")!;
    expect(ymd(jkp.date)).toBe(ymd(new Date(2025, 11, 1)));
    expect(jkp.basis).toContain("PP 6/2025");
  });

  it("batas klaim JKP 3 bulan untuk PHK sebelum 7 Feb 2025 (PP 37/2021 Pasal 40 huruf a)", () => {
    const jkp = timeline("2024-12-01").find((m) => m.id === "jkp")!;
    expect(ymd(jkp.date)).toBe(ymd(new Date(2025, 2, 1)));
    expect(jkp.basis).toContain("PP 37/2021");
  });

  it("JKN menyebut bukti PHK, dan iuran tetap dibayar selama perselisihan", () => {
    expect(timeline("2025-06-01").find((m) => m.id === "jkn")!.detail).toContain("bukti PHK");
    expect(timeline("2025-06-01", true).find((m) => m.id === "jkn")!.detail).toContain("berkekuatan hukum tetap");
  });
});
