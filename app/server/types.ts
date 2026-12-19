/**
 * Tipe minimal untuk binding Cloudflare yang dipakai server. Ditulis sendiri
 * agar tidak perlu dependensi @cloudflare/workers-types; bentuknya mengikuti
 * API D1 dan R2 yang dipakai di kode ini saja.
 */
export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: { changes: number };
}
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Like {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<D1Result[]>;
}
export interface R2ObjectBodyLike {
  text(): Promise<string>;
}
export interface R2Like {
  put(key: string, value: string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(keys: string | string[]): Promise<void>;
  list(options: { prefix: string; cursor?: string }): Promise<{ objects: { key: string }[]; truncated: boolean; cursor?: string }>;
}

export interface Env {
  DB: D1Like;
  FILES: R2Like;
  /** Alamat publik aplikasi untuk tautan di email, mis. https://kerja-ai.cv */
  APP_URL?: string;
  /** Pengirim email. Kosong berarti login email belum dikonfigurasi. */
  EMAIL_FROM?: string;
  /** Kunci API Resend (secret). Hanya dipakai bila diisi. */
  RESEND_API_KEY?: string;
  /** "1" hanya untuk pengembangan lokal: tautan masuk dikembalikan di respons, tanpa email. */
  DEV_LOGIN_ECHO?: string;
}
