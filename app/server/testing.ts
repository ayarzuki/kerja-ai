// Pengganti D1 dan R2 untuk tes: D1 memakai SQLite bawaan Node (node:sqlite),
// jadi SQL yang diuji sama dengan yang dijalankan di D1.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import type { D1Like, D1Result, D1Statement, Env, R2Like } from "./types";

class Stmt implements D1Statement {
  private db: DatabaseSync;
  private sql: string;
  private params: unknown[];
  constructor(db: DatabaseSync, sql: string, params: unknown[] = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }
  bind(...values: unknown[]): D1Statement {
    return new Stmt(this.db, this.sql, values);
  }
  private p() {
    return this.params.map((v) => (v === undefined ? null : typeof v === "boolean" ? Number(v) : v)) as (string | number | null)[];
  }
  async first<T>(): Promise<T | null> {
    return ((this.db.prepare(this.sql).get(...this.p()) as T) ?? null) as T | null;
  }
  async all<T>(): Promise<D1Result<T>> {
    return { results: this.db.prepare(this.sql).all(...this.p()) as T[], meta: { changes: 0 } };
  }
  async run(): Promise<D1Result> {
    const r = this.db.prepare(this.sql).run(...this.p());
    return { results: [], meta: { changes: Number(r.changes) } };
  }
}

export function fakeD1(): D1Like & { db: DatabaseSync } {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8"));
  return {
    db,
    prepare: (sql) => new Stmt(db, sql),
    async batch(stmts) {
      db.exec("BEGIN");
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

export function fakeR2(): R2Like & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async put(key, value) {
      store.set(key, value);
    },
    async get(key) {
      const v = store.get(key);
      return v === undefined ? null : { text: async () => v };
    },
    async delete(keys) {
      for (const k of Array.isArray(keys) ? keys : [keys]) store.delete(k);
    },
    async list({ prefix }) {
      return { objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false };
    },
  };
}

export function testEnv(over: Partial<Env> = {}): Env & { DB: ReturnType<typeof fakeD1>; FILES: ReturnType<typeof fakeR2> } {
  return { DB: fakeD1(), FILES: fakeR2(), APP_URL: "https://kerja-ai.test", DEV_LOGIN_ECHO: "1", ...over } as Env & { DB: ReturnType<typeof fakeD1>; FILES: ReturnType<typeof fakeR2> };
}
