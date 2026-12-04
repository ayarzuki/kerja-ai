import { get, set, del } from "idb-keyval";

const PREFIX = "kerja-ai/v1/";

export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await get<T>(PREFIX + key);
    return v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

export async function save<T>(key: string, value: T): Promise<void> {
  try {
    await set(PREFIX + key, value);
  } catch {
    /* private mode / quota — the UI still works for this session */
  }
}

export async function drop(key: string): Promise<void> {
  try {
    await del(PREFIX + key);
  } catch {
    /* noop */
  }
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}
