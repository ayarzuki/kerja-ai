#!/usr/bin/env node
/**
 * Pemeriksaan build produksi (app/dist):
 * - setiap aset yang dirujuk index.html benar-benar ada (tidak 404);
 * - tidak ada metadata C2PA/JUMBF di aset;
 * - ukuran JS awal tidak melewati anggaran.
 * Jalankan setelah `npm run build`.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dist = resolve(dirname(fileURLToPath(import.meta.url)), "../app/dist");
// Anggaran JS awal (entry chunk, belum gzip). Turunkan setelah route splitting.
const BUDGET_ENTRY_KB = Number(process.env.BUDGET_ENTRY_KB ?? 1000);

const fail = [];
if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html tidak ada — jalankan npm run build dulu.");
  process.exit(1);
}
const html = readFileSync(join(dist, "index.html"), "utf8");
const refs = [...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)].map((m) => m[1]);
for (const r of refs) if (!existsSync(join(dist, r))) fail.push(`404: ${r} dirujuk index.html tetapi tidak ada di dist`);

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(dist)) {
  const body = readFileSync(f).toString("latin1").toLowerCase();
  if (body.includes("c2pa") || body.includes("jumbf")) fail.push(`C2PA/JUMBF ditemukan di ${f.slice(dist.length + 1)}`);
}

const entries = refs.filter((r) => r.endsWith(".js"));
for (const e of entries) {
  const kb = statSync(join(dist, e)).size / 1024;
  console.log(`entry ${e}: ${kb.toFixed(0)} kB (anggaran ${BUDGET_ENTRY_KB} kB)`);
  if (kb > BUDGET_ENTRY_KB) fail.push(`${e} ${kb.toFixed(0)} kB melebihi anggaran ${BUDGET_ENTRY_KB} kB`);
}

if (fail.length) {
  console.error(fail.map((f) => `✗ ${f}`).join("\n"));
  process.exit(1);
}
console.log(`✓ dist bersih: ${refs.length} rujukan, ${entries.length} entry JS`);
