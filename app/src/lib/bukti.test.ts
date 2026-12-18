import { describe, expect, it } from "vitest";
import { buktiLepas, daftarBuktiText, emptyPembuktian, kodeBukti, matriks, nextNomor, sortedBukti } from "./bukti";
import type { Bukti } from "./types";

const b = (p: Partial<Bukti>): Bukti => ({ id: Math.random().toString(36), pihak: "P", nomor: 1, jenis: "Surat/dokumen", uraian: "", asal: "", docId: "", halaman: "", status: "ada", klaim: [], ...p });

describe("bukti", () => {
  it("kode dan penomoran per pihak", () => {
    const xs = [b({ pihak: "P", nomor: 2 }), b({ pihak: "T", nomor: 1 }), b({ pihak: "P", nomor: 1 })];
    expect(nextNomor(xs, "P")).toBe(3);
    expect(nextNomor(xs, "T")).toBe(2);
    expect(nextNomor([], "T")).toBe(1);
    expect(sortedBukti(xs).map(kodeBukti)).toEqual(["P-1", "P-2", "T-1"]);
  });

  it("matriks menandai celah bila klaim tak punya bukti berstatus ada", () => {
    const p = emptyPembuktian("c1");
    p.bukti = [
      b({ nomor: 1, klaim: ["status"], status: "ada" }),
      b({ nomor: 2, klaim: ["upah", "pesangon"], status: "perlu-salinan" }),
      b({ nomor: 3, klaim: ["upah"], status: "sengketa" }),
    ];
    const rows = Object.fromEntries(matriks(p).map((r) => [r.klaim.id, r]));
    expect(rows.status.celah).toBe(false);
    expect(rows.status.kuat).toBe(1);
    expect(rows.upah.celah).toBe(true);
    expect(rows.upah.bukti.map(kodeBukti)).toEqual(["P-2", "P-3"]);
    expect(rows.upah.sengketa).toBe(1);
    expect(rows.prosedur.bukti).toEqual([]);
    expect(rows.prosedur.celah).toBe(true);
  });

  it("bukti lepas: belum dikaitkan, atau klaimnya sudah dihapus", () => {
    const p = { klaim: [{ id: "status", label: "Status" }], bukti: [b({ nomor: 1, klaim: [] }), b({ nomor: 2, klaim: ["hilang"] }), b({ nomor: 3, klaim: ["status"] })] };
    expect(buktiLepas(p).map(kodeBukti)).toEqual(["P-1", "P-2"]);
  });

  it("daftar bukti memuat kode, sumber halaman, klaim, dan status", () => {
    const p = { klaim: [{ id: "status", label: "Status PKWTT" }], bukti: [b({ nomor: 1, uraian: "PKWT 2024", docId: "d1", halaman: "2", klaim: ["status"] })] };
    const t = daftarBuktiText(p, [{ id: "d1", name: "PKWT.pdf" }], "Budi v. PT Sinar");
    expect(t).toContain("DAFTAR BUKTI — Budi v. PT Sinar");
    expect(t).toContain("P-1. PKWT 2024 (Surat/dokumen)");
    expect(t).toContain("Sumber: PKWT.pdf hal. 2");
    expect(t).toContain("Membuktikan: Status PKWTT");
    expect(daftarBuktiText({ klaim: [], bukti: [] })).toContain("(belum ada bukti)");
  });
});
