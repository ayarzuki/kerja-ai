/**
 * API server tahap 1 (Cloudflare Pages Functions + D1 + R2).
 *
 *   POST   /api/auth/register  { email, password }  daftar dan langsung masuk (cookie)
 *   POST   /api/auth/login     { email, password }  masuk (cookie)
 *   POST   /api/auth/password  { current, next }    ganti kata sandi, keluarkan sesi lain
 *   GET    /api/auth/me                             pengguna saat ini
 *   POST   /api/auth/logout
 *   GET    /api/sync/cases                          daftar metadata salinan perkara
 *   GET    /api/sync/cases/:id                      isi salinan perkara
 *   PUT    /api/sync/cases/:id { baseRev, title, bundle }   simpan (409 bila rev berubah)
 *   DELETE /api/sync/cases/:id { baseRev }          hapus (tombstone)
 *   DELETE /api/account                             hapus akun dan semua salinan
 *
 * Mode lokal tanpa akun tetap berjalan; server hanya menyimpan salinan perkara
 * milik pengguna yang masuk. Permintaan yang mengubah data wajib membawa header
 * X-Kerja-AI: 1 (memaksa preflight lintas situs) dan Origin yang sama.
 */
import { DUMMY_HASH, hashPassword, passwordProblem, verifyPassword } from "./password";
import type { Env } from "./types";
import { err, json, normalizeEmail, randomToken, readCookie, sha256hex } from "./util";

export const COOKIE = "ka_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_BUNDLE_BYTES = 5 * 1024 * 1024;
export const MAX_CASES = 200;
/** Gagal masuk maksimal 5 kali per email dan 30 kali per IP dalam 15 menit. */
export const FAIL_LIMIT_EMAIL = 5;
export const FAIL_LIMIT_IP = 30;
export const FAIL_WINDOW_MS = 15 * 60 * 1000;
/** Pendaftaran maksimal 10 per IP per jam. */
export const REGISTER_LIMIT_IP = 10;
const HOUR = 60 * 60 * 1000;
const CASE_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

interface Ctx {
  req: Request;
  env: Env;
  now: number;
  url: URL;
}

interface User {
  id: string;
  email: string;
}

export async function handle(req: Request, env: Env, now = Date.now()): Promise<Response> {
  const url = new URL(req.url);
  const ctx: Ctx = { req, env, now, url };
  const path = url.pathname.replace(/\/+$/, "");
  const m = req.method;

  if (m !== "GET" && m !== "HEAD") {
    if (req.headers.get("x-kerja-ai") !== "1") return err(403, "csrf", "Permintaan ditolak.");
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return err(403, "csrf", "Asal permintaan tidak dikenal.");
  }

  try {
    if (path === "/api/health" && m === "GET") return json({ ok: true });
    if (path === "/api/auth/register" && m === "POST") return await register(ctx);
    if (path === "/api/auth/login" && m === "POST") return await login(ctx);
    if (path === "/api/auth/me" && m === "GET") {
      const u = await currentUser(ctx);
      return u ? json({ user: u }) : err(401, "unauthenticated", "Belum masuk.");
    }
    if (path === "/api/auth/logout" && m === "POST") return await logout(ctx);

    const user = await currentUser(ctx);
    if (path.startsWith("/api/sync/") || path === "/api/account" || path === "/api/auth/password") {
      if (!user) return err(401, "unauthenticated", "Belum masuk.");
    }
    if (user) {
      if (path === "/api/sync/cases" && m === "GET") return await listCases(ctx, user);
      const cm = path.match(/^\/api\/sync\/cases\/([^/]+)$/);
      if (cm) {
        const caseId = decodeURIComponent(cm[1]);
        if (!CASE_ID_RE.test(caseId)) return err(400, "bad_case_id", "ID perkara tidak valid.");
        if (m === "GET") return await getCase(ctx, user, caseId);
        if (m === "PUT") return await putCase(ctx, user, caseId);
        if (m === "DELETE") return await deleteCase(ctx, user, caseId);
      }
      if (path === "/api/account" && m === "DELETE") return await deleteAccount(ctx, user);
      if (path === "/api/auth/password" && m === "POST") return await changePassword(ctx, user);
    }
    return err(404, "not_found", "Tidak ditemukan.");
  } catch (e) {
    console.error("api error", e);
    return err(500, "server_error", "Terjadi kesalahan di server.");
  }
}

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") || "";
}

