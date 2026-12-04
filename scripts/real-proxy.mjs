#!/usr/bin/env node
/**
 * Real-provider test proxy.
 *
 * Forwards /v1/chat/completions to an OpenAI-compatible upstream and injects
 * the Authorization header from an environment variable, so the browser app can
 * be exercised against a REAL model without ever exposing the key to the page
 * (and without hitting CORS). This is a development harness, not a backend for
 * the product: Kerja AI ships with no server.
 *
 *   UPSTREAM=https://api-cdn.thehive.ai/api/v3 \
 *   UPSTREAM_KEY_ENV=HERMES_CUSTOM_HIVE_API_KEY \
 *   node scripts/real-proxy.mjs
 */
import http from "node:http";

const PORT = Number(process.env.PORT || 8790);
const UPSTREAM = (process.env.UPSTREAM || "https://api-cdn.thehive.ai/api/v3").replace(/\/+$/, "");
const KEY_ENV = process.env.UPSTREAM_KEY_ENV || "HERMES_CUSTOM_HIVE_API_KEY";
const KEY = process.env[KEY_ENV];

if (!KEY) {
  console.error(`missing env ${KEY_ENV}`);
  process.exit(1);
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    return res.end();
  }
  if (!req.url?.includes("/chat/completions")) {
    res.writeHead(404, { ...cors, "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "not found" }));
  }

  let body = "";
  for await (const chunk of req) body += chunk;

  const upstream = await fetch(`${UPSTREAM}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body,
  }).catch((e) => ({ ok: false, status: 502, text: async () => String(e), body: null }));

  const headers = {
    ...cors,
    "Content-Type": upstream.headers?.get?.("content-type") || "application/json",
    "Cache-Control": "no-cache",
  };
  res.writeHead(upstream.status || 502, headers);

  if (!upstream.body) {
    res.end(await upstream.text?.());
    return;
  }

  // Stream through untouched (SSE or JSON).
  const reader = upstream.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(Buffer.from(value));
  }
  res.end();
});

server.listen(PORT, "127.0.0.1", () => console.log(`real proxy on http://127.0.0.1:${PORT}/v1 -> ${UPSTREAM}`));
