// Uji ujung ke ujung klien sinkron (src/lib/syncClient) melawan handler server
// sungguhan dengan D1/R2 tiruan: dua perangkat, satu akun.
import { describe, expect, it } from "vitest";
import { handle } from "./api";
import { testEnv } from "./testing";
import { createApi, resolveConflict, runSync, type SyncOutcome } from "../src/lib/syncClient";
import { applyCaseBundle, removeCase, type Known } from "../src/lib/sync";
import type { WorkspaceData } from "../src/lib/backup";
import type { Case } from "../src/lib/types";

const ORIGIN = "https://kerja-ai.test";

function device(env: ReturnType<typeof testEnv>) {
  let cookie = "";
  const fetcher = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (cookie) headers.set("cookie", cookie);
    const r = await handle(new Request(ORIGIN + path, { ...init, headers }), env);
    const sc = r.headers.get("set-cookie");
    if (sc) cookie = sc.split(";")[0];
    return r;
  };
  return createApi(fetcher);
}

function ws(cases: Case[] = []): WorkspaceData {
  return { cases, docs: [], chats: [], timeline: [], drafts: [], bipartit: [], mediasi: [], phi: [], pembuktian: [], checklists: [], perjanjian: [], activeCaseId: cases[0]?.id ?? null, settings: {} as WorkspaceData["settings"] };
}

const kasus = (id: string, title: string) => ({ id, title, createdAt: 1, updatedAt: 1 }) as Case;

function apply(w: WorkspaceData, o: SyncOutcome): WorkspaceData {
  let out = w;
  for (const b of o.pulled) out = applyCaseBundle(out, b);
  for (const id of o.removed) out = removeCase(out, id);
  return out;
}

async function signIn(api: ReturnType<typeof createApi>) {
  await api.register("budi@contoh.id", "rahasia-kuat-123").catch(() => api.login("budi@contoh.id", "rahasia-kuat-123"));
}

describe("sinkron dua perangkat", () => {
  it("unggah, ambil, ubah, konflik, hapus", async () => {
    const env = testEnv();
    const A = device(env);
    const B = device(env);
    await signIn(A);
    await signIn(B);

    let wa = ws([kasus("c1", "PHK Budi")]);
    wa.drafts.push({ id: "d1", caseId: "c1", kind: "Somasi", title: "Somasi", body: "isi", createdAt: 1 });
    const la = { "kerja/args/c1": "[1]" };
    let ka: Record<string, Known> = {};
    let o = await runSync(A, wa, la, ka);
    expect(o.pushed).toBe(1);
    ka = o.known;

    // B kosong menarik perkara A, termasuk draf dan data modul
    let wb = ws();
    let kb: Record<string, Known> = {};
    o = await runSync(B, wb, {}, kb);
    wb = apply(wb, o);
    kb = o.known;
    expect(wb.cases.map((c) => c.title)).toEqual(["PHK Budi"]);
    expect(wb.drafts).toHaveLength(1);
    expect(o.pulled[0].local).toEqual({ "kerja/args/c1": "[1]" });

    // sinkron ulang tanpa perubahan: tidak ada aksi
    o = await runSync(B, wb, { "kerja/args/c1": "[1]" }, kb);
    expect([o.pushed, o.pulled.length, o.conflicts.length]).toEqual([0, 0, 0]);

    // B mengubah, A menarik
    wb = { ...wb, cases: [kasus("c1", "PHK Budi (mediasi)")] };
    o = await runSync(B, wb, { "kerja/args/c1": "[1]" }, kb);
    expect(o.pushed).toBe(1);
    kb = o.known;
    o = await runSync(A, wa, la, ka);
    wa = apply(wa, o);
    ka = o.known;
    expect(wa.cases[0].title).toBe("PHK Budi (mediasi)");

    // keduanya mengubah: konflik, A memilih versinya sendiri
    wa = { ...wa, cases: [kasus("c1", "Versi A")] };
    wb = { ...wb, cases: [kasus("c1", "Versi B")] };
    o = await runSync(B, wb, { "kerja/args/c1": "[1]" }, kb);
    kb = o.known;
    o = await runSync(A, wa, la, ka);
    expect(o.conflicts).toHaveLength(1);
    const r = await resolveConflict(A, wa, la, o.known, "c1", "local", o.conflicts[0].remote.rev);
    expect(r.pushed).toBe(1);
    ka = r.known;
    o = await runSync(B, wb, { "kerja/args/c1": "[1]" }, kb);
    // B juga sudah berubah sejak sinkron terakhir? Tidak: B sudah unggah "Versi B", jadi cukup tarik.
    wb = apply(wb, o);
    kb = o.known;
    expect(wb.cases[0].title).toBe("Versi A");

    // A menghapus perkara: server ikut terhapus, lalu B ikut menghapus
    wa = removeCase(wa, "c1");
    o = await runSync(A, wa, {}, ka);
    expect(o.deletedRemote).toBe(1);
    o = await runSync(B, wb, { "kerja/args/c1": "[1]" }, kb);
    expect(o.removed).toEqual(["c1"]);
    expect(env.FILES.store.size).toBe(0);
  });

  it("tanpa server (situs statis): galat no_server yang jelas", async () => {
    const api = createApi(async () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } }));
    await expect(api.me()).rejects.toMatchObject({ code: "no_server" });
  });
});