const BAD_LOGIN = "Email atau kata sandi salah.";

async function recentFails(ctx: Ctx, col: "email" | "ip", value: string): Promise<number> {
  const r = await ctx.env.DB.prepare(`SELECT COUNT(*) AS n FROM login_attempts WHERE ${col} = ? AND ok = 0 AND created_at > ?`).bind(value, ctx.now - FAIL_WINDOW_MS).first<{ n: number }>();
  return r?.n ?? 0;
}

async function recordAttempt(ctx: Ctx, email: string, ip: string, ok: boolean) {
  await ctx.env.DB.prepare("INSERT INTO login_attempts (email, ip, created_at, ok) VALUES (?, ?, ?, ?)").bind(email, ip, ctx.now, ok ? 1 : 0).run();
}

function sessionCookie(token: string, maxAgeSec: number): string {
  return `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

async function startSession(ctx: Ctx, user: User): Promise<Response> {
  const { env, now } = ctx;
  const session = randomToken();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(await sha256hex(session), user.id, now, now + SESSION_TTL_MS),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?").bind(user.id, now),
    env.DB.prepare("DELETE FROM login_attempts WHERE created_at <= ?").bind(now - 24 * HOUR),
  ]);
  return json({ user: { id: user.id, email: user.email } }, 200, { "set-cookie": sessionCookie(session, SESSION_TTL_MS / 1000) });
}

async function register(ctx: Ctx): Promise<Response> {
  const { env, now, req } = ctx;
  const b = await body(req);
  const email = normalizeEmail(b.email);
  if (!email) return err(400, "bad_email", "Alamat email tidak valid.");
  const problem = passwordProblem(b.password);
  if (problem) return err(400, "bad_password", problem);
  const ip = clientIp(req);
  if (ip) {
    const perIp = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND email LIKE 'register:%' AND created_at > ?").bind(ip, now - HOUR).first<{ n: number }>();
    if ((perIp?.n ?? 0) >= REGISTER_LIMIT_IP) return err(429, "rate_limited", "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.");
  }
  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (exists) return err(409, "email_taken", "Email ini sudah terdaftar. Silakan masuk.");
  const pw = await hashPassword(b.password as string);
  const user: User = { id: `u_${randomToken(12)}`, email };
  const res = await env.DB.prepare("INSERT INTO users (id, email, password_hash, password_salt, password_iter, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .bind(user.id, email, pw.hash, pw.salt, pw.iter, now)
    .run();
  if (res.meta.changes !== 1) return err(409, "email_taken", "Email ini sudah terdaftar. Silakan masuk.");
  await recordAttempt(ctx, `register:${email}`, ip, true);
  return startSession(ctx, user);
}

async function login(ctx: Ctx): Promise<Response> {
  const { env, req } = ctx;
  const b = await body(req);
  const email = normalizeEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !password || password.length > 200) return err(400, "bad_login", BAD_LOGIN);
  const ip = clientIp(req);
  if ((await recentFails(ctx, "email", email)) >= FAIL_LIMIT_EMAIL || (ip && (await recentFails(ctx, "ip", ip)) >= FAIL_LIMIT_IP)) {
    return err(429, "rate_limited", "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.");
  }
  const row = await env.DB.prepare("SELECT id, email, password_hash, password_salt, password_iter FROM users WHERE email = ?").bind(email).first<{ id: string; email: string; password_hash: string; password_salt: string; password_iter: number }>();
  const ok = await verifyPassword(password, row ? { hash: row.password_hash, salt: row.password_salt, iter: row.password_iter } : DUMMY_HASH);
  await recordAttempt(ctx, email, ip, ok && !!row);
  if (!ok || !row) return err(401, "bad_login", BAD_LOGIN);
  return startSession(ctx, { id: row.id, email: row.email });
}

async function changePassword(ctx: Ctx, user: User): Promise<Response> {
  const { env, req } = ctx;
  const b = await body(req);
  const problem = passwordProblem(b.next);
  if (problem) return err(400, "bad_password", problem);
  if ((await recentFails(ctx, "email", user.email)) >= FAIL_LIMIT_EMAIL) return err(429, "rate_limited", "Terlalu banyak percobaan. Coba lagi dalam 15 menit.");
  const row = await env.DB.prepare("SELECT password_hash, password_salt, password_iter FROM users WHERE id = ?").bind(user.id).first<{ password_hash: string; password_salt: string; password_iter: number }>();
  const ok = !!row && typeof b.current === "string" && (await verifyPassword(b.current, { hash: row.password_hash, salt: row.password_salt, iter: row.password_iter }));
  if (!ok) {
    await recordAttempt(ctx, user.email, clientIp(req), false);
    return err(401, "bad_login", "Kata sandi lama salah.");
  }
  const pw = await hashPassword(b.next as string);
  const current = await sha256hex(readCookie(req, COOKIE) || "");
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET password_hash = ?, password_salt = ?, password_iter = ? WHERE id = ?").bind(pw.hash, pw.salt, pw.iter, user.id),
    // Sesi di perangkat lain dikeluarkan; sesi ini tetap.
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").bind(user.id, current),
  ]);
  return json({ ok: true });
}

async function currentUser(ctx: Ctx): Promise<User | null> {
  const token = readCookie(ctx.req, COOKIE);
  if (!token) return null;
  return ctx.env.DB.prepare("SELECT u.id AS id, u.email AS email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .bind(await sha256hex(token), ctx.now)
    .first<User>();
}

async function logout(ctx: Ctx): Promise<Response> {
  const token = readCookie(ctx.req, COOKIE);
  if (token) await ctx.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256hex(token)).run();
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

interface Meta {
  case_id: string;
  rev: number;
  title: string;
  size: number;
  updated_at: number;
  deleted: number;
}

const objKey = (userId: string, caseId: string, rev: number) => `u/${userId}/c/${caseId}/${rev}.json`;

const metaOut = (r: Meta) => ({ caseId: r.case_id, rev: r.rev, title: r.title, size: r.size, updatedAt: r.updated_at, deleted: !!r.deleted });

async function getMeta(ctx: Ctx, userId: string, caseId: string): Promise<Meta | null> {
  return ctx.env.DB.prepare("SELECT case_id, rev, title, size, updated_at, deleted FROM case_snapshots WHERE user_id = ? AND case_id = ?").bind(userId, caseId).first<Meta>();
}

async function listCases(ctx: Ctx, user: User): Promise<Response> {
  const r = await ctx.env.DB.prepare("SELECT case_id, rev, title, size, updated_at, deleted FROM case_snapshots WHERE user_id = ? ORDER BY updated_at DESC").bind(user.id).all<Meta>();
  return json({ cases: r.results.map(metaOut) });
}

async function getCase(ctx: Ctx, user: User, caseId: string): Promise<Response> {
  const meta = await getMeta(ctx, user.id, caseId);
  if (!meta || meta.deleted) return err(404, "not_found", "Salinan perkara tidak ada.");
  const obj = await ctx.env.FILES.get(objKey(user.id, caseId, meta.rev));
  if (!obj) return err(404, "not_found", "Isi salinan perkara tidak ditemukan.");
  return json({ meta: metaOut(meta), bundle: JSON.parse(await obj.text()) });
}

async function putCase(ctx: Ctx, user: User, caseId: string): Promise<Response> {
  const { env, now, req } = ctx;
  const raw = await req.text();
  if (raw.length > MAX_BUNDLE_BYTES + 4096) return err(413, "too_large", "Perkara terlalu besar untuk disinkronkan (maks. 5 MB).");
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw);
  } catch {
    return err(400, "bad_body", "Isi permintaan tidak valid.");
  }
  const baseRev = Number(b.baseRev);
  if (!Number.isInteger(baseRev) || baseRev < 0) return err(400, "bad_rev", "baseRev tidak valid.");
  if (!b.bundle || typeof b.bundle !== "object") return err(400, "bad_body", "Isi perkara tidak ada.");
  const text = JSON.stringify(b.bundle);
  if (text.length > MAX_BUNDLE_BYTES) return err(413, "too_large", "Perkara terlalu besar untuk disinkronkan (maks. 5 MB).");
  const title = typeof b.title === "string" ? b.title.slice(0, 200) : "";

  const meta = await getMeta(ctx, user.id, caseId);
  const currentRev = meta?.rev ?? 0;
  if (currentRev !== baseRev) return json({ error: "conflict", message: "Salinan di server sudah berubah.", meta: meta ? metaOut(meta) : null }, 409);
  if (!meta) {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM case_snapshots WHERE user_id = ? AND deleted = 0").bind(user.id).first<{ n: number }>();
    if ((n?.n ?? 0) >= MAX_CASES) return err(403, "quota", `Batas ${MAX_CASES} perkara per akun tercapai.`);
  }

  const rev = baseRev + 1;
  const key = objKey(user.id, caseId, rev);
  await env.FILES.put(key, text, { httpMetadata: { contentType: "application/json" } });
  const res = meta
    ? await env.DB.prepare("UPDATE case_snapshots SET rev = ?, title = ?, size = ?, updated_at = ?, deleted = 0 WHERE user_id = ? AND case_id = ? AND rev = ?").bind(rev, title, text.length, now, user.id, caseId, baseRev).run()
    : await env.DB.prepare("INSERT INTO case_snapshots (user_id, case_id, rev, title, size, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, 0) ON CONFLICT (user_id, case_id) DO NOTHING").bind(user.id, caseId, rev, title, text.length, now).run();
  if (res.meta.changes !== 1) {
    // Kalah balapan dengan perangkat lain: buang objek baru, jangan timpa milik pemenang.
    const latest = await getMeta(ctx, user.id, caseId);
    if (latest?.rev !== rev) await env.FILES.delete(key);
    return json({ error: "conflict", message: "Salinan di server sudah berubah.", meta: latest ? metaOut(latest) : null }, 409);
  }
  if (baseRev > 0) await env.FILES.delete(objKey(user.id, caseId, baseRev));
  return json({ meta: metaOut({ case_id: caseId, rev, title, size: text.length, updated_at: now, deleted: 0 }) });
}

async function deleteCase(ctx: Ctx, user: User, caseId: string): Promise<Response> {
  const { env, now } = ctx;
  const baseRev = Number((await body(ctx.req)).baseRev);
  const meta = await getMeta(ctx, user.id, caseId);
  if (!meta || meta.deleted) return json({ ok: true });
  if (meta.rev !== baseRev) return json({ error: "conflict", message: "Salinan di server sudah berubah.", meta: metaOut(meta) }, 409);
  const rev = meta.rev + 1;
  const res = await env.DB.prepare("UPDATE case_snapshots SET rev = ?, deleted = 1, size = 0, updated_at = ? WHERE user_id = ? AND case_id = ? AND rev = ?").bind(rev, now, user.id, caseId, meta.rev).run();
  if (res.meta.changes !== 1) return json({ error: "conflict", message: "Salinan di server sudah berubah.", meta: null }, 409);
  await env.FILES.delete(objKey(user.id, caseId, meta.rev));
  return json({ meta: metaOut({ ...meta, rev, deleted: 1, size: 0, updated_at: now }) });
}

async function deleteAccount(ctx: Ctx, user: User): Promise<Response> {
  const { env } = ctx;
  let cursor: string | undefined;
  do {
    const page = await env.FILES.list({ prefix: `u/${user.id}/`, cursor });
    if (page.objects.length) await env.FILES.delete(page.objects.map((o) => o.key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM case_snapshots WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM login_attempts WHERE email IN (?, ?)").bind(user.email, `register:${user.email}`),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id),
  ]);
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}
