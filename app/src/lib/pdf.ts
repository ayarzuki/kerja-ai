import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ExtractedPage {
  n: number;
  text: string;
}

export async function extractPdf(file: File, onProgress?: (done: number, total: number) => void): Promise<ExtractedPage[]> {
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages: ExtractedPage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const item of content.items as any[]) {
      const y = item.transform?.[5] ?? null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        lines.push(line);
        line = "";
      }
      line += item.str + (item.hasEOL ? "\n" : "");
      lastY = y;
    }
    if (line) lines.push(line);
    pages.push({ n: i, text: lines.join("\n").replace(/[ \t]{2,}/g, " ").trim() });
    onProgress?.(i, doc.numPages);
  }
  return pages;
}

export async function extractText(file: File): Promise<ExtractedPage[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return extractPdf(file);
  const text = await file.text();
  return [{ n: 1, text }];
}

export function guessKind(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("pkwt") || n.includes("kontrak") || n.includes("perjanjian")) return "Perjanjian kerja";
  if (n.includes("phk") || n.includes("pemutusan")) return "Surat PHK";
  if (n.includes("risalah") || n.includes("berita") || n.includes("bap")) return "Risalah / berita acara";
  if (n.includes("sp") || n.includes("peringatan")) return "Surat peringatan";
  if (n.includes("gugatan") || n.includes("gugat")) return "Gugatan";
  if (n.includes("jawaban")) return "Jawaban";
  if (n.includes("slip") || n.includes("payroll") || n.includes("upah")) return "Bukti upah";
  if (n.includes("absensi") || n.includes("presensi")) return "Absensi";
  return "Dokumen lain";
}
