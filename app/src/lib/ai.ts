import type { Case, Cite, Doc, ProviderPreset, Settings } from "./types";
import { excerpt, searchCorpus } from "./corpus";

export const PROVIDERS: ProviderPreset[] = [
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    models: [
      "google/gemini-2.5-flash",
      "anthropic/claude-sonnet-4.5",
      "openai/gpt-5-mini",
      "deepseek/deepseek-chat-v3.1",
      "meta-llama/llama-3.3-70b-instruct",
    ],
    keyUrl: "https://openrouter.ai/keys",
    note: "Satu kunci untuk banyak model. Ada model gratis (:free) untuk uji coba.",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-5-mini", "gpt-4.1-mini", "gpt-4o-mini"],
    keyUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "gemini",
    label: "Google Gemini (OpenAI-compat)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    models: ["gemini-2.5-flash", "gemini-2.5-pro"],
    keyUrl: "https://aistudio.google.com/apikey",
    note: "Endpoint kompatibel OpenAI; kunci AI Studio punya kuota gratis harian.",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    models: ["deepseek-chat", "deepseek-reasoner"],
    keyUrl: "https://platform.deepseek.com/api_keys",
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    models: ["llama-3.3-70b-versatile", "qwen/qwen3-32b"],
    keyUrl: "https://console.groq.com/keys",
  },
  {
    id: "ollama",
    label: "Ollama (lokal, tanpa biaya token)",
    baseUrl: "http://localhost:11434/v1",
    models: ["qwen2.5:14b", "llama3.1:8b", "gemma3:12b"],
    note: "Jalankan `OLLAMA_ORIGINS=* ollama serve`. Tidak ada biaya token; biaya = komputer Anda.",
    free: true,
  },
  {
    id: "lmstudio",
    label: "LM Studio (lokal)",
    baseUrl: "http://localhost:1234/v1",
    models: ["local-model"],
    note: "Aktifkan server OpenAI-compatible di LM Studio.",
    free: true,
  },
  {
    id: "custom",
    label: "Custom (OpenAI-compatible)",
    baseUrl: "",
    models: [""],
    note: "Endpoint apa pun yang mengikuti /chat/completions.",
  },
];

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  lang: "id",
  provider: "openrouter",
  baseUrl: "https://openrouter.ai/api/v1",
  model: "google/gemini-2.5-flash",
  apiKey: "",
  temperature: 0.2,
  verify: true,
  topK: 6,
};

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Usage {
  prompt?: number;
  completion?: number;
}

async function chat(
  s: Settings,
  messages: ChatMessage[],
  opts: { json?: boolean; signal?: AbortSignal; onToken?: (t: string) => void; maxTokens?: number } = {},
): Promise<{ text: string; usage?: Usage }> {
  const base = s.baseUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${s.apiKey}`,
      ...(s.provider === "openrouter"
        ? { "HTTP-Referer": location.origin, "X-Title": "Kerja AI" }
        : {}),
    },
    signal: opts.signal,
    body: JSON.stringify({
      model: s.model,
      messages,
      temperature: s.temperature,
      max_tokens: opts.maxTokens ?? 2400,
      stream: Boolean(opts.onToken),
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${body ? ` — ${body.slice(0, 400)}` : ""}`);
  }

  if (opts.onToken && res.body) {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let text = "";
    let usage: Usage | undefined;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        const l = line.trim();
        if (!l.startsWith("data:")) continue;
        const data = l.slice(5).trim();
        if (data === "[DONE]") continue;
        try {
          const j = JSON.parse(data);
          const t = j.choices?.[0]?.delta?.content;
          if (t) {
            text += t;
            opts.onToken(t);
          }
          if (j.usage) usage = { prompt: j.usage.prompt_tokens, completion: j.usage.completion_tokens };
        } catch {
          /* keepalive / partial */
        }
      }
    }
    return { text, usage };
  }

  const j = await res.json();
  return {
    text: j.choices?.[0]?.message?.content ?? "",
    usage: j.usage ? { prompt: j.usage.prompt_tokens, completion: j.usage.completion_tokens } : undefined,
  };
}

export interface Source {
  sid: string;
  citation: string;
  text: string;
  articleId: string;
  kind: "regulasi" | "dokumen";
}

