import { describe, expect, it } from "vitest";
import { kasasiStart, nextPhiDeadline, phiDeadlines } from "./phi";
import type { Phi } from "./types";

const base: Phi = {
  caseId: "c1",
  pengadilan: "PHI pada PN Bandung",
  nomorPerkara: "",
  tanggalGugatan: "2025-04-01",
  tanggalPenetapanMajelis: "2025-04-07",
  majelis: "",
  sidang: [],
  tanggalPutusan: "",
  hadirPutusan: true,
  tanggalPemberitahuan: "",
  amar: "",
  status: "berjalan",
  updatedAt: 0,
};

describe("PHI (UU 2/2004)", () => {
  it("sidang pertama 7 HK sejak penetapan majelis (Pasal 89 ayat (1))", () => {
    expect(phiDeadlines(base, "2025-04-07").map((d) => [d.key, d.cd.deadline])).toEqual([["sidang-pertama", "2025-04-16"]]);
  });

  it("putusan 50 HK sejak sidang pertama (Pasal 103)", () => {
    const p = { ...base, sidang: [{ id: "s1", date: "2025-04-14", agenda: "gugatan" as const, catatan: "", transkripDocId: "" }] };
    const d = phiDeadlines(p, "2025-04-14");
    expect(d.find((x) => x.key === "sidang-pertama")?.done).toBe(true);
    expect(d.find((x) => x.key === "putusan")?.cd.deadline).toBe("2025-06-23");
  });

  it("kasasi 14 HK sejak dibacakan bila hadir, sejak pemberitahuan bila tidak (Pasal 110)", () => {
    const hadir: Phi = { ...base, tanggalPutusan: "2025-06-16", status: "putus" };
    expect(kasasiStart(hadir)).toBe("2025-06-16");
    expect(phiDeadlines(hadir, "2025-06-16").find((x) => x.key === "kasasi")?.cd.deadline).toBe("2025-07-04");

    const absen: Phi = { ...hadir, hadirPutusan: false, tanggalPemberitahuan: "2025-06-23" };
    expect(kasasiStart(absen)).toBe("2025-06-23");
    expect(phiDeadlines(absen, "2025-06-23").find((x) => x.key === "kasasi")?.cd.deadline).toBe("2025-07-11");

    expect(kasasiStart({ ...absen, tanggalPemberitahuan: "" })).toBeNull();
  });

  it("kasasi terpenuhi bila sudah diajukan atau inkracht", () => {
    const p: Phi = { ...base, tanggalPutusan: "2025-06-16", status: "kasasi" };
    expect(phiDeadlines(p, "2025-06-16").find((x) => x.key === "kasasi")?.done).toBe(true);
    expect(nextPhiDeadline(p, "2025-06-16")).toBeNull();
  });
});
