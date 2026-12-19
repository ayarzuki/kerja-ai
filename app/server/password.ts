/**
 * Hash kata sandi dengan PBKDF2-SHA256 lewat WebCrypto (tersedia di Workers).
 * Workers membatasi PBKDF2 sampai 100.000 iterasi; jumlah iterasi disimpan per
 * pengguna supaya bisa dinaikkan nanti tanpa memutus akun lama.
 */
import { b64url } from "./util";

export const PBKDF2_ITER = 100_000;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iter: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}

export interface PasswordHash {
  hash: string;
  salt: string;
  iter: number;
}

export async function hashPassword(password: string, iter = PBKDF2_ITER): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: b64url(await derive(password, salt, iter)), salt: b64url(salt), iter };
}

/** Bandingkan dalam waktu tetap. */
export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  const got = await derive(password, fromB64url(stored.salt), stored.iter);
  const want = fromB64url(stored.hash);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}

/** Hash tiruan untuk email yang tidak terdaftar, supaya waktu respons sama. */
export const DUMMY_HASH: PasswordHash = { hash: "x".repeat(43), salt: "AAAAAAAAAAAAAAAAAAAAAA", iter: PBKDF2_ITER };

export function passwordProblem(p: unknown): string | null {
  if (typeof p !== "string") return "Kata sandi wajib diisi.";
  if (p.length < PASSWORD_MIN) return `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  if (p.length > PASSWORD_MAX) return `Kata sandi maksimal ${PASSWORD_MAX} karakter.`;
  return null;
}
