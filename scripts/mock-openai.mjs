#!/usr/bin/env node
/**
 * Minimal OpenAI-compatible mock used by the verification suite.
 * It does NOT call a model: it returns deterministic JSON shaped exactly like
 * the real pipeline expects, so the UI's streaming + verifier path can be
 * exercised without spending tokens.
 *
 *   node scripts/mock-openai.mjs        # http://127.0.0.1:8787/v1
 */
import http from "node:http";

const PORT = Number(process.env.PORT || 8787);

const DRAFT = {
  jawaban:
    "**Ringkas.** PKWT yang berakhir tetapi pekerjanya tetap bekerja berubah menjadi PKWTT demi hukum [S1].\n\n" +
    "**Penerapan.** Perusahaan tidak boleh memperpanjang PKWT melebihi batas; perpanjangan hanya boleh sekali [S2].\n\n" +
    "**Yang belum diketahui.** Tanggal berakhirnya kontrak dan apakah ada perpanjangan tertulis tidak terlihat dari sumber.\n\n" +
    "_Keputusan hukum tetap di tangan Anda._",
  dipakai: ["S1", "S2"],
  celah: "Perlu salinan PKWT dan bukti jadwal kerja setelah tanggal berakhir.",
};

const VERIFIED = {
  jawaban:
    "**Ringkas.** PKWT yang berakhir tetapi pekerjanya tetap bekerja berubah menjadi PKWTT demi hukum [S1].\n\n" +
    "**Yang belum diketahui.** Tanggal berakhirnya kontrak dan ada/tidaknya perpanjangan tertulis tidak terlihat dari sumber.\n\n" +
    "_Keputusan hukum tetap di tangan Anda._",
  dihapus: 1,
  dipakai: ["S1"],
};

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors());
    return res.end();
  }
  if (!req.url?.endsWith("/chat/completions")) {
    res.writeHead(404, cors());
    return res.end("not found");
  }

  let body = "";
  for await (const chunk of req) body += chunk;
  let payload = {};
  try {
    payload = JSON.parse(body);
  } catch {
    /* ignore */
  }

  const system = payload.messages?.[0]?.content || "";
  const isVerifier = system.includes("verifikator");
  const out = JSON.stringify(isVerifier ? VERIFIED : DRAFT);

  res.writeHead(200, {
    ...cors(),
    "Content-Type": payload.stream ? "text/event-stream" : "application/json",
    "Cache-Control": "no-cache",
  });

  if (payload.stream) {
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { role: "assistant" } }] })}\n\n`);
    for (const piece of out.match(/[\s\S]{1,48}/g) || []) {
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
      await new Promise((r) => setTimeout(r, 12));
    }
    res.write(`data: ${JSON.stringify({ choices: [{ finish_reason: "stop" }], usage: { prompt_tokens: 900, completion_tokens: 180 } })}\n\n`);
    res.write("data: [DONE]\n\n");
    return res.end();
  }

  res.end(
    JSON.stringify({
      choices: [{ message: { role: "assistant", content: out } }],
      usage: { prompt_tokens: 900, completion_tokens: 180 },
    }),
  );
});

function cors() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "*",
  };
}

server.listen(PORT, "127.0.0.1", () => console.log(`mock OpenAI listening on http://127.0.0.1:${PORT}/v1`));
