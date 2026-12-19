/**
 * Sinkron perkara antar perangkat (server tahap 1).
 *
 * Satu perkara = satu "bundle": baris perkara dan semua baris terkait di state,
 * plus kunci localStorage modul milik perkara itu. Server menyimpan bundle utuh
 * dengan nomor revisi; klien mengingat revisi dan sidik (hash) terakhir yang
 * disinkronkan per perkara untuk tahu siapa yang berubah.
 */
import type { LocalData, WorkspaceData } from "./backup";
import type { Case } from "./types";

export const BUNDLE_VERSION = 1;

const ROWS_BY_CASE = ["docs", "chats", "timeline", "drafts", "bipartit", "mediasi", "phi", "pembuktian", "checklists", "perjanjian"] as const;
type RowKey = (typeof ROWS_BY_CASE)[number];

export interface CaseBundle {
  v: number;
  case: Case;
  rows: { [K in RowKey]: WorkspaceData[K] };
  local: LocalData;
}

/** Kunci localStorage modul yang milik satu perkara. */
export function caseLocalKeys(caseId: string, docIds: string[]): string[] {
  return [
    ...["args", "witnesses", "facts", "members", "analysis"].map((m) => `kerja/${m}/${caseId}`),
    ...docIds.map((d) => `kerja/segments/${d}`),
  ];
}

export function caseBundle(w: WorkspaceData, local: LocalData, caseId: string): CaseBundle | null {
  const c = w.cases.find((x) => x.id === caseId);
  if (!c) return null;
  const rows = {} as CaseBundle["rows"];
  for (const k of ROWS_BY_CASE) (rows as Record<string, unknown>)[k] = (w[k] as { caseId: string }[]).filter((r) => r.caseId === caseId);
  const bl: LocalData = {};
  for (const k of caseLocalKeys(caseId, rows.docs.map((d) => d.id))) if (local[k] !== undefined) bl[k] = local[k];
  return { v: BUNDLE_VERSION, case: c, rows, local: bl };
}

/** Pasang bundle ke workspace: semua baris perkara itu diganti isi bundle. */
export function applyCaseBundle(w: WorkspaceData, b: CaseBundle): WorkspaceData {
  const id = b.case.id;
  const out = { ...w, cases: [...w.cases.filter((c) => c.id !== id), b.case] } as WorkspaceData;
  for (const k of ROWS_BY_CASE) {
    const incoming = ((b.rows?.[k] ?? []) as { caseId: string }[]).filter((r) => r.caseId === id);
    (out as unknown as Record<string, unknown>)[k] = [...(w[k] as { caseId: string }[]).filter((r) => r.caseId !== id), ...incoming];
  }
  return out;
}

export function removeCase(w: WorkspaceData, caseId: string): WorkspaceData {
  const out = { ...w, cases: w.cases.filter((c) => c.id !== caseId) } as WorkspaceData;
  for (const k of ROWS_BY_CASE) (out as unknown as Record<string, unknown>)[k] = (w[k] as { caseId: string }[]).filter((r) => r.caseId !== caseId);
  if (out.activeCaseId === caseId) out.activeCaseId = out.cases[0]?.id ?? null;
  return out;
}

export function isCaseBundle(v: unknown): v is CaseBundle {
  if (!v || typeof v !== "object") return false;
  const b = v as Partial<CaseBundle>;
  return typeof b.v === "number" && b.v <= BUNDLE_VERSION && !!b.case && typeof b.case.id === "string" && !!b.rows && typeof b.rows === "object";
}

/** Sidik isi bundle. JSON dengan kunci objek diurutkan, supaya stabil. */
export async function bundleHash(b: CaseBundle): Promise<string> {
  const stable = JSON.stringify(b, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [z]) => (a < z ? -1 : a > z ? 1 : 0))) : v));
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(stable));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export interface RemoteMeta {
  caseId: string;
  rev: number;
  title: string;
  size: number;
  updatedAt: number;
  deleted: boolean;
}

export interface Known {
  rev: number;
  hash: string;
}

export type SyncAction =
  | { kind: "push"; caseId: string; baseRev: number }
  | { kind: "pull"; caseId: string }
  | { kind: "delete-remote"; caseId: string; baseRev: number }
  | { kind: "delete-local"; caseId: string }
  | { kind: "forget"; caseId: string }
  | { kind: "conflict"; caseId: string; remote: RemoteMeta };

/**
 * Tentukan langkah sinkron per perkara.
 * - local: perkara di perangkat ini beserta sidik isinya sekarang.
 * - known: revisi dan sidik saat terakhir sinkron di perangkat ini.
 * - remote: metadata di server (termasuk yang sudah dihapus).
 */
export function planSync(local: { id: string; hash: string }[], known: Record<string, Known>, remote: RemoteMeta[]): SyncAction[] {
  const out: SyncAction[] = [];
  const rmap = new Map(remote.map((r) => [r.caseId, r]));
  const lmap = new Map(local.map((l) => [l.id, l]));
  for (const l of local) {
    const r = rmap.get(l.id);
    const k = known[l.id];
    if (!r) {
      out.push({ kind: "push", caseId: l.id, baseRev: 0 });
      continue;
    }
    const localChanged = !k || k.hash !== l.hash;
    if (r.deleted) {
      // Dihapus di perangkat lain. Ikut hapus hanya bila di sini tidak ada perubahan.
      out.push(k && !localChanged && k.rev === r.rev - 1 ? { kind: "delete-local", caseId: l.id } : { kind: "push", caseId: l.id, baseRev: r.rev });
      continue;
    }
    if (!k) {
      out.push({ kind: "conflict", caseId: l.id, remote: r });
      continue;
    }
    const remoteChanged = r.rev !== k.rev;
    if (localChanged && remoteChanged) out.push({ kind: "conflict", caseId: l.id, remote: r });
    else if (localChanged) out.push({ kind: "push", caseId: l.id, baseRev: r.rev });
    else if (remoteChanged) out.push({ kind: "pull", caseId: l.id });
  }
  for (const r of remote) {
    if (lmap.has(r.caseId)) continue;
    const k = known[r.caseId];
    if (r.deleted) {
      if (k) out.push({ kind: "forget", caseId: r.caseId });
      continue;
    }
    if (k && k.rev === r.rev) out.push({ kind: "delete-remote", caseId: r.caseId, baseRev: r.rev });
    else out.push({ kind: "pull", caseId: r.caseId });
  }
  // Perkara yang pernah disinkronkan, sudah dihapus di sini, dan tidak ada di server.
  for (const id of Object.keys(known)) if (!lmap.has(id) && !rmap.has(id)) out.push({ kind: "forget", caseId: id });
  return out;
}
