import { useState } from "react";
import { Scale, AlertTriangle, Target, ShieldQuestion, Play } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { searchCorpus } from "../../lib/corpus";
import { CopyButton, Markdown, Notice, Tabs, useLocal } from "../../components/ui";

type Tab = "matriks" | "phk" | "bukti" | "risiko";

export default function Analysis() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);
  const [tab, setTab] = useState<Tab>("matriks");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [out, setOut] = useLocal<Record<string, string>>(`kerja/analysis/${caseId}`, {});

  const run = async (which: Tab) => {
    if (!app.settings.apiKey) return setErr("Perlu API key untuk analisis model. Tanpa kunci, gunakan kerangka di bawah.");
    setBusy(true);
    setErr(null);
    try {
      const facts = JSON.parse(localStorage.getItem(`kerja/facts/${caseId}`) || "null");
      const docs = app.caseDocs.map((d) => d.pages.map((p) => `[${d.name} hal. ${p.n}]\n${p.text}`).join("\n")).join("\n\n").slice(0, 14000);
      const rel = searchCorpus(`${c?.title} ${c?.summary}`, 8).map((h) => `[${h.article.citation}]\n${h.article.text}`).join("\n\n");
      const prompts: Record<Tab, string> = {
        matriks: "Susun matriks sengketa: klaim utama masing-masing pihak, fakta yang mendukung, fakta yang membantah, dan pasal yang berlaku. Gunakan tabel markdown.",
        phk: "Analisis keabsahan PHK: prosedur, alasan, hak pesangon, dan kelemahan utama. Rujuk pasal yang diberikan saja; tandai yang belum cukup bukti.",
        bukti: "Susun daftar bukti yang sudah ada dan yang masih kurang, dikelompokkan per elemen yang harus dibuktikan. Sebut tingkat kepentingannya.",
        risiko: "Identifikasi risiko hukum, risiko pembuktian, dan risiko biaya/waktu. Beri mitigasi praktis untuk tiap risiko.",
      };
      const raw = await complete(
        app.settings,
        `Anda analis hukum ketenagakerjaan Indonesia. Jawab HANYA dari sumber yang diberikan. Setiap klaim normatif menyebut pasal dalam format [PP 35/2021 Pasal 40]. Bila bukti kurang, tulis eksplisit. Format markdown, ringkas, berorientasi praktik.`,
        `PERKARA: ${c?.title}\nPosisi: ${c?.role}\nRingkasan: ${c?.summary}\n\nFAKTA TEREKSTRAK:\n${facts ? JSON.stringify(facts).slice(0, 3000) : "(belum ada)"}\n\nDOKUMEN:\n${docs || "(belum ada dokumen)"}\n\nPASAL RELEVAN:\n${rel}\n\nTUGAS: ${prompts[which]}`,
      );
      setOut({ ...out, [which]: raw });
      app.toast("Analisis diperbarui.");
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const body = out[tab];
  const fallback: Record<Tab, string[]> = {
    matriks: ["Apa yang dituntut masing-masing pihak?", "Fakta mana yang mendukung tuntutan?", "Fakta mana yang membantah?", "Pasal yang mengatur tiap elemen?"],
    phk: ["Apakah alasan PHK termasuk alasan yang sah menurut PP 35/2021?", "Apakah prosedur (SP, panggilan, bipartit) dipenuhi?", "Berapa hak yang seharusnya dibayar?", "Apa kelemahan utama pemberi kerja?"],
    bukti: ["Elemen hubungan kerja", "Elemen pelanggaran/PHK", "Elemen kerugian", "Elemen prosedur"],
    risiko: ["Risiko kalah di PHI", "Risiko eksekusi putusan", "Risiko biaya dan waktu", "Risiko reputasi/relasi industrial"],
  };

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Analisis</div>
          <h1>Matriks & uji argumen</h1>
          <p className="sub">Analisis disusun dari fakta dan pasal yang sudah Anda miliki. Setiap klaim normatif harus menyebut pasal.</p>
        </div>
        <button className="btn primary" onClick={() => run(tab)} disabled={busy}>
          {busy ? "Menganalisis…" : <><Play size={14} /> Jalankan analisis</>}
        </button>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "matriks", label: "Matriks sengketa" },
          { id: "phk", label: "Keabsahan PHK" },
          { id: "bukti", label: "Celah bukti" },
          { id: "risiko", label: "Risiko" },
        ]}
      />

      <div style={{ marginTop: 16 }}>
        {body ? (
          <div className="card">
            <div className="card-hd">
              <span className="eyebrow">Hasil analisis · {app.settings.model}</span>
              <div className="row" style={{ gap: 6 }}>
                <CopyButton text={body} />
                <button className="btn sm" onClick={() => run(tab)} disabled={busy}>Ulangi</button>
              </div>
            </div>
            <div className="card-bd" style={{ fontSize: 13.5 }}>
              <Markdown text={body} />
            </div>
            <div className="card-ft xs dim">
              Dihasilkan model, bukan pendapat hukum. Buka pasal yang dirujuk sebelum dipakai.
            </div>
          </div>
        ) : (
          <div className="grid-2">
            <div className="card">
              <div className="card-hd"><span className="eyebrow">Kerangka yang akan diuji</span></div>
              <div className="card-bd stack-3">
                {fallback[tab].map((q, i) => (
                  <div key={q} className="row" style={{ alignItems: "flex-start", gap: 9 }}>
                    <span className="badge gold">{i + 1}</span>
                    <span className="sm">{q}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-hd"><span className="eyebrow">Status bahan</span></div>
              <div className="card-bd stack-2 sm">
                <Row icon={Scale} label="Dokumen" value={`${app.caseDocs.length} berkas · ${app.caseDocs.reduce((s, d) => s + d.pages.length, 0)} halaman`} />
                <Row icon={Target} label="Kronologi" value={`${app.caseTimeline.length} peristiwa`} />
                <Row icon={ShieldQuestion} label="Pasal relevan" value={`${searchCorpus(`${c?.title} ${c?.summary}`, 8).length} kandidat`} />
                <Row icon={AlertTriangle} label="Fakta terekstrak" value={localStorage.getItem(`kerja/facts/${caseId}`) ? "ada" : "belum"} />
                <hr />
                <p className="xs dim">Analisis adalah panggilan model tunggal; hasilnya disimpan lokal per perkara. Biaya token kecil, tetapi bukan nol.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="spread">
      <span className="row" style={{ gap: 7 }}><Icon size={13} className="dim" /> {label}</span>
      <span className="mono xs">{value}</span>
    </div>
  );
}
