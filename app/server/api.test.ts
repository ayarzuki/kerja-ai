import { describe, expect, it } from "vitest";
import { FAIL_LIMIT_EMAIL, FAIL_WINDOW_MS, REGISTER_LIMIT_IP, handle } from "./api";
import { testEnv } from "./testing";
import type { Env } from "./types";

const ORIGIN = "https://kerja-ai.test";
const T0 = Date.UTC(2026, 11, 19, 7, 0, 0);

function req(method: string, path: string, opts: { body?: unknown; cookie?: string; csrf?: boolean; origin?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (opts.csrf !== false && method !== "GET") headers["x-kerja-ai"] = "1";
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.origin) headers.origin = opts.origin;
  if (opts.ip) headers["cf-connecting-ip"] = opts.ip;
  return new Request(ORIGIN + path, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
}

const PW = "rahasia-kuat-123";

async function login(env: Env, email = "budi@contoh.id", now = T0): Promise<string> {
  let r = await handle(req("POST", "/api/auth/register", { body: { email, password: PW } }), env, now);
  if (r.status === 409) r = await handle(req("POST", "/api/auth/login", { body: { email, password: PW } }), env, now);
  expect(r.status).toBe(200);
  const cookie = r.headers.get("set-cookie")!;
  expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/);
  return cookie.split(";")[0];
}

describe("auth email + kata sandi", () => {
  it("daftar, masuk, keluar; kata sandi tidak disimpan apa adanya", async () => {
    const env = testEnv();
    const r = await handle(req("POST", "/api/auth/register", { body: { email: " Budi@Contoh.ID ", password: PW } }), env, T0);
    expect(r.status).toBe(200);
    expect(((await r.json()) as { user: { email: string } }).user.email).toBe("budi@contoh.id");
    expect(JSON.stringify(env.DB.db.prepare("SELECT * FROM users").all())).not.toContain(PW);

    const again = await handle(req("POST", "/api/auth/register", { body: { email: "budi@contoh.id", password: PW } }), env, T0);
    expect(again.status).toBe(409);

    const li = await handle(req("POST", "/api/auth/login", { body: { email: "BUDI@contoh.id", password: PW } }), env, T0 + 1000);
    expect(li.status).toBe(200);
    const cookie = li.headers.get("set-cookie")!.split(";")[0];
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0 + 2000)).status).toBe(200);
    await handle(req("POST", "/api/auth/logout", { cookie }), env, T0 + 3000);
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0 + 4000)).status).toBe(401);
  });

  it("kata sandi salah dan email tak terdaftar mendapat pesan yang sama", async () => {
    const env = testEnv();
    await login(env);
    const wrong = await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: "salah-salah" } }), env, T0);
    const unknown = await handle(req("POST", "/api/auth/login", { body: { email: "tidak@ada.id", password: "salah-salah" } }), env, T0);
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  it("membatasi tebakan kata sandi per email selama 15 menit", async () => {
    const env = testEnv();
    await login(env);
    for (let i = 0; i < FAIL_LIMIT_EMAIL; i++) expect((await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: `salah-${i}xx` } }), env, T0 + i)).status).toBe(401);
    // kata sandi benar pun ditolak selama dikunci
    expect((await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: PW } }), env, T0 + 10)).status).toBe(429);
    expect((await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: PW } }), env, T0 + FAIL_WINDOW_MS + 10)).status).toBe(200);
  });

  it("menolak email/kata sandi tidak valid, tanpa header CSRF, dan asal lain", async () => {
    const env = testEnv();
    expect((await handle(req("POST", "/api/auth/register", { body: { email: "bukan-email", password: PW } }), env, T0)).status).toBe(400);
    expect((await handle(req("POST", "/api/auth/register", { body: { email: "a@b.id", password: "pendek" } }), env, T0)).status).toBe(400);
    expect((await handle(req("POST", "/api/auth/register", { body: { email: "a@b.id", password: PW }, csrf: false }), env, T0)).status).toBe(403);
    expect((await handle(req("POST", "/api/auth/login", { body: { email: "a@b.id", password: PW }, origin: "https://jahat.test" }), env, T0)).status).toBe(403);
  });

  it("ganti kata sandi: butuh kata sandi lama, sesi lain dikeluarkan", async () => {
    const env = testEnv();
    const a = await login(env);
    const b = await login(env, "budi@contoh.id", T0 + 1);
    expect((await handle(req("POST", "/api/auth/password", { cookie: a, body: { current: "salah-salah", next: "baru-kuat-456" } }), env, T0 + 2)).status).toBe(401);
    expect((await handle(req("POST", "/api/auth/password", { cookie: a, body: { current: PW, next: "baru-kuat-456" } }), env, T0 + 3)).status).toBe(200);
    expect((await handle(req("GET", "/api/auth/me", { cookie: a }), env, T0 + 4)).status).toBe(200);
    expect((await handle(req("GET", "/api/auth/me", { cookie: b }), env, T0 + 4)).status).toBe(401);
    expect((await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: PW } }), env, T0 + 5)).status).toBe(401);
    expect((await handle(req("POST", "/api/auth/login", { body: { email: "budi@contoh.id", password: "baru-kuat-456" } }), env, T0 + 6)).status).toBe(200);
  });

  it("membatasi pendaftaran per IP per jam", async () => {
    const env = testEnv();
    for (let i = 0; i < REGISTER_LIMIT_IP; i++) expect((await handle(req("POST", "/api/auth/register", { body: { email: `u${i}@b.id`, password: PW }, ip: "1.2.3.4" }), env, T0 + i)).status).toBe(200);
    expect((await handle(req("POST", "/api/auth/register", { body: { email: "lagi@b.id", password: PW }, ip: "1.2.3.4" }), env, T0 + 20)).status).toBe(429);
    expect((await handle(req("POST", "/api/auth/register", { body: { email: "lagi@b.id", password: PW }, ip: "5.6.7.8" }), env, T0 + 20)).status).toBe(200);
  });

  it("sesi kedaluwarsa setelah 30 hari", async () => {
    const env = testEnv();
    const cookie = await login(env);
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0 + 31 * 24 * 3600 * 1000)).status).toBe(401);
  });
});

