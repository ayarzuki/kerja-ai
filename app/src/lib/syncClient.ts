/** Klien API server (akun dan sinkron perkara). */
import type { LocalData, WorkspaceData } from "./backup";
import { bundleHash, caseBundle, isCaseBundle, planSync, type CaseBundle, type Known, type RemoteMeta, type SyncAction } from "./sync";

export interface User {
  id: string;
  email: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  meta?: RemoteMeta | null;
  constructor(status: number, code: string, message: string, meta?: RemoteMeta | null) {
    super(message);
    this.status = status;
    this.code = code;
    this.meta = meta;
  }
}

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export function createApi(fetcher: Fetcher = (i, init) => fetch(i, init)) {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const method = init.method ?? "GET";
    const headers: Record<string, string> = { accept: "application/json" };
    if (method !== "GET") headers["x-kerja-ai"] = "1";
    if (init.body) headers["content-type"] = "application/json";
    let r: Response;
    try {
      r = await fetcher(path, { ...init, method, headers, credentials: "same-origin" });
    } catch {
      throw new ApiError(0, "offline", "Tidak bisa menghubungi server. Periksa koneksi.");
    }
    const type = r.headers.get("content-type") || "";
    if (!type.includes("application/json")) throw new ApiError(r.status, "no_server", "Server Kerja AI belum aktif di alamat ini. Mode lokal tetap berjalan.");
    const data = (await r.json()) as Record<string, unknown>;
    if (!r.ok) throw new ApiError(r.status, String(data.error ?? "error"), String(data.message ?? "Permintaan gagal."), data.meta as RemoteMeta | null | undefined);
    return data as T;
  }
  const j = (b: unknown) => JSON.stringify(b);
  return {
    health: () => call<{ ok: boolean }>("/api/health"),
    me: () => call<{ user: User }>("/api/auth/me").then((r) => r.user),
    register: (email: string, password: string) => call<{ user: User }>("/api/auth/register", { method: "POST", body: j({ email, password }) }).then((r) => r.user),
    login: (email: string, password: string) => call<{ user: User }>("/api/auth/login", { method: "POST", body: j({ email, password }) }).then((r) => r.user),
    changePassword: (current: string, next: string) => call<{ ok: true }>("/api/auth/password", { method: "POST", body: j({ current, next }) }),
    logout: () => call<{ ok: true }>("/api/auth/logout", { method: "POST" }),
    list: () => call<{ cases: RemoteMeta[] }>("/api/sync/cases").then((r) => r.cases),
    get: (id: string) => call<{ meta: RemoteMeta; bundle: unknown }>(`/api/sync/cases/${encodeURIComponent(id)}`),
    put: (id: string, baseRev: number, title: string, bundle: CaseBundle) => call<{ meta: RemoteMeta }>(`/api/sync/cases/${encodeURIComponent(id)}`, { method: "PUT", body: j({ baseRev, title, bundle }) }).then((r) => r.meta),
    del: (id: string, baseRev: number) => call<{ meta?: RemoteMeta }>(`/api/sync/cases/${encodeURIComponent(id)}`, { method: "DELETE", body: j({ baseRev }) }),
    deleteAccount: () => call<{ ok: true }>("/api/account", { method: "DELETE" }),
  };
}

export type Api = ReturnType<typeof createApi>;

/** Perubahan yang harus dipasang ke state setelah sinkron. */
export interface SyncOutcome {
  pulled: CaseBundle[];
  removed: string[];
  known: Record<string, Known>;
  conflicts: { caseId: string; title: string; remote: RemoteMeta }[];
  pushed: number;
  deletedRemote: number;
  errors: { caseId: string; message: string }[];
}

async function pull(api: Api, caseId: string, out: SyncOutcome) {
  const r = await api.get(caseId);
  if (!isCaseBundle(r.bundle) || r.bundle.case.id !== caseId) throw new ApiError(0, "bad_bundle", "Salinan di server tidak bisa dibaca.");
  out.pulled.push(r.bundle);
  out.known[caseId] = { rev: r.meta.rev, hash: await bundleHash(r.bundle) };
}

async function push(api: Api, w: WorkspaceData, local: LocalData, caseId: string, baseRev: number, out: SyncOutcome) {
  const b = caseBundle(w, local, caseId)!;
  const meta = await api.put(caseId, baseRev, b.case.title, b);
  out.known[caseId] = { rev: meta.rev, hash: await bundleHash(b) };
  out.pushed++;
}

/** Jalankan satu putaran sinkron. Tidak mengubah state; hasilnya dipasang pemanggil. */
export async function runSync(api: Api, w: WorkspaceData, local: LocalData, known: Record<string, Known>): Promise<SyncOutcome> {
  const remote = await api.list();
  const localCases = await Promise.all(w.cases.map(async (c) => ({ id: c.id, hash: await bundleHash(caseBundle(w, local, c.id)!) })));
  const actions = planSync(localCases, known, remote);
  const out: SyncOutcome = { pulled: [], removed: [], known: { ...known }, conflicts: [], pushed: 0, deletedRemote: 0, errors: [] };
  for (const a of actions) {
    try {
      await step(api, w, local, a, out);
    } catch (e) {
      if (e instanceof ApiError && e.code === "conflict" && e.meta) {
        out.conflicts.push({ caseId: a.caseId, title: e.meta.title, remote: e.meta });
      } else {
        out.errors.push({ caseId: a.caseId, message: e instanceof Error ? e.message : String(e) });
      }
    }
  }
  return out;
}

async function step(api: Api, w: WorkspaceData, local: LocalData, a: SyncAction, out: SyncOutcome) {
  switch (a.kind) {
    case "push":
      return push(api, w, local, a.caseId, a.baseRev, out);
    case "pull":
      return pull(api, a.caseId, out);
    case "delete-remote":
      await api.del(a.caseId, a.baseRev);
      delete out.known[a.caseId];
      out.deletedRemote++;
      return;
    case "delete-local":
      out.removed.push(a.caseId);
      delete out.known[a.caseId];
      return;
    case "forget":
      delete out.known[a.caseId];
      return;
    case "conflict":
      out.conflicts.push({ caseId: a.caseId, title: a.remote.title, remote: a.remote });
      return;
  }
}

/** Selesaikan konflik: pakai versi perangkat ini (timpa server) atau versi server. */
export async function resolveConflict(api: Api, w: WorkspaceData, local: LocalData, known: Record<string, Known>, caseId: string, pick: "local" | "remote", remoteRev: number): Promise<SyncOutcome> {
  const out: SyncOutcome = { pulled: [], removed: [], known: { ...known }, conflicts: [], pushed: 0, deletedRemote: 0, errors: [] };
  try {
    if (pick === "remote") await pull(api, caseId, out);
    else await push(api, w, local, caseId, remoteRev, out);
  } catch (e) {
    if (e instanceof ApiError && e.code === "conflict" && e.meta) out.conflicts.push({ caseId, title: e.meta.title, remote: e.meta });
    else out.errors.push({ caseId, message: e instanceof Error ? e.message : String(e) });
  }
  return out;
}
