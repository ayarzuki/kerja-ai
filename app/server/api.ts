/**
 * API server tahap 1 (Cloudflare Pages Functions + D1 + R2).
 *
 *   POST   /api/auth/request   { email }            kirim tautan masuk
 *   POST   /api/auth/verify    { token }            tukar token dengan sesi (cookie)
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
import { sendLoginMail } from "./email";
import type { Env } from "./types";
import { err, json, normalizeEmail, randomToken, readCookie, sha256hex } from "./util";

export const COOKIE = "ka_session";
export const TOKEN_TTL_MS = 15 * 60 * 1000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_BUNDLE_BYTES = 5 * 1024 * 1024;
export const MAX_CASES = 200;
export const LIMIT_PER_EMAIL = 5; // per jam
export const LIMIT_PER_IP = 20; // per jam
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

export async function handle(req: Request, env: Env, now = Date.now(), fetcher: typeof fetch = fetch): Promise<Response> {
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
    if (path === "/api/health" && m === "GET") return json({ ok: true, email: !!(env.RESEND_API_KEY && env.EMAIL_FROM) || env.DEV_LOGIN_ECHO === "1" });
    if (path === "/api/auth/request" && m === "POST") return await requestLogin(ctx, fetcher);
    if (path === "/api/auth/verify" && m === "POST") return await verifyLogin(ctx);
    if (path === "/api/auth/me" && m === "GET") {
      const u = await currentUser(ctx);
      return u ? json({ user: u }) : err(401, "unauthenticated", "Belum masuk.");
    }
    if (path === "/api/auth/logout" && m === "POST") return await logout(ctx);

    const user = await currentUser(ctx);
    if (path.startsWith("/api/sync/") || path === "/api/account") {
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

async function requestLogin(ctx: Ctx, fetcher: typeof fetch): Promise<Response> {
  const { env, now, req } = ctx;
  const email = normalizeEmail((await body(req)).email);
  if (!email) return err(400, "bad_email", "Alamat email tidak valid.");
  const ip = clientIp(req);
  const since = now - HOUR;
  const perEmail = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?").bind(email, since).first<{ n: number }>();
  if ((perEmail?.n ?? 0) >= LIMIT_PER_EMAIL) return err(429, "rate_limited", "Terlalu banyak permintaan. Coba lagi dalam satu jam.");
  if (ip) {
    const perIp = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE ip = ? AND created_at > ?").bind(ip, since).first<{ n: number }>();
    if ((perIp?.n ?? 0) >= LIMIT_PER_IP) return err(429, "rate_limited", "Terlalu banyak permintaan. Coba lagi dalam satu jam.");
  }
  const token = randomToken();
  const base = (env.APP_URL || ctx.url.origin).replace(/\/+$/, "");
  // Token di fragmen (#) supaya tidak masuk log server atau header Referer.
  const link = `${base}/#/masuk?token=${token}`;
  const hash = await sha256hex(token);
  await env.DB.prepare("INSERT INTO login_tokens (token_hash, email, ip, created_at, expires_at) VALUES (?, ?, ?, ?, ?)").bind(hash, email, ip, now, now + TOKEN_TTL_MS).run();
  const sent = await sendLoginMail(env, { to: email, link }, fetcher);
  if (!sent.ok) {
    await env.DB.prepare("DELETE FROM login_tokens WHERE token_hash = ?").bind(hash).run();
    return sent.reason === "not_configured"
      ? err(503, "email_not_configured", "Login email belum diaktifkan di server ini.")
      : err(502, "email_failed", "Email gagal dikirim. Coba lagi sebentar lagi.");
  }
  return json(sent.devLink ? { ok: true, devLink: sent.devLink } : { ok: true });
}

function sessionCookie(token: string, maxAgeSec: number): string {
  return `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

async function verifyLogin(ctx: Ctx): Promise<Response> {
  const { env, now, req } = ctx;
  const token = (await body(req)).token;
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return err(400, "bad_token", "Tautan tidak valid.");
  const hash = await sha256hex(token);
  // Tandai terpakai secara atomik: hanya satu permintaan yang bisa menang.
  const used = await env.DB.prepare("UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?").bind(now, hash, now).run();
  if (used.meta.changes !== 1) return err(400, "bad_token", "Tautan sudah dipakai atau kedaluwarsa. Minta tautan baru.");
  const row = await env.DB.prepare("SELECT email FROM login_tokens WHERE token_hash = ?").bind(hash).first<{ email: string }>();
  if (!row) return err(400, "bad_token", "Tautan tidak valid.");
  let user = await env.DB.prepare("SELECT id, email FROM users WHERE email = ?").bind(row.email).first<User>();
  if (!user) {
    user = { id: `u_${randomToken(12)}`, email: row.email };
    await env.DB.prepare("INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING").bind(user.id, user.email, now).run();
    user = (await env.DB.prepare("SELECT id, email FROM users WHERE email = ?").bind(row.email).first<User>())!;
  }
  const session = randomToken();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(await sha256hex(session), user.id, now, now + SESSION_TTL_MS),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?").bind(user.id, now),
    env.DB.prepare("DELETE FROM login_tokens WHERE expires_at <= ?").bind(now - HOUR),
  ]);
  return json({ user }, 200, { "set-cookie": sessionCookie(session, SESSION_TTL_MS / 1000) });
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
    env.DB.prepare("DELETE FROM login_tokens WHERE email = ?").bind(user.email),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id),
  ]);
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}
