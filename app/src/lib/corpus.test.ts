import { describe, expect, it } from "vitest";
import { CORPUS_LABEL, CORPUS_META, articles, regulations, searchCorpus } from "./corpus";

describe("korpus", () => {
  it("tidak ada pasal kosong atau id ganda", () => {
    expect(new Set(articles.map((a) => a.id)).size).toBe(articles.length);
    for (const a of articles) expect(a.text.trim().length, a.id).toBeGreaterThan(10);
  });

  it("jumlah sumber per regulasi tidak turun diam-diam", () => {
    const count = (slug: string) => articles.filter((a) => a.slug === slug).length;
    for (const r of regulations) expect(count(r.slug), r.slug).toBe(r.articles);
    expect(CORPUS_META.articles).toBe(articles.length);
  });

  const KUERI = [
    "pesangon efisiensi",
    "PKWT jangka waktu",
    "bipartit 30 hari kerja",
    "anjuran mediator",
    "perjanjian bersama didaftarkan",
    "mangkir 5 hari",
    "surat peringatan",
    "uang penghargaan masa kerja",
    "putusan 50 hari kerja",
    "upah lembur",
  ];

  it.each(KUERI)("snapshot pencarian: %s", (q) => {
    const hits = searchCorpus(q, 5).map((h) => h.article.citation);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits).toMatchSnapshot();
  });
});

describe("label korpus", () => {
  it("memisahkan pasal dan ringkasan putusan", () => {
    expect(CORPUS_META.pasal + CORPUS_META.briefs).toBe(CORPUS_META.articles);
    expect(CORPUS_META.briefs).toBe(articles.filter((a) => a.kind === "PUTUSAN").length);
    expect(CORPUS_LABEL).toBe(`${CORPUS_META.articles} sumber (${CORPUS_META.pasal} pasal + ${CORPUS_META.briefs} ringkasan putusan)`);
  });
});
