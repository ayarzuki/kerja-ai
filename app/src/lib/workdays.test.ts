import { describe, expect, it } from "vitest";
import { addWorkdays, countdown, isWorkday, workdaysBetween } from "./workdays";
import { bipartitCountdown, risalahText, startDate } from "./bipartit";
import type { Bipartit } from "./types";

describe("hari kerja (Senin–Jumat, tanpa libur nasional)", () => {
  it("mengenali akhir pekan", () => {
    expect(isWorkday("2026-12-18")).toBe(true); // Jumat
    expect(isWorkday("2026-12-19")).toBe(false); // Sabtu
    expect(isWorkday("2026-12-20")).toBe(false); // Minggu
  });

  it("hari mulai adalah hari ke-0", () => {
    expect(addWorkdays("2026-12-14", 0)).toBe("2026-12-14");
    expect(addWorkdays("2026-12-14", 1)).toBe("2026-12-15"); // Senin → Selasa
    expect(addWorkdays("2026-12-18", 1)).toBe("2026-12-21"); // Jumat → Senin
  });

  it("30 hari kerja = 6 minggu bila mulai hari kerja", () => {
    expect(addWorkdays("2025-01-06", 30)).toBe("2025-02-17");
    expect(addWorkdays("2025-01-04", 30)).toBe("2025-02-14"); // mulai Sabtu
  });

  it("selisih hari kerja konsisten dengan penambahan", () => {
    expect(workdaysBetween("2025-01-06", "2025-02-17")).toBe(30);
    expect(workdaysBetween("2025-02-17", "2025-01-06")).toBe(-30);
    expect(workdaysBetween("2026-12-18", "2026-12-20")).toBe(0);
  });

  it("menolak tanggal yang tidak valid", () => {
    expect(addWorkdays("18/12/2026", 3)).toBeNull();
    expect(workdaysBetween("", "2026-12-18")).toBeNull();
  });

  it("hitung mundur memberi status", () => {
    expect(countdown("2025-01-06", 30, "2025-01-06")).toEqual({ deadline: "2025-02-17", left: 30, state: "aman" });
    expect(countdown("2025-01-06", 30, "2025-02-10")?.state).toBe("dekat");
    expect(countdown("2025-01-06", 30, "2025-02-17")?.state).toBe("hari-ini");
    expect(countdown("2025-01-06", 30, "2025-02-18")).toMatchObject({ left: -1, state: "lewat" });
  });
});

const bp: Bipartit = {
  caseId: "c1",
  pihakPekerja: "Budi Santoso, Bekasi",
  pihakPengusaha: "PT Sinar Manufaktur Nusantara, Bekasi",
  pokok: "PHK tanpa pesangon",
  status: "berjalan",
  updatedAt: 0,
  meetings: [
    { id: "m2", date: "2025-01-13", place: "Bekasi, ruang HRD", attendees: "", usulanPekerja: "", usulanPengusaha: "", hasil: "Belum sepakat" },
    { id: "m1", date: "2025-01-06", place: "Bekasi", attendees: "Budi, HRD", usulanPekerja: "Pesangon penuh", usulanPengusaha: "Kompensasi PKWT", hasil: "" },
  ],
};

describe("bipartit (UU 2/2004)", () => {
  it("batas 30 hari kerja dihitung dari pertemuan paling awal", () => {
    expect(startDate(bp)).toBe("2025-01-06");
    expect(bipartitCountdown(bp, "2025-01-06")?.deadline).toBe("2025-02-17");
    expect(bipartitCountdown({ meetings: [] }, "2025-01-06")).toBeNull();
  });

  it("risalah memuat isi minimum Pasal 6 ayat (2) huruf a–f", () => {
    const t = risalahText(bp, bp.meetings[1], 1);
    for (const huruf of ["a. Para pihak", "b. Tanggal dan tempat", "c. Pokok masalah", "d. Pendapat para pihak", "e. Kesimpulan atau hasil", "f. Tanggal dan tanda tangan"]) {
      expect(t).toContain(huruf);
    }
    expect(t).toContain("6 Januari 2025, Bekasi");
    expect(t).toContain("PT Sinar Manufaktur Nusantara");
    expect(t).toContain("Pesangon penuh");
    expect(t).toContain("UU 2/2004 Pasal 6");
  });

  it("bagian kosong ditandai, tidak dikarang", () => {
    const t = risalahText(bp, bp.meetings[0], 2);
    expect(t).toContain("Hadir: …");
    expect(t).toMatch(/Pihak pekerja\s+: …/);
  });
});