export function gatherSources(question: string, docs: Doc[], topK: number): Source[] {
  const out: Source[] = [];
  // Multi-query retrieval: a compound question ("PKWT berubah? apa dasar
  // pesangonnya?") needs sources for each clause, not just the dominant one.
  const clauses = question
    .split(/[.?!;\n]+|\s+dan\s+/i)
    .map((x) => x.trim())
    .filter((x) => x.split(/\s+/).length >= 3)
    .slice(0, 3);
  const queries = [question, ...clauses];
  const per = Math.max(2, Math.ceil(topK / Math.min(2, queries.length)));
  const seen = new Set<string>();
  const perQuery = queries.map((q) => searchCorpus(q, per));
  const merged: { article: any; score: number }[] = [];
  // Round-robin so every clause contributes; concatenating would let the first
  // clause fill the budget and silently drop the second question.
  for (let round = 0; round < per; round++) {
    for (const hits of perQuery) {
      const h = hits[round];
      if (!h || seen.has(h.article.id)) continue;
      seen.add(h.article.id);
      merged.push(h);
      if (merged.length >= topK) break;
    }
    if (merged.length >= topK) break;
  }
  merged.forEach((h, i) => {
    out.push({
      sid: `S${i + 1}`,
      citation: h.article.citation,
      text:
        (h.article.amendedBy
          ? `CATATAN: teks di bawah adalah versi asli 2003; pasal ini diubah oleh ${h.article.amendedBy} ${h.article.amendment}. Utamakan teks perubahan.\n`
          : "") + excerpt(h.article.text, 1800),
      articleId: h.article.id,
      kind: "regulasi",
    });
  });
  const qTokens = question.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  const scored: { doc: Doc; score: number; page: number }[] = [];
  for (const d of docs) {
    for (const p of d.pages) {
      const low = p.text.toLowerCase();
      let score = 0;
      for (const t of qTokens) score += low.split(t).length - 1;
      if (score > 0) scored.push({ doc: d, score, page: p.n });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  for (const s of scored.slice(0, 3)) {
    if (out.length >= topK + 3) break;
    const page = s.doc.pages.find((p) => p.n === s.page);
    if (!page) continue;
    out.push({
      sid: `S${out.length + 1}`,
      citation: `${s.doc.name} · hal. ${s.page}`,
      text: excerpt(page.text, 1500),
      articleId: `${s.doc.id}:${s.page}`,
      kind: "dokumen",
    });
  }
  return out;
}

function sourcesBlock(sources: Source[]): string {
  return sources
    .map((s) => `[${s.sid}] ${s.citation}\n${s.text}`)
    .join("\n\n---\n\n");
}

const SYSTEM_ANALIS = `Anda analis hukum ketenagakerjaan Indonesia yang bekerja untuk praktisi (HR, advokat, serikat pekerja).
Aturan keras:
1. Jawab HANYA berdasarkan SUMBER yang diberikan. Jangan mengarang pasal, angka, atau putusan.
2. Setiap klaim normatif harus diberi penanda sumber inline seperti [S1] atau [S2].
3. Jika sumber tidak memadai, katakan "tidak cukup dasar dalam sumber" dan sebutkan apa yang perlu diunggah/diperiksa. Jangan menebak.
4. Bedakan dengan tegas: (a) bunyi norma, (b) penerapan pada fakta, (c) hal yang belum diketahui.
5. Bahasa Indonesia formal, ringkas, terstruktur markdown. Sebutkan risiko dan langkah praktis bila relevan.
6. Jangan memberi nasihat hukum final; akhiri dengan satu baris bahwa keputusan tetap di tangan pengguna.
7. UU 6/2023 Pasal 81 MENGUBAH UU 13/2003. Jika sumber diberi catatan "diubah oleh UU 6/2023", jangan menyajikan teks 2003 sebagai norma yang berlaku: sebutkan pasal perubahan (UU 6/2023 Pasal 81 angka …) dan, bila teksnya ada di sumber, gunakan teks baru.
Keluarkan JSON valid saja: {"jawaban":"...markdown dengan [S1]...","dipakai":["S1"],"celah":"..."}`;

const SYSTEM_VERIFIKATOR = `Anda verifikator sitasi. Tugas: periksa jawaban terhadap SUMBER, hapus klaim yang tidak didukung.
Aturan:
1. Pertahankan hanya kalimat yang didukung sumber. Kalimat yang menyebut pasal/angka tanpa dukungan sumber HARUS dihapus.
2. Penanda [S#] hanya boleh merujuk sumber yang ada. Jangan menambah penanda baru.
3. Jangan menambah fakta atau pasal baru. Jangan memperhalus makna.
4. Pertahankan struktur markdown dan bahasa.
Keluarkan JSON valid saja: {"jawaban":"...versi bersih...","dihapus":<jumlah kalimat dihapus>,"dipakai":["S1"]}`;

function parseJson(text: string): any {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const m = trimmed.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* fallthrough */
      }
    }
    return null;
  }
}

export interface AskResult {
  content: string;
  citations: Cite[];
  meta: NonNullable<import("./types").ChatMsg["meta"]>;
}

