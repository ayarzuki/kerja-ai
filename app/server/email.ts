import type { Env } from "./types";

export interface LoginMail {
  to: string;
  link: string;
}

export type SendResult = { ok: true; devLink?: string } | { ok: false; reason: "not_configured" | "send_failed" };

/**
 * Kirim tautan masuk. Layanan email dipilih lewat variabel lingkungan:
 * - RESEND_API_KEY + EMAIL_FROM: kirim lewat API Resend.
 * - DEV_LOGIN_ECHO=1: tidak mengirim apa pun, tautan dikembalikan ke klien (lokal saja).
 * - selain itu: login email belum aktif.
 */
export async function sendLoginMail(env: Env, mail: LoginMail, fetcher: typeof fetch = fetch): Promise<SendResult> {
  if (env.DEV_LOGIN_ECHO === "1") return { ok: true, devLink: mail.link };
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { ok: false, reason: "not_configured" };
  const text = [
    "Halo,",
    "",
    "Klik tautan ini untuk masuk ke Kerja AI. Tautan berlaku 15 menit dan hanya bisa dipakai sekali:",
    mail.link,
    "",
    "Bila Anda tidak meminta tautan ini, abaikan email ini.",
  ].join("\n");
  try {
    const r = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [mail.to], subject: "Tautan masuk Kerja AI", text }),
    });
    return r.ok ? { ok: true } : { ok: false, reason: "send_failed" };
  } catch {
    return { ok: false, reason: "send_failed" };
  }
}
