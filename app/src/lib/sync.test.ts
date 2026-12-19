import { describe, expect, it } from "vitest";
import { applyCaseBundle, bundleHash, caseBundle, caseLocalKeys, planSync, removeCase, type RemoteMeta } from "./sync";
import type { WorkspaceData } from "./backup";
import type { Case } from "./types";

const meta = (caseId: string, rev: number, deleted = false): RemoteMeta => ({ caseId, rev, title: "", size: 0, updatedAt: 0, deleted });

function ws(): WorkspaceData {
  return {
    cases: [{ id: "c1", title: "A" } as Case, { id: "c2", title: "B" } as Case],
    docs: [{ id: "d1", caseId: "c1" } as WorkspaceData["docs"][number], { id: "d2", caseId: "c2" } as WorkspaceData["docs"][number]],
    chats: [], timeline: [], drafts: [], bipartit: [{ caseId: "c1" } as WorkspaceData["bipartit"][number]], mediasi: [], phi: [], pembuktian: [], checklists: [], perjanjian: [],
    activeCaseId: "c1", settings: {} as WorkspaceData["settings"],
  };
}

describe("planSync", () => {
  const known = { c1: { rev: 2, hash: "h1" } };
  it("perkara baru diunggah, perkara server yang belum ada ditarik", () => {
    expect(planSync([{ id: "c9", hash: "x" }], {}, [meta("c8", 1)])).toEqual([{ kind: "push", caseId: "c9", baseRev: 0 }, { kind: "pull", caseId: "c8" }]);
  });
  it("hanya lokal berubah → push; hanya server → pull; keduanya → konflik; tidak ada → kosong", () => {
    expect(planSync([{ id: "c1", hash: "h2" }], known, [meta("c1", 2)])).toEqual([{ kind: "push", caseId: "c1", baseRev: 2 }]);
    expect(planSync([{ id: "c1", hash: "h1" }], known, [meta("c1", 3)])).toEqual([{ kind: "pull", caseId: "c1" }]);
    expect(planSync([{ id: "c1", hash: "h2" }], known, [meta("c1", 3)])[0].kind).toBe("conflict");
    expect(planSync([{ id: "c1", hash: "h1" }], known, [meta("c1", 2)])).toEqual([]);
  });
  it("perkara yang sama di dua perangkat tanpa riwayat sinkron dianggap konflik", () => {
    expect(planSync([{ id: "c1", hash: "h" }], {}, [meta("c1", 1)])[0].kind).toBe("conflict");
  });
  it("penghapusan: lokal dihapus → hapus di server; server dihapus → hapus lokal bila tidak diubah", () => {
    expect(planSync([], known, [meta("c1", 2)])).toEqual([{ kind: "delete-remote", caseId: "c1", baseRev: 2 }]);
    expect(planSync([], known, [meta("c1", 4)])).toEqual([{ kind: "pull", caseId: "c1" }]);
    expect(planSync([{ id: "c1", hash: "h1" }], known, [meta("c1", 3, true)])).toEqual([{ kind: "delete-local", caseId: "c1" }]);
    expect(planSync([{ id: "c1", hash: "h2" }], known, [meta("c1", 3, true)])).toEqual([{ kind: "push", caseId: "c1", baseRev: 3 }]);
    expect(planSync([], known, [meta("c1", 3, true)])).toEqual([{ kind: "forget", caseId: "c1" }]);
  });
});

describe("bundle perkara", () => {
  it("hanya memuat baris dan data modul milik perkara itu", async () => {
    const local = { "kerja/args/c1": "[1]", "kerja/args/c2": "[2]", "kerja/segments/d1": "[]", "kerja/segments/d2": "[]" };
    const b = caseBundle(ws(), local, "c1")!;
    expect(b.rows.docs.map((d) => d.id)).toEqual(["d1"]);
    expect(b.rows.bipartit).toHaveLength(1);
    expect(Object.keys(b.local).sort()).toEqual(["kerja/args/c1", "kerja/segments/d1"]);
    expect(caseLocalKeys("c1", ["d1"])).toContain("kerja/analysis/c1");
    expect(await bundleHash(b)).toBe(await bundleHash(JSON.parse(JSON.stringify(b))));
  });
  it("applyCaseBundle mengganti baris perkara tanpa menyentuh perkara lain; removeCase membersihkan", () => {
    const w = ws();
    const b = caseBundle(w, {}, "c1")!;
    b.case = { ...b.case, title: "A baru" };
    b.rows.docs = [];
    const out = applyCaseBundle(w, b);
    expect(out.cases.find((c) => c.id === "c1")!.title).toBe("A baru");
    expect(out.docs.map((d) => d.id)).toEqual(["d2"]);
    const gone = removeCase(out, "c1");
    expect(gone.cases.map((c) => c.id)).toEqual(["c2"]);
    expect(gone.bipartit).toEqual([]);
    expect(gone.activeCaseId).toBe("c2");
  });
});
