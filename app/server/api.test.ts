import { describe, expect, it } from "vitest";
import { handle, LIMIT_PER_EMAIL, TOKEN_TTL_MS } from "./api";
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

async function login(env: Env, email = "budi@contoh.id", now = T0): Promise<string> {
  const r = await handle(req("POST", "/api/auth/request", { body: { email } }), env, now);
  expect(r.status).toBe(200);
  const { devLink } = (await r.json()) as { devLink: string };
  const token = new URL(devLink.replace("#/", "")).searchParams.get("token")!;
  const v = await handle(req("POST", "/api/auth/verify", { body: { token } }), env, now);
  expect(v.status).toBe(200);
  const cookie = v.headers.get("set-cookie")!;
  expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/);
  return cookie.split(";")[0];
}

describe("auth", () => {
  it("tautan masuk: token di fragmen, sekali pakai, sesi lewat cookie", async () => {
    const env = testEnv();
    const r = await handle(req("POST", "/api/auth/request", { body: { email: " Budi@Contoh.ID " } }), env, T0);
    const { devLink } = (await r.json()) as { devLink: string };
    expect(devLink.startsWith(`${ORIGIN}/#/masuk?token=`)).toBe(true);
    const token = devLink.split("token=")[1];
    // hanya hash yang tersimpan
    expect(JSON.stringify(env.DB.db.prepare("SELECT * FROM login_tokens").all())).not.toContain(token);

    const v = await handle(req("POST", "/api/auth/verify", { body: { token } }), env, T0 + 1000);
    const { user } = (await v.json()) as { user: { email: string } };
    expect(user.email).toBe("budi@contoh.id");
    const cookie = v.headers.get("set-cookie")!.split(";")[0];

    const again = await handle(req("POST", "/api/auth/verify", { body: { token } }), env, T0 + 2000);
    expect(again.status).toBe(400);

    const me = await handle(req("GET", "/api/auth/me", { cookie }), env, T0 + 3000);
    expect(me.status).toBe(200);
    await handle(req("POST", "/api/auth/logout", { cookie }), env, T0 + 4000);
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0 + 5000)).status).toBe(401);
  });

  it("token kedaluwarsa ditolak; email yang sama memakai akun yang sama", async () => {
    const env = testEnv();
    const r = await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0);
    const token = ((await r.json()) as { devLink: string }).devLink.split("token=")[1];
    expect((await handle(req("POST", "/api/auth/verify", { body: { token } }), env, T0 + TOKEN_TTL_MS + 1)).status).toBe(400);
    await login(env, "a@b.id", T0 + 1);
    await login(env, "a@b.id", T0 + 2);
    expect(env.DB.db.prepare("SELECT COUNT(*) AS n FROM users").get()).toEqual({ n: 1 });
  });

  it("menolak email tidak valid, tanpa header CSRF, dan asal lain", async () => {
    const env = testEnv();
    expect((await handle(req("POST", "/api/auth/request", { body: { email: "bukan-email" } }), env, T0)).status).toBe(400);
    expect((await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" }, csrf: false }), env, T0)).status).toBe(403);
    expect((await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" }, origin: "https://jahat.test" }), env, T0)).status).toBe(403);
  });

  it("membatasi permintaan per email per jam", async () => {
    const env = testEnv();
    for (let i = 0; i < LIMIT_PER_EMAIL; i++) expect((await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0 + i)).status).toBe(200);
    expect((await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0 + 10)).status).toBe(429);
    expect((await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0 + 61 * 60 * 1000)).status).toBe(200);
  });

  it("tanpa layanan email: 503 dan token tidak disimpan", async () => {
    const env = testEnv({ DEV_LOGIN_ECHO: undefined });
    const r = await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0);
    expect(r.status).toBe(503);
    expect(env.DB.db.prepare("SELECT COUNT(*) AS n FROM login_tokens").get()).toEqual({ n: 0 });
  });

  it("Resend dipanggil dengan tautan di isi email", async () => {
    const env = testEnv({ DEV_LOGIN_ECHO: undefined, RESEND_API_KEY: "re_test", EMAIL_FROM: "Kerja AI <masuk@kerja-ai.cv>" });
    let sent: { url: string; body: { to: string[]; text: string } } | null = null;
    const fetcher = (async (url: string, init: RequestInit) => {
      sent = { url, body: JSON.parse(String(init.body)) };
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch;
    const r = await handle(req("POST", "/api/auth/request", { body: { email: "a@b.id" } }), env, T0, fetcher);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
    expect(sent!.url).toBe("https://api.resend.com/emails");
    expect(sent!.body.to).toEqual(["a@b.id"]);
    expect(sent!.body.text).toContain("https://kerja-ai.test/#/masuk?token=");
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
    for (const t of ["users", "sessions", "case_snapshots", "login_tokens"]) expect(env.DB.db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get()).toEqual({ n: 0 });
    expect((await handle(req("GET", "/api/auth/me", { cookie }), env, T0)).status).toBe(401);
  });
});
