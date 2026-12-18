/**
 * Ekspor/impor workspace (ROADMAP #12).
 *
 * State inti tinggal di IndexedDB; sebagian modul (argumen, saksi, fakta,
 * analisis, anggota, transkrip, input pasca-PHK) menyimpan datanya di
 * localStorage per kunci. Dokumen disimpan sebagai teks hasil ekstraksi (tanpa
 * berkas asli), jadi satu berkas JSON sudah memuat seluruh workspace. API key
 * tidak pernah ikut diekspor.
 *
 * Cadangan terenkripsi memakai WebCrypto: PBKDF2-SHA256 untuk menurunkan kunci
 * dari frasa sandi, lalu AES-GCM. Frasa sandi dan kunci tidak keluar dari
 * browser.
 */
import type { Bipartit, Case, ChatMsg, Checklist, Doc, Draft, Mediasi, Pembuktian, PerjanjianBersama, Phi, Settings, TimelineEvent } from "./types";

export const BACKUP_FORMAT = "kerja-ai-backup";
export const BACKUP_VERSION = 1;
const KDF_ITER = 250_000;

export interface WorkspaceData {
  cases: Case[];
  docs: Doc[];
  chats: ChatMsg[];
  timeline: TimelineEvent[];
  drafts: Draft[];
  bipartit: Bipartit[];
  mediasi: Mediasi[];
  phi: Phi[];
  pembuktian: Pembuktian[];
  checklists: Checklist[];
  perjanjian: PerjanjianBersama[];
  activeCaseId: string | null;
  settings: Settings;
}

/** Koleksi yang berisi banyak baris per perkara, dibedakan dengan `id`. */
const BY_ID = ["cases", "docs", "chats", "timeline", "drafts"] as const;
/** Koleksi dengan satu baris per perkara, dibedakan dengan `caseId`. */
const BY_CASE = ["bipartit", "mediasi", "phi", "pembuktian", "checklists", "perjanjian"] as const;
export const COLLECTIONS = [...BY_ID, ...BY_CASE] as const;
export type Collection = (typeof COLLECTIONS)[number];

export const COLLECTION_LABEL: Record<Collection, string> = {
  cases: "Perkara",
  docs: "Dokumen",
  chats: "Pesan chat",
  timeline: "Kronologi",
  drafts: "Draf",
  bipartit: "Bipartit",
  mediasi: "Mediasi",
  phi: "Sidang PHI",
  pembuktian: "Bukti",
  checklists: "Checklist",
  perjanjian: "Perjanjian Bersama",
};

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data?: Omit<WorkspaceData, "settings"> & { settings: Omit<Settings, "apiKey">; local?: LocalData };
  encrypted?: { alg: "AES-GCM"; kdf: "PBKDF2-SHA256"; iter: number; salt: string; iv: string; data: string };
}

export type Counts = Record<Collection, number>;

/** Isi localStorage milik modul, kunci → teks JSON mentah. */
export type LocalData = Record<string, string>;

/** Kunci localStorage modul yang ikut dicadangkan. Cermin pengaturan (berisi API key) tidak ikut. */
export function isModuleKey(k: string): boolean {
  if (k === "kerja-ai/v1/state") return false;
  return k.startsWith("kerja/") || k.startsWith("kerja-ai/v1/");
}

type KV = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

export function collectLocal(store: KV): LocalData {
  const out: LocalData = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && isModuleKey(k)) out[k] = store.getItem(k) ?? "";
  }
  return out;
}

/** Terapkan data modul: "ganti" menghapus kunci modul yang ada dulu; "gabung" hanya mengisi kunci yang belum ada. */
export function applyLocal(store: KV, incoming: LocalData, mode: ImportMode): number {
  if (mode === "ganti") for (const k of Object.keys(collectLocal(store))) store.removeItem(k);
  let n = 0;
  for (const [k, v] of Object.entries(incoming)) {
    if (!isModuleKey(k) || typeof v !== "string") continue;
    if (mode === "gabung" && store.getItem(k) !== null) continue;
    store.setItem(k, v);
    n++;
  }
  return n;
}

export function counts(d: Pick<WorkspaceData, Collection>): Counts {
  return Object.fromEntries(COLLECTIONS.map((k) => [k, d[k].length])) as Counts;
}

function plainData(w: WorkspaceData): NonNullable<BackupFile["data"]> {
  const { apiKey: _drop, ...settings } = w.settings;
  void _drop;
  const out = { activeCaseId: w.activeCaseId, settings } as NonNullable<BackupFile["data"]>;
  for (const k of COLLECTIONS) (out as unknown as Record<string, unknown>)[k] = w[k];
  return out;
}

// --- base64 tanpa Buffer, supaya jalan di browser dan Node -----------------
function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Bangun berkas cadangan. Dengan `passphrase`, isi data dienkripsi AES-GCM. */
export async function buildBackup(w: WorkspaceData, now: Date, passphrase?: string, local: LocalData = {}): Promise<BackupFile> {
  const head = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString() } as const;
  const data = { ...plainData(w), local };
  if (!passphrase) return { ...head, data };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, KDF_ITER);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  return { ...head, encrypted: { alg: "AES-GCM", kdf: "PBKDF2-SHA256", iter: KDF_ITER, salt: toB64(salt), iv: toB64(iv), data: toB64(ct) } };
}

