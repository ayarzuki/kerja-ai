import raw from "../data/corpus.json";

export interface Article {
  id: string;
  reg: string;
  slug: string;
  kind: string;
  year: number;
  pasal: string;
  bab: string | null;
  babTitle: string | null;
  ayat: { no: string; text: string }[];
  text: string;
  citation: string;
  target?: string | null;
  amendedBy?: string | null;
  amendment?: string | null;
}

export interface Regulation {
  slug: string;
  short: string;
  title: string;
  kind: string;
  number: string;
  year: number;
  source: string;
  status: string;
  articles: number;
}

export const regulations: Regulation[] = (raw as any).regulations;
export const articles: Article[] = (raw as any).articles;
export const CORPUS_META = {
  generatedAt: (raw as any).generatedAt as string,
  /** Semua sumber yang bisa dicari: pasal peraturan + ringkasan putusan. */
  articles: articles.length,
  /** Pasal peraturan saja (tanpa ringkasan putusan). */
  pasal: articles.filter((a) => a.kind !== "PUTUSAN").length,
  /** Ringkasan amar putusan PHI. */
  briefs: articles.filter((a) => a.kind === "PUTUSAN").length,
  regulations: regulations.length,
};

/** Tanggal register sumber hukum (docs/LEGAL-SOURCES.md) terakhir dicek terhadap salinan resmi. */
export const LEGAL_SOURCES_VERIFIED = "2026-12-18";
export const LEGAL_SOURCES_URL = "https://github.com/ayarzuki/kerja-ai/blob/main/docs/LEGAL-SOURCES.md";

/** "459 sumber (456 pasal + 3 ringkasan putusan)" */
export const CORPUS_LABEL = `${CORPUS_META.articles} sumber (${CORPUS_META.pasal} pasal + ${CORPUS_META.briefs} ringkasan putusan)`;

const STOP = new Set(
  `yang dan atau di ke dari untuk pada dengan dalam adalah itu ini akan tidak bisa dapat oleh sebagai juga karena jika maka telah sudah belum bila apabila bagi terhadap antara secara sesuai menurut berdasarkan hal pasal ayat huruf angka sepanjang mengenai adanya ada menjadi dibuat dilakukan diberikan berhak wajib harus paling paling sedikit kurang lebih serta namun tetapi sedangkan yaitu yakni adalah ialah merupakan seorang para kami kita anda saya mereka dia nya pun kah lah per untuknya nya`.split(
    /\s+/,
  ),
);

/** Very light Indonesian stemming: enough for BM25 recall, not linguistics. */
export function stem(w: string): string {
  let s = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (s.length < 4) return s;
  for (const p of ["memper", "member", "meng", "meny", "menge", "mem", "men", "pen", "peng", "pem", "per", "ber", "ter", "ke", "se", "di", "me"]) {
    if (s.startsWith(p) && s.length - p.length >= 4) {
      s = s.slice(p.length);
      break;
    }
  }
  for (const suf of ["kannya", "annya", "nya", "kan", "an", "i"]) {
    if (s.endsWith(suf) && s.length - suf.length >= 4) {
      s = s.slice(0, -suf.length);
      break;
    }
  }
  return s;
}

const SYNONYMS: Record<string, string[]> = {
  phk: ["pemutusan", "hubungan", "kerja", "pesangon"],
  pesangon: ["uang", "pesangon", "phk"],
  upah: ["upah", "gaji", "pengupahan"],
  gaji: ["upah", "gaji"],
  kontrak: ["pkwt", "perjanjian", "kerja", "waktu", "tertentu"],
  pkwt: ["pkwt", "kontrak", "perjanjian", "kerja", "waktu", "tertentu"],
  pkwtt: ["pkwtt", "perjanjian", "kerja", "waktu", "tidak", "tertentu", "tetap"],
  lembur: ["lembur", "waktu", "kerja", "kelebihan"],
  cuti: ["cuti", "istirahat", "tahunan"],
  resign: ["mengundurkan", "diri", "pengunduran"],
  mangkir: ["mangkir", "tidak", "hadir", "lima", "hari"],
  sp: ["surat", "peringatan", "pelanggaran"],
  pailit: ["pailit", "kepailitan"],
  efisiensi: ["efisiensi", "kerugian", "perusahaan"],
  pensiun: ["pensiun", "usia"],
  phk_massal: ["phk", "massal", "efisiensi"],
  outsourcing: ["alih", "daya", "outsourcing"],
  alihdaya: ["alih", "daya"],
  pekerja: ["pekerja", "buruh", "tenaga", "kerja"],
  buruh: ["pekerja", "buruh"],
  perselisihan: ["perselisihan", "hubungan", "industrial", "phi"],
  phi: ["pengadilan", "hubungan", "industrial"],
  bipartit: ["bipartit", "perundingan"],
  mediasi: ["mediasi", "mediator", "disnaker"],
  pesangon_phk: ["pesangon", "phk", "pemutusan"],
};

export interface Index {
  docs: { id: string; tf: Map<string, number>; len: number; a: Article }[];
  df: Map<string, number>;
  avgdl: number;
}

export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const w of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (w.length < 2 || STOP.has(w)) continue;
    out.push(stem(w));
  }
  return out;
}

export function expandQuery(q: string): string[] {
  const base = tokenize(q);
  const extra: string[] = [];
  for (const w of base) {
    for (const [k, v] of Object.entries(SYNONYMS)) {
      if (w === stem(k) || k === w) extra.push(...v.map(stem));
    }
  }
  return [...base, ...extra];
}

