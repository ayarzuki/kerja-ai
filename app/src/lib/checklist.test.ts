import { describe, expect, it } from "vitest";
import { autoTenggat, checklistText, defaultItems, effectiveTenggat, progress, TEMPLATE } from "./checklist";
import { articles } from "./corpus";
import type { Bipartit, Mediasi, Phi } from "./types";

const bp: Bipartit = { caseId: "c1", pihakPekerja: "", pihakPengusaha: "", pokok: "", status: "berjalan", meetings: [{ id: "m1", date: "2025-01-06", place: "", attendees: "", usulanPekerja: "", usulanPengusaha: "", hasil: "" }], updatedAt: 0 };
const md: Mediasi = { caseId: "c1", instansi: "", nomor: "", tanggalCatat: "", tanggalPelimpahan: "", mediator: "", sidang: [], anjuranDiterima: "2025-03-03", anjuranIsi: "", jawaban: "belum", tanggalJawaban: "", status: "berjalan", updatedAt: 0 };
const ps: Phi = { caseId: "c1", pengadilan: "", nomorPerkara: "", tanggalGugatan: "", tanggalPenetapanMajelis: "", majelis: "", sidang: [], tanggalPutusan: "2025-06-02", hadirPutusan: true, tanggalPemberitahuan: "", amar: "", status: "putus", updatedAt: 0 };

describe("checklist", () => {
  it("templat mencakup empat tahap dan setiap dasar pasal ada di korpus", () => {
    const items = defaultItems();
    expect(new Set(items.map((i) => i.tahap))).toEqual(new Set(["phk", "bipartit", "mediasi", "phi"]));
    for (const t of TEMPLATE.filter((t) => t.basis)) {
      const m = t.basis.match(/^(UU \d+\/\d{4}|PP \d+\/\d{4}) Pasal (\d+[A-Z]?)/);
      expect(m, t.basis).not.toBeNull();
      expect(articles.some((a) => a.reg === m![1] && a.pasal === m![2]), t.basis).toBe(true);
    }
  });

  it("tenggat otomatis diambil dari modul bipartit, mediasi, dan PHI", () => {
    const data = { bipartit: bp, mediasi: md, phi: ps };
    expect(autoTenggat("bp-30", data, "2025-01-06")).toBe("2025-02-17");
    expect(autoTenggat("md-jawaban", data, "2025-03-03")).toBe("2025-03-17");
    expect(autoTenggat("ps-kasasi", data, "2025-06-02")).toBe("2025-06-20");
    expect(autoTenggat("phk-pk", data, "2025-01-06")).toBeNull();
    expect(autoTenggat("bp-30", {}, "2025-01-06")).toBeNull();
  });

  it("tenggat manual mengalahkan tenggat otomatis", () => {
    const item = { ...defaultItems().find((i) => i.id === "bp-30")!, tenggat: "2025-02-01" };
    expect(effectiveTenggat(item, { bipartit: bp }, "2025-01-06")).toEqual({ date: "2025-02-01", auto: false });
    expect(effectiveTenggat({ ...item, tenggat: "" }, { bipartit: bp }, "2025-01-06")).toEqual({ date: "2025-02-17", auto: true });
  });

  it("progres dan teks ekspor", () => {
    const items = defaultItems().map((i) => (i.id === "phk-surat" ? { ...i, done: true, pic: "Budi" } : i));
    expect(progress(items, "phk")).toEqual({ done: 1, total: 4 });
    const t = checklistText(items, { bipartit: bp }, "2025-01-06", "Budi");
    expect(t).toContain("CHECKLIST PERKARA — Budi");
    expect(t).toContain("PHK (1/4)");
    expect(t).toContain("[x] Surat pemberitahuan PHK");
    expect(t).toContain("PJ: Budi");
    expect(t).toContain("tenggat 2025-02-17 (otomatis)");
    expect(t).toContain("Dasar: PP 35/2021 Pasal 37");
  });
});
