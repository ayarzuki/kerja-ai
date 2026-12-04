export const MODELS = [
  { id: "onnx-community/whisper-tiny", label: "Tiny — ~150 MB", note: "Tercepat, akurasi rendah untuk istilah hukum." },
  { id: "onnx-community/whisper-base", label: "Base — ~290 MB", note: "Seimbang untuk rekaman jernih." },
  { id: "onnx-community/whisper-small", label: "Small — ~970 MB", note: "Paling akurat; unduhan awal sangat besar." },
];

export interface Progress {
  phase: "model" | "audio" | "transcribe";
  pct?: number;
  detail?: string;
}

export interface Segment {
  start: number;
  end: number;
  text: string;
}

export interface Transcript {
  text: string;
  segments: Segment[];
  model: string;
  language: string;
  duration: number;
  rms?: number;
  createdAt: number;
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h > 0 ? String(h).padStart(2, "0") + ":" : ""}${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Decode + downmix to 16 kHz mono in the main thread (AudioContext is not available in workers). */
export async function decodeAudio(file: File, onProgress?: (p: Progress) => void): Promise<Float32Array> {
  onProgress?.({ phase: "audio", detail: "membaca file" });
  const buf = await file.arrayBuffer();
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new Ctx({ sampleRate: 16000 });
  const decoded = await ctx.decodeAudioData(buf.slice(0));
  const ch = decoded.numberOfChannels;
  const out = new Float32Array(decoded.length);
  for (let c = 0; c < ch; c++) {
    const d = decoded.getChannelData(c);
    for (let i = 0; i < d.length; i++) out[i] += d[i] / ch;
  }
  await ctx.close();
  onProgress?.({ phase: "audio", pct: 100, detail: `${Math.round(decoded.duration / 60)} menit audio` });
  return out;
}

export async function transcribe(
  file: File,
  model: string,
  language: "id" | "en" = "id",
  onProgress?: (p: Progress) => void,
): Promise<Transcript> {
  const audio = await decodeAudio(file, onProgress);
  // Length must be captured before the buffer is transferred (detached) to the worker.
  const duration = audio.length / 16000;
  let sum = 0;
  for (let i = 0; i < audio.length; i += 97) sum += audio[i] * audio[i];
  const rms = Math.sqrt(sum / Math.max(1, audio.length / 97));
  onProgress?.({ phase: "audio", pct: 100, detail: `RMS ${rms.toFixed(3)}` });
  const worker = new Worker(new URL("../workers/asr.worker.ts", import.meta.url), { type: "module" });
  try {
    const result = await new Promise<any>((resolve, reject) => {
      worker.onmessage = (e) => {
        const m = e.data || {};
        if (m.type === "progress") onProgress?.({ phase: m.phase, pct: m.pct, detail: m.detail });
        else if (m.type === "done") resolve(m);
        else if (m.type === "error") reject(new Error(m.message));
      };
      worker.onerror = (e) => reject(new Error(e.message || "worker error"));
      worker.postMessage({ type: "run", audio, model, language: language === "en" ? "english" : "indonesian" }, [audio.buffer]);
    });
    const segments: Segment[] = (result.chunks || [])
      .map((c: any) => ({ start: Number(c.start ?? 0), end: Number(c.end ?? 0), text: String(c.text || "").trim() }))
      .filter((s: Segment) => s.text);
    return {
      text: String(result.text || segments.map((s) => s.text).join(" ")).trim(),
      segments,
      model,
      language,
      duration,
      rms,
      createdAt: Date.now(),
    };
  } finally {
    worker.terminate();
  }
}

export function toSrt(segments: Segment[]): string {
  const ts = (sec: number) => {
    const ms = Math.floor((sec % 1) * 1000);
    const s = Math.floor(sec);
    return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };
  return segments.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join("\n");
}