describe("sinkron perkara", () => {
  it("butuh login", async () => {
    expect((await handle(req("GET", "/api/sync/cases"), testEnv(), T0)).status).toBe(401);
  });

  it("simpan, baca, konflik rev, hapus", async () => {
    const env = testEnv();
    const cookie = await login(env);
    const put1 = await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 0, title: "PHK Budi", bundle: { v: 1, isi: "satu" } } }), env, T0 + 10);
    expect(put1.status).toBe(200);
    expect(((await put1.json()) as { meta: { rev: number } }).meta.rev).toBe(1);

    const stale = await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 0, title: "x", bundle: { v: 1 } } }), env, T0 + 20);
    expect(stale.status).toBe(409);

    const put2 = await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 1, title: "PHK Budi", bundle: { v: 1, isi: "dua" } } }), env, T0 + 30);
    expect(put2.status).toBe(200);
    expect([...env.FILES.store.keys()]).toEqual([expect.stringMatching(/\/c\/case_1\/2\.json$/)]);

    const get = await handle(req("GET", "/api/sync/cases/case_1", { cookie }), env, T0 + 40);
    expect(((await get.json()) as { bundle: { isi: string } }).bundle.isi).toBe("dua");

    const list = await handle(req("GET", "/api/sync/cases", { cookie }), env, T0 + 50);
    expect(((await list.json()) as { cases: { caseId: string; rev: number; title: string }[] }).cases).toEqual([
      expect.objectContaining({ caseId: "case_1", rev: 2, title: "PHK Budi", deleted: false }),
    ]);

    expect((await handle(req("DELETE", "/api/sync/cases/case_1", { cookie, body: { baseRev: 1 } }), env, T0 + 60)).status).toBe(409);
    const del = await handle(req("DELETE", "/api/sync/cases/case_1", { cookie, body: { baseRev: 2 } }), env, T0 + 60);
    expect(((await del.json()) as { meta: { deleted: boolean; rev: number } }).meta).toEqual(expect.objectContaining({ deleted: true, rev: 3 }));
    expect(env.FILES.store.size).toBe(0);
    expect((await handle(req("GET", "/api/sync/cases/case_1", { cookie }), env, T0 + 70)).status).toBe(404);

    // perkara yang dihapus bisa diunggah lagi dari rev terakhir
    expect((await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 3, title: "PHK Budi", bundle: { v: 1 } } }), env, T0 + 80)).status).toBe(200);
  });

  it("pengguna lain tidak bisa melihat perkara orang lain", async () => {
    const env = testEnv();
    const a = await login(env, "a@b.id");
    const b = await login(env, "c@d.id");
    await handle(req("PUT", "/api/sync/cases/case_1", { cookie: a, body: { baseRev: 0, title: "Rahasia", bundle: { v: 1 } } }), env, T0);
    expect((await handle(req("GET", "/api/sync/cases/case_1", { cookie: b }), env, T0)).status).toBe(404);
    const list = await handle(req("GET", "/api/sync/cases", { cookie: b }), env, T0);
    expect(((await list.json()) as { cases: unknown[] }).cases).toEqual([]);
  });

  it("menolak ID perkara aneh dan isi terlalu besar", async () => {
    const env = testEnv();
    const cookie = await login(env);
    expect((await handle(req("PUT", "/api/sync/cases/..%2Fx", { cookie, body: { baseRev: 0, bundle: {} } }), env, T0)).status).toBe(400);
    const big = "x".repeat(5 * 1024 * 1024 + 10);
    expect((await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 0, bundle: { big } } }), env, T0)).status).toBe(413);
  });

  it("hapus akun menghapus semua salinan dan sesi", async () => {
    const env = testEnv();
    const cookie = await login(env);
    await handle(req("PUT", "/api/sync/cases/case_1", { cookie, body: { baseRev: 0, title: "A", bundle: { v: 1 } } }), env, T0);
    await handle(req("PUT", "/api/sync/cases/case_2", { cookie, body: { baseRev: 0, title: "B", bundle: { v: 1 } } }), env, T0);
    const r = await handle(req("DELETE", "/api/account", { cookie }), env, T0);
    expect(r.status).toBe(200);
    expect(env.FILES.store.size).toBe(0);
    for (const t of ["users", "sessions", "case_snapshots", "login_attempts"]) expect(env.DB.db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get()).toEqual({ n: 0 });
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0)).status).toBe(401);
  });
});
