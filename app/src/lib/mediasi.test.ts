import { describe, expect, it } from "vitest";
import { jawabanDianggapMenolak, mediasiDeadlines, nextMediasiDeadline } from "./mediasi";
import type { Mediasi } from "./types";

const base: Mediasi = {
  caseId: "c1",
  instansi: "Disnaker Kab. Bekasi",
  nomor: "",
  tanggalCatat: "2025-02-03",
  tanggalPelimpahan: "2025-02-10",
  mediator: "",
  sidang: [],
  anjuranDiterima: "",
  anjuranIsi: "",
  jawaban: "belum",
  tanggalJawaban: "",
  status: "berjalan",
  updatedAt: 0,
};

const keys = (m: Mediasi, today = "2025-02-10") => mediasiDeadlines(m, today).map((d) => [d.key, d.cd.deadline, d.done]);

describe("mediasi (UU 2/2004)", () => {
  it("pelimpahan memberi tenggat sidang 7 HK (Pasal 10) dan selesai 30 HK (Pasal 15)", () => {
    expect(keys(base)).toEqual([
      ["sidang-pertama", "2025-02-19", false],
      ["mediator-selesai", "2025-03-24", false],
    ]);
  });

  it("sidang pertama memicu tenggat anjuran 10 HK (Pasal 13 ayat (2) huruf b)", () => {
    const m = { ...base, sidang: [{ id: "s2", date: "2025-02-24", catatan: "" }, { id: "s1", date: "2025-02-17", catatan: "" }] };
    const d = mediasiDeadlines(m, "2025-02-17");
    expect(d.find((x) => x.key === "sidang-pertama")?.done).toBe(true);
    expect(d.find((x) => x.key === "anjuran")?.cd.deadline).toBe("2025-03-03");
  });

  it("anjuran diterima memicu tenggat jawaban 10 HK; tak dijawab = menolak (huruf c–d)", () => {
    const m = { ...base, anjuranDiterima: "2025-03-03" };
    expect(mediasiDeadlines(m, "2025-03-03").find((x) => x.key === "jawaban")?.cd.deadline).toBe("2025-03-17");
    expect(jawabanDianggapMenolak(m, "2025-03-17")).toBe(false);
    expect(jawabanDianggapMenolak(m, "2025-03-18")).toBe(true);
    expect(jawabanDianggapMenolak({ ...m, jawaban: "tolak" }, "2025-03-18")).toBe(false);
  });

  it("anjuran disetujui memicu tenggat PB 3 HK (huruf e)", () => {
    const m: Mediasi = { ...base, anjuranDiterima: "2025-03-03", jawaban: "setuju", tanggalJawaban: "2025-03-07", status: "anjuran-setuju" };
    expect(mediasiDeadlines(m, "2025-03-07").find((x) => x.key === "pb")?.cd.deadline).toBe("2025-03-12");
  });

  it("tenggat terdekat yang belum terpenuhi untuk ringkasan", () => {
    expect(nextMediasiDeadline(base, "2025-02-10")?.key).toBe("sidang-pertama");
    expect(nextMediasiDeadline({ ...base, tanggalPelimpahan: "" }, "2025-02-10")).toBeNull();
  });
});
