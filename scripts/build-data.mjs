#!/usr/bin/env node
/**
 * Merges corpus/regulations/*.json into src/data/corpus.json with stable
 * citation ids. Run after scripts/build-corpus.py.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const index = JSON.parse(readFileSync(resolve(root, "corpus/index.json"), "utf8"));

const articles = [];
const regulations = [];

for (const meta of index) {
  const file = JSON.parse(
    readFileSync(resolve(root, "corpus/regulations", `${meta.slug}.json`), "utf8"),
  );
  regulations.push({
    slug: meta.slug,
    short: meta.short,
    title: meta.title,
    kind: meta.kind,
    number: meta.number,
    year: meta.year,
    source: meta.source,
    status: meta.status,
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
      citation: `${meta.short} Pasal ${a.pasal}`,
    });
  }
}

mkdirSync(resolve(root, "app/src/data"), { recursive: true });
writeFileSync(
  resolve(root, "app/src/data/corpus.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), regulations, articles }, null, 0),
);
console.log(`corpus.json: ${articles.length} articles from ${regulations.length} regulations`);