export async function ask(
  question: string,
  kase: Case | null,
  docs: Doc[],
  settings: Settings,
  hooks: {
    onStage?: (stage: string) => void;
    onToken?: (t: string) => void;
    signal?: AbortSignal;
  } = {},
): Promise<AskResult> {
  const sources = gatherSources(question, docs, settings.topK);
  const used = new Set<string>();
  const toCites = (): Cite[] =>
    sources
      .filter((s) => used.size === 0 || used.has(s.sid))
      .map((s) => {
        const [reg, pasal] = s.citation.includes(" Pasal ")
          ? s.citation.split(" Pasal ")
          : [s.citation, ""];
        return { id: s.sid, citation: s.citation, reg, pasal, quote: s.text.slice(0, 320) };
      });

  if (!settings.apiKey) {
    const body =
      sources.length === 0
        ? "Tidak ada pasal yang cocok di korpus. Coba kata kunci lain, atau unggah dokumen perkara lalu tanyakan lagi."
        : `**Mode tanpa AI (retrieval saja).** Berikut norma yang paling relevan dengan pertanyaan Anda. Tambahkan API key di Pengaturan untuk jawaban yang dianalisis dan diverifikasi.\n\n` +
          sources
            .map(
              (s) =>
                `**${s.citation}**\n> ${s.text.slice(0, 700).replace(/\n+/g, " ")}${s.text.length > 700 ? "…" : ""}`,
            )
            .join("\n\n");
    return {
      content: body,
      citations: sources.map((s) => {
        const [reg, pasal] = s.citation.split(" Pasal ");
        return { id: s.sid, citation: s.citation, reg: reg || s.citation, pasal: pasal || "", quote: s.text.slice(0, 320) };
      }),
      meta: { mode: "retrieval", stages: ["retrieval"], dropped: 0 },
    };
  }

  const context = kase
    ? `Konteks perkara:\n- Judul: ${kase.title}\n- Nomor: ${kase.number || "—"}\n- Forum: ${kase.forum}\n- Posisi klien: ${kase.role}\n- Perusahaan: ${kase.company}\n- Pekerja: ${kase.worker}\n- Ringkasan: ${kase.summary || "—"}`
    : "Belum ada perkara aktif; jawab sebagai konsultasi umum.";

  hooks.onStage?.("menyusun");
  const draft = await chat(
    settings,
    [
      { role: "system", content: SYSTEM_ANALIS },
      {
        role: "user",
        content: `SUMBER:\n\n${sourcesBlock(sources)}\n\n${context}\n\nPERTANYAAN: ${question}`,
      },
    ],
    // JSON-mode responses are parsed, not shown: streaming them would paint raw
    // `{"jawaban":` into the chat. The stage indicator covers the wait instead.
    { json: true, signal: hooks.signal, maxTokens: 3200 },
  );

  let parsed = parseJson(draft.text);
  let answer: string = parsed?.jawaban ?? draft.text;
  (parsed?.dipakai ?? []).forEach((sid: string) => used.add(sid));

  if (settings.verify && parsed) {
    hooks.onStage?.("memverifikasi");
    try {
      const verify = await chat(
        settings,
        [
          { role: "system", content: SYSTEM_VERIFIKATOR },
          {
            role: "user",
            content: `SUMBER:\n\n${sourcesBlock(sources)}\n\nJAWABAN YANG DIPERIKSA:\n${answer}`,
          },
        ],
        { json: true, signal: hooks.signal, maxTokens: 3200 },
      );
      const v = parseJson(verify.text);
      if (v?.jawaban) {
        answer = v.jawaban;
        (v.dipakai ?? []).forEach((sid: string) => used.add(sid));
      }
    } catch {
      /* verification is best-effort; the draft already carries inline cites */
    }
  }

  // Keep only markers that resolve to a real source.
  const valid = new Set(sources.map((s) => s.sid));
  answer = answer.replace(/\[(S\d+)\]/g, (m, sid) => (valid.has(sid) ? m : ""));
  // Drop a trailing "dipakai" JSON fragment if the model echoed it.
  answer = answer.replace(/\n?```json[\s\S]*$/i, "").trim();

  for (const sid of valid) if (new RegExp(`\\[${sid}\\]`).test(answer)) used.add(sid);

  return {
    content: answer,
    citations: toCites(),
    meta: {
      mode: "ai",
      model: settings.model,
      stages: settings.verify ? ["retrieval", "draf", "verifikasi"] : ["retrieval", "draf"],
      dropped: 0,
      tokens: (draft.usage?.prompt ?? 0) + (draft.usage?.completion ?? 0),
    },
  };
}

/** One-shot helper for page-level AI actions (summary, fact extraction, drafting). */
export async function complete(
  settings: Settings,
  system: string,
  user: string,
  opts: { json?: boolean; signal?: AbortSignal } = {},
): Promise<string> {
  const r = await chat(settings, [
    { role: "system", content: system },
    { role: "user", content: user },
  ], { json: opts.json, signal: opts.signal, maxTokens: 3000 });
  return r.text;
}
