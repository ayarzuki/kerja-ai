import { describe, expect, it } from "vitest";
import { applyBackup, applyLocal, buildBackup, collectLocal, mergePreview, parseBackup, type WorkspaceData } from "./backup";
import { DEFAULT_SETTINGS } from "./ai";

function ws(over: Partial<WorkspaceData> = {}): WorkspaceData {
  return {
    cases: [{ id: "c1", title: "Perkara A" } as WorkspaceData["cases"][number]],
    docs: [{ id: "d1", caseId: "c1", name: "pkwt.txt", kind: "txt", size: 10, pages: [{ n: 1, text: "Pasal 1" }], text: "Pasal 1", createdAt: 1 } as unknown as WorkspaceData["docs"][number]],
    chats: [{ id: "m1", caseId: "c1" } as WorkspaceData["chats"][number]],
    timeline: [],
    drafts: [{ id: "r1", caseId: "c1", kind: "Somasi", title: "Somasi", body: "Isi", createdAt: 1 }],
    bipartit: [{ caseId: "c1" } as WorkspaceData["bipartit"][number]],
    mediasi: [],
    phi: [],
    pembuktian: [],
    checklists: [],
    perjanjian: [],
    activeCaseId: "c1",
    settings: { ...DEFAULT_SETTINGS, apiKey: "sk-rahasia", theme: "dark" },
    ...over,
  };
}

describe("cadangan workspace", () => {
  it("round-trip tanpa enkripsi menghasilkan data yang sama, tanpa API key", async () => {
    const w = ws();
    const file = await buildBackup(w, new Date("2026-12-18T10:00:00Z"));
    const text = JSON.stringify(file);
    expect(text).not.toContain("sk-rahasia");
    const r = await parseBackup(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.exportedAt).toBe("2026-12-18T10:00:00.000Z");
    expect(r.counts.cases).toBe(1);
    expect(r.counts.docs).toBe(1);
    const { settings: _s, ...rest } = r.data;
    const { settings: _t, ...orig } = w;
    expect(rest).toEqual(orig);
    expect(r.data.settings.theme).toBe("dark");
    expect("apiKey" in r.data.settings).toBe(false);
  });

  it("round-trip terenkripsi; frasa salah atau kosong ditolak", async () => {
    const file = await buildBackup(ws(), new Date(), "frasa uji");
    const text = JSON.stringify(file);
    expect(file.data).toBeUndefined();
    expect(text).not.toContain("Perkara A");
    expect((await parseBackup(text)).ok).toBe(false);
    const wrong = await parseBackup(text, "salah");
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.needsPassphrase).toBe(true);
    const r = await parseBackup(text, "frasa uji");
    expect(r.ok && r.data.cases[0].title).toBe("Perkara A");
  });

  it("menolak berkas yang bukan cadangan atau skemanya rusak", async () => {
    expect((await parseBackup("bukan json")).ok).toBe(false);
    expect((await parseBackup(JSON.stringify({ format: "lain" }))).ok).toBe(false);
    expect((await parseBackup(JSON.stringify({ format: "kerja-ai-backup", version: 99, data: {} }))).ok).toBe(false);
    const rusak = await parseBackup(JSON.stringify({ format: "kerja-ai-backup", version: 1, data: { cases: [{ title: "tanpa id" }] } }));
    expect(rusak.ok).toBe(false);
    const tanpaCase = await parseBackup(JSON.stringify({ format: "kerja-ai-backup", version: 1, data: { drafts: [{ id: "x" }] } }));
    expect(tanpaCase.ok).toBe(false);
  });

  it("koleksi yang belum ada di cadangan lama dianggap kosong", async () => {
    const r = await parseBackup(JSON.stringify({ format: "kerja-ai-backup", version: 1, data: { cases: [{ id: "c9" }] } }));
    expect(r.ok && r.data.perjanjian).toEqual([]);
  });

  it("ganti: data diganti, API key perangkat dipertahankan", () => {
    const cur = ws();
    const inc = ws({ cases: [{ id: "c2", title: "Perkara B" } as WorkspaceData["cases"][number]], activeCaseId: "hilang", settings: { ...DEFAULT_SETTINGS, apiKey: "" } });
    const out = applyBackup(cur, inc, "ganti");
    expect(out.cases.map((c) => c.id)).toEqual(["c2"]);
    expect(out.activeCaseId).toBe("c2");
    expect(out.settings.apiKey).toBe("sk-rahasia");
  });

  it("gabung: hanya menambah, tidak menimpa id atau perkara yang sama", () => {
    const cur = ws();
    const inc = ws({
      cases: [{ id: "c1", title: "Versi lain" } as WorkspaceData["cases"][number], { id: "c2", title: "Perkara B" } as WorkspaceData["cases"][number]],
      bipartit: [{ caseId: "c1", pokok: "lain" } as unknown as WorkspaceData["bipartit"][number], { caseId: "c2" } as WorkspaceData["bipartit"][number]],
      drafts: [],
    });
    expect(mergePreview(cur, inc).cases).toBe(1);
    const out = applyBackup(cur, inc, "gabung");
    expect(out.cases.map((c) => c.title)).toEqual(["Perkara A", "Perkara B"]);
    expect(out.bipartit).toHaveLength(2);
    expect(out.bipartit[0]).toEqual({ caseId: "c1" });
    expect(out.drafts).toHaveLength(1);
    expect(out.settings.theme).toBe("dark");
  });

  it("data modul di localStorage ikut dicadangkan, kecuali cermin pengaturan", async () => {
    const src = fakeStorage({ "kerja/args/c1": "[1]", "kerja-ai/v1/pasca-phk": "{}", "kerja-ai/v1/state": '{"settings":{"apiKey":"sk-rahasia"}}', "lain": "x" });
    const local = collectLocal(src);
    expect(Object.keys(local).sort()).toEqual(["kerja-ai/v1/pasca-phk", "kerja/args/c1"]);
    const text = JSON.stringify(await buildBackup(ws(), new Date(), "frasa uji", local));
    const r = await parseBackup(text, "frasa uji");
    expect(r.ok && r.local).toEqual(local);

    const dst = fakeStorage({ "kerja/args/c1": "[9]", "kerja/witnesses/c1": "[]" });
    expect(applyLocal(dst, local, "gabung")).toBe(1);
    expect(dst.getItem("kerja/args/c1")).toBe("[9]");
    applyLocal(dst, local, "ganti");
    expect(dst.getItem("kerja/args/c1")).toBe("[1]");
    expect(dst.getItem("kerja/witnesses/c1")).toBeNull();
  });
});

function fakeStorage(init: Record<string, string>) {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}