export function buildIndex(items: Article[]): Index {
  const df = new Map<string, number>();
  const docs = items.map((a) => {
    const text = `${a.citation} ${a.babTitle ?? ""} ${a.text}`;
    const toks = tokenize(text);
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
    return { id: a.id, tf, len: toks.length, a };
  });
  const avgdl = docs.reduce((s, d) => s + d.len, 0) / Math.max(1, docs.length);
  return { docs, df, avgdl };
}

let _index: Index | null = null;
export function corpusIndex(): Index {
  if (!_index) _index = buildIndex(articles);
  return _index;
}


/**
 * Curated relevance prior. BM25 alone over-rewards long articles that repeat an
 * abbreviation; these are the canonical articles practitioners cite for the
 * most common questions. Each entry is a question pattern → canonical article.
 * Keep this list small and reviewable: it is a ranking nudge, never a source of
 * truth (the answer still quotes the article text).
 */
const TOPIC_BOOST: { re: RegExp; ids: string[] }[] = [
  { re: /pkwt.*(pkwtt|tetap)|demi hukum|berubah menjadi pkwtt/i, ids: ["uu6-2023:81 angka 15", "uu13-2003:59", "uu13-2003:57"] },
  { re: /perpanjangan pkwt|jangka waktu pkwt|pkwt 5 tahun/i, ids: ["pp35-2021:8"] },
  { re: /tabel pesangon|hitung pesangon|uang pesangon|upmk/i, ids: ["pp35-2021:40", "uu6-2023:81 angka 47"] },
  { re: /surat peringatan|\bsp1\b|\bsp3\b|pelanggaran/i, ids: ["pp35-2021:52"] },
  { re: /mangkir|tidak masuk 5 hari/i, ids: ["pp35-2021:51"] },
  { re: /pensiun|usia pensiun/i, ids: ["pp35-2021:56"] },
  { re: /sakit berkepanjangan|cacat|kecelakaan kerja/i, ids: ["pp35-2021:55"] },
  { re: /uang pisah|mengundurkan diri|resign/i, ids: ["pp35-2021:50"] },
  { re: /alih daya|outsourcing/i, ids: ["uu13-2003:66"] },
  { re: /lembur|waktu kerja|jam kerja/i, ids: ["uu13-2003:78"] },
  { re: /cuti tahunan|hak cuti/i, ids: ["uu13-2003:79"] },
  { re: /upah minimum|ump|umk/i, ids: ["uu13-2003:89", "uu13-2003:90"] },
  { re: /mediasi|bipartit|tripartit|phi/i, ids: ["uu2-2004:3", "uu2-2004:1"] },
  { re: /phk sepihak|phk tanpa|pemutusan hubungan kerja/i, ids: ["pp35-2021:41", "uu13-2003:151", "uu6-2023:81 angka 40"] },
];

export interface Hit {
  article: Article;
  score: number;
  boosted?: boolean;
}

export function searchCorpus(query: string, k = 6): Hit[] {
  const idx = corpusIndex();
  const q = expandQuery(query);
  if (!q.length) return [];
  const N = idx.docs.length;
  const k1 = 1.4;
  const b = 0.72;
  const phrase = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w));
  const scored: Hit[] = [];
  for (const d of idx.docs) {
    let score = 0;
    // Phrase bonus: contiguous 2–3 word runs from the question that appear
    // verbatim in the article. Legal questions are often answered by an exact
    // phrase ("demi hukum menjadi perjanjian kerja waktu tidak tertentu").
    if (phrase.length >= 2) {
      const hay = d.a.text.toLowerCase().replace(/\s+/g, " ");
      let bonus = 0;
      for (let n = 2; n <= 3; n++) {
        for (let i = 0; i + n <= phrase.length; i++) {
          const p = phrase.slice(i, i + n).join(" ");
          if (hay.includes(p)) bonus += n * 0.9;
        }
      }
      score += Math.min(bonus, 9);
    }
    for (const term of q) {
      const f = d.tf.get(term);
      if (!f) continue;
      const n = idx.df.get(term) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / idx.avgdl)));
    }
    if (score > 0) {
      let boosted = false;
      // Explicit regulation mention ("menurut UU 6/2023 …") wins over BM25.
      const mentions = [
        { re: /uu\s*(?:no\.?\s*)?6\s*(?:\/|tahun)\s*2023|cipta kerja|omnibus/i, slug: "uu6-2023" },
        { re: /uu\s*(?:no\.?\s*)?13\s*(?:\/|tahun)\s*2003/i, slug: "uu13-2003" },
        { re: /pp\s*(?:no\.?\s*)?35\s*(?:\/|tahun)\s*2021/i, slug: "pp35-2021" },
        { re: /uu\s*(?:no\.?\s*)?2\s*(?:\/|tahun)\s*2004/i, slug: "uu2-2004" },
      ];
      for (const m of mentions) {
        if (m.re.test(query) && d.a.slug === m.slug) {
          score += 6;
          boosted = true;
        }
      }
      for (const b of TOPIC_BOOST) {
        if (b.re.test(query) && b.ids.includes(d.a.id)) {
          score += 8;
          boosted = true;
        }
      }
      scored.push({ article: d.a, score, boosted });
    }
  }
  // Canonical articles for a recognised topic come first; the rest by BM25.
  scored.sort((a, b2) => Number(Boolean(b2.boosted)) - Number(Boolean(a.boosted)) || b2.score - a.score);
  return scored.slice(0, k);
}

export function corpusStats() {
  return regulations.map((r) => ({
    ...r,
    scope: `${r.articles} pasal`,
  }));
}

/** Compact excerpt around the first matched term, for retrieval-only answers. */
export function excerpt(text: string, max = 900): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}
