#!/usr/bin/env node
/**
 * Merges corpus/regulations/*.json into src/data/corpus.json with stable
 * citation ids. Run after scripts/build-corpus.py.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const regDir = resolve(root, "corpus/regulations");
const files = readdirSync(regDir).filter((f) => f.endsWith(".json")).sort();

const articles = [];
const regulations = [];

for (const name of files) {
  const file = JSON.parse(readFileSync(resolve(regDir, name), "utf8"));
  const meta = file;
  regulations.push({
    slug: meta.slug,
    short: meta.short,
    title: meta.title,
    kind: meta.kind,
    number: meta.number,
    year: meta.year,
    source: meta.source,
    status: meta.status,
    note: meta.note || null,
    articles: file.articles.length,
  });
  for (const a of file.articles) {
    const text = String(a.text || "")
      .replace(/\s+\n/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
    if (!text) continue;
    articles.push({
      id: `${meta.slug}:${a.pasal}`,
      reg: meta.short,
      slug: meta.slug,
      kind: meta.kind,
      year: meta.year,
      pasal: a.pasal,
      bab: a.bab || null,
      babTitle: a.bab_title || null,
      ayat: (a.ayat || []).map((x) => ({ no: x.no, text: x.text })),
      text,
      citation: meta.kind === "PUTUSAN" ? `${meta.short} ${a.pasal}` : `${meta.short} Pasal ${a.pasal}`,
      target: a.target || null,
      amendedBy: null,
      amendment: null,
    });
  }
}

// Mark UU 13/2003 articles that UU 6/2023 Pasal 81 amends, so the UI can warn
// that the bundled 2003 text may no longer be the operative wording.
const bySlugPasal = new Map(articles.map((a) => [`${a.slug}:${a.pasal}`, a]));
for (const a of articles) {
  if (a.slug !== "uu6-2023" || !a.target || !/^\d+$/.test(a.target)) continue;
  const target = bySlugPasal.get(`uu13-2003:${a.target}`);
  if (target) {
    target.amendedBy = "UU 6/2023";
    target.amendment = `Pasal 81 angka ${a.pasal.split(" ").pop()}`;
  }
}

mkdirSync(resolve(root, "app/src/data"), { recursive: true });
writeFileSync(
  resolve(root, "app/src/data/corpus.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), regulations, articles }, null, 0),
);
console.log(`corpus.json: ${articles.length} articles from ${regulations.length} regulations`);
