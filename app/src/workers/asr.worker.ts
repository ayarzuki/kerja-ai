/// <reference lib="webworker" />
/**
 * Whisper runs in a module worker. transformers.js is loaded from jsDelivr on
 * first use instead of being bundled: the ONNX runtime wasm alone is 14–27 MB,
 * over Cloudflare Pages' 25 MiB per-file limit and useless in the initial
 * bundle. The model itself is cached by the browser after the first download.
 */
const CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";

let current: { model: string; asr: any } | null = null;
let lib: any = null;

async function getLib() {
  if (!lib) {
    lib = await import(/* @vite-ignore */ CDN);
    lib.env.allowLocalModels = false;
    // Single-threaded WASM: no SharedArrayBuffer / COOP-COEP requirement and
    // noticeably lower peak memory. Slower, but predictable on laptops.
    lib.env.backends.onnx.wasm.numThreads = 1;
  }
  return lib;
}

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data || {};
  if (msg.type !== "run") return;
  const { audio, model } = msg as { audio: Float32Array; model: string };
  try {
    const { pipeline } = await getLib();
    if (!current || current.model !== model) {
      self.postMessage({ type: "progress", phase: "model", pct: 0, detail: "mengunduh model" });
      const asr = await pipeline("automatic-speech-recognition", model, {
        dtype: "fp32",
        device: "wasm",
        progress_callback: (p: any) => {
          if (p?.status === "progress" && p.total) {
            self.postMessage({
              type: "progress",
              phase: "model",
              pct: Math.round((p.loaded / p.total) * 100),
              detail: p.file,
            });
          }
        },
      });
      current = { model, asr };
    }
    self.postMessage({ type: "progress", phase: "transcribe", detail: "mendengarkan…" });
    const out: any = await current.asr(audio, {
      language: msg.language || "indonesian",
      task: "transcribe",
      chunk_length_s: 30,
      stride_length_s: 5,
      return_timestamps: true,
    });
    self.postMessage({
      type: "done",
      text: String(out?.text || ""),
      chunks: Array.isArray(out?.chunks)
        ? out.chunks.map((c: any) => ({ start: c.timestamp?.[0] ?? 0, end: c.timestamp?.[1] ?? 0, text: String(c.text || "").trim() }))
        : [],
    });
  } catch (err: any) {
    self.postMessage({ type: "error", message: String(err?.message || err) });
  }
};