export function backupFileName(now: Date, encrypted: boolean): string {
  const d = now.toISOString().slice(0, 10);
  return `kerja-ai-cadangan-${d}${encrypted ? "-terenkripsi" : ""}.json`;
}

export type ParseResult =
  | { ok: true; data: WorkspaceData; local: LocalData; exportedAt: string; counts: Counts }
  | { ok: false; error: string; needsPassphrase?: boolean };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function validate(d: unknown): { ok: true; data: WorkspaceData; local: LocalData } | { ok: false; error: string } {
  if (!isObj(d)) return { ok: false, error: "Isi cadangan tidak berbentuk objek." };
  for (const k of COLLECTIONS) {
    const arr = d[k];
    if (arr === undefined) continue; // koleksi baru yang belum ada di versi lama
    if (!Array.isArray(arr)) return { ok: false, error: `Bagian "${COLLECTION_LABEL[k]}" bukan daftar.` };
    const keyField = (BY_ID as readonly string[]).includes(k) ? "id" : "caseId";
    for (const row of arr) {
      if (!isObj(row) || typeof row[keyField] !== "string" || !row[keyField]) return { ok: false, error: `Ada baris "${COLLECTION_LABEL[k]}" tanpa ${keyField}.` };
      if (k !== "cases" && keyField === "id" && typeof row.caseId !== "string") return { ok: false, error: `Ada baris "${COLLECTION_LABEL[k]}" tanpa caseId.` };
    }
  }
  const out = {} as WorkspaceData;
  for (const k of COLLECTIONS) (out as unknown as Record<string, unknown>)[k] = Array.isArray(d[k]) ? d[k] : [];
  out.activeCaseId = typeof d.activeCaseId === "string" ? d.activeCaseId : null;
  out.settings = (isObj(d.settings) ? d.settings : {}) as unknown as Settings;
  const local: LocalData = {};
  if (isObj(d.local)) for (const [k, v] of Object.entries(d.local)) if (isModuleKey(k) && typeof v === "string") local[k] = v;
  return { ok: true, data: out, local };
}

/** Baca dan validasi teks berkas cadangan. Tidak mengubah apa pun. */
export async function parseBackup(text: string, passphrase?: string): Promise<ParseResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "Berkas bukan JSON yang valid." };
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) return { ok: false, error: "Berkas ini bukan cadangan Kerja AI." };
  if (typeof raw.version !== "number" || raw.version > BACKUP_VERSION) return { ok: false, error: "Versi cadangan lebih baru dari aplikasi ini. Muat ulang aplikasi lalu coba lagi." };
  const exportedAt = typeof raw.exportedAt === "string" ? raw.exportedAt : "";
  let body: unknown = raw.data;
  if (isObj(raw.encrypted)) {
    const e = raw.encrypted;
    if (!passphrase) return { ok: false, error: "Cadangan ini terenkripsi. Masukkan frasa sandinya.", needsPassphrase: true };
    try {
      const key = await deriveKey(passphrase, fromB64(String(e.salt)), Number(e.iter) || KDF_ITER);
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(String(e.iv)) }, key, fromB64(String(e.data)));
      body = JSON.parse(new TextDecoder().decode(pt));
    } catch {
      return { ok: false, error: "Frasa sandi salah atau berkas rusak.", needsPassphrase: true };
    }
  }
  const v = validate(body);
  if (!v.ok) return v;
  return { ok: true, data: v.data, local: v.local, exportedAt, counts: counts(v.data) };
}

export type ImportMode = "gabung" | "ganti";

/**
 * Gabungkan cadangan ke workspace sekarang.
 * - "ganti": seluruh data perkara diganti isi cadangan.
 * - "gabung": hanya menambah baris yang belum ada; baris dengan id (atau
 *   caseId untuk modul per perkara) yang sama tidak ditimpa.
 * API key di perangkat ini selalu dipertahankan.
 */
export function applyBackup(current: WorkspaceData, incoming: WorkspaceData, mode: ImportMode): WorkspaceData {
  const settings: Settings = { ...current.settings, ...incoming.settings, apiKey: current.settings.apiKey };
  if (mode === "ganti") {
    const activeCaseId = incoming.cases.some((c) => c.id === incoming.activeCaseId) ? incoming.activeCaseId : incoming.cases[0]?.id ?? null;
    return { ...incoming, activeCaseId, settings };
  }
  const out = { ...current, settings: current.settings } as WorkspaceData;
  const rec = out as unknown as Record<string, unknown>;
  for (const k of BY_ID) {
    const have = new Set(current[k].map((r) => r.id));
    rec[k] = [...current[k], ...(incoming[k] as { id: string }[]).filter((r) => !have.has(r.id))];
  }
  for (const k of BY_CASE) {
    const have = new Set(current[k].map((r) => r.caseId));
    rec[k] = [...current[k], ...(incoming[k] as { caseId: string }[]).filter((r) => !have.has(r.caseId))];
  }
  return out;
}

/** Berapa baris yang akan ditambahkan bila mode "gabung". */
export function mergePreview(current: WorkspaceData, incoming: WorkspaceData): Counts {
  const merged = applyBackup(current, incoming, "gabung");
  return Object.fromEntries(COLLECTIONS.map((k) => [k, merged[k].length - current[k].length])) as Counts;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}
