import { useState } from "react";
import { PenLine, Plus, Trash2, Sparkles, FileDown, Printer } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath } from "../../lib/router";
import { complete } from "../../lib/ai";
import { CopyButton, Empty, Field, Modal, Notice } from "../../components/ui";

interface Tpl {
  id: string;
  name: string;
  about: string;
  body: (v: Record<string, string>) => string;
}

const TPLS: Tpl[] = [
  {
    id: "sp1",
    name: "Surat Peringatan I",
    about: "Teguran tertulis pertama atas pelanggaran PK/PP/PKB. Berlaku 6 bulan (penjelasan Pasal 52 PP 35/2021).",
    body: (v) => `${v.perusahaan}
${v.alamat}

Nomor: ${v.nomor}
${v.kota}, ${v.tanggal}

Kepada:
${v.pekerja}
${v.jabatan}

SURAT PERINGATAN PERTAMA

Berdasarkan Perjanjian Kerja/Peraturan Perusahaan yang berlaku, dengan ini kami memberikan Surat Peringatan Pertama kepada Saudara atas:

${v.uraian}

Perbuatan tersebut merupakan pelanggaran terhadap ${v.dasar}. Surat peringatan ini berlaku selama 6 (enam) bulan sejak tanggal diterbitkan. Apabila Saudara kembali melakukan pelanggaran dalam tenggang waktu tersebut, perusahaan dapat menerbitkan surat peringatan berikutnya sesuai ketentuan peraturan perundang-undangan.

Demikian surat peringatan ini disampaikan untuk diperhatikan.

${v.perusahaan}

${v.penandatangan}
${v.jabatan_ttd}`,
  },
  {
    id: "somasi",
    name: "Somasi",
    about: "Teguran hukum sebelum litigasi: menuntut pemenuhan hak dengan tenggat jelas.",
    body: (v) => `${v.perusahaan}
${v.alamat}

Nomor: ${v.nomor}
${v.kota}, ${v.tanggal}

Kepada Yth.
${v.tujuan}
di tempat

SOMASI

Dengan hormat,

Bertindak sebagai kuasa hukum ${v.pekerja}, kami menyampaikan hal-hal berikut:

1. ${v.uraian}

2. Berdasarkan ketentuan yang berlaku, termasuk ${v.dasar}, klien kami berhak atas:
${v.tuntutan}

3. Hingga surat ini diterbitkan, hak tersebut belum dipenuhi.

Oleh karena itu, kami meminta Saudara memenuhi kewajiban tersebut dalam waktu 7 (tujuh) hari kerja sejak surat ini diterima. Apabila tidak dipenuhi, kami akan menempuh upaya hukum yang tersedia, termasuk penyelesaian perselisihan hubungan industrial.

Demikian somasi ini kami sampaikan.

Kuasa Hukum ${v.pekerja}

${v.penandatangan}`,
  },
  {
    id: "gugatan",
    name: "Gugatan PHI",
    about: "Kerangka gugatan ke Pengadilan Hubungan Industrial (UU 2/2004).",
    body: (v) => `Kepada Yth.
Ketua Pengadilan Hubungan Industrial pada Pengadilan Negeri ${v.kota}

GUGATAN

${v.pekerja}, beralamat di ${v.alamat_pekerja}, dalam hal ini diwakili oleh kuasa hukum, dengan ini mengajukan gugatan terhadap:

${v.perusahaan}, beralamat di ${v.alamat}

Adapun alasan gugatan adalah sebagai berikut:

A. PARA PIHAK
1. Penggugat adalah pekerja yang telah bekerja sejak ${v.mulai_kerja} dengan jabatan ${v.jabatan}.
2. Tergugat adalah perusahaan yang mempekerjakan Penggugat.

B. FAKTA HUKUM
${v.uraian}

C. DASAR HUKUM
${v.dasar}

D. TUNTUTAN
1. Mengabulkan gugatan Penggugat seluruhnya.
2. Menyatakan Pemutusan Hubungan Kerja bertentangan dengan hukum.
3. Menghukum Tergugat membayar hak-hak Penggugat sebesar ${v.nilai} dengan rincian sebagaimana terlampir.
4. Membebankan biaya perkara kepada Tergugat.

${v.kota}, ${v.tanggal}
Kuasa Hukum Penggugat

${v.penandatangan}`,
  },
  {
    id: "jawaban",
    name: "Jawaban Tergugat",
    about: "Jawaban atas gugatan: eksepsi, bantahan fakta, dan dalil hukum.",
    body: (v) => `Kepada Yth.
Ketua Pengadilan Hubungan Industrial pada Pengadilan Negeri ${v.kota}

JAWABAN TERGUGAT
Perkara Nomor: ${v.nomor}

Tergugat: ${v.perusahaan}, beralamat di ${v.alamat}

A. DALAM EKSEPSI
1. Gugatan tidak memenuhi syarat formil sebagaimana dimaksud ${v.dasar_eksepsi}.

B. DALAM POKOK PERKARA
1. Tergugat menolak seluruh dalil Penggugat, kecuali yang secara tegas diakui.
2. ${v.uraian}

C. DASAR HUKUM
${v.dasar}

Berdasarkan hal-hal tersebut, Tergugat memohon kepada Majelis Hakim agar menolak gugatan Penggugat seluruhnya.

${v.kota}, ${v.tanggal}
Kuasa Hukum Tergugat

${v.penandatangan}`,
  },
  {
    id: "eksepsi",
    name: "Eksepsi",
    about: "Keberatan formil: kewenangan, syarat gugatan, atau kedaluwarsa.",
    body: (v) => `EKSEPSI

Perkara Nomor: ${v.nomor}

1. ${v.uraian}

2. Berdasarkan ${v.dasar}, gugatan Penggugat seharusnya dinyatakan tidak dapat diterima.

${v.kota}, ${v.tanggal}
${v.penandatangan}`,
  },
  {
    id: "bipartit",
    name: "Berita Acara Bipartit",
    about: "Catatan perundingan bipartit — prasyarat mediasi (UU 2/2004 Pasal 3).",
    body: (v) => `BERITA ACARA PERUNDINGAN BIPARTIT

Pada hari ini, ${v.tanggal}, bertempat di ${v.kota}, telah dilaksanakan perundingan bipartit antara:

1. ${v.perusahaan}, diwakili oleh ${v.penandatangan}.
2. ${v.pekerja}, diwakili oleh ${v.jabatan}.

Pokok perselisihan:
${v.uraian}

Hasil perundingan:
${v.tuntutan}

Demikian berita acara ini dibuat dengan sebenar-benarnya.

${v.perusahaan}                    ${v.pekerja}

${v.penandatangan}                 ${v.jabatan}`,
  },
  {
    id: "resign",
    name: "Surat Pengunduran Diri",
    about: "Pengunduran diri sesuai Pasal 36 huruf i dan Pasal 50 PP 35/2021.",
    body: (v) => `${v.kota}, ${v.tanggal}

Kepada Yth.
${v.perusahaan}

SURAT PENGUNDURAN DIRI

Dengan hormat,

Saya, ${v.pekerja}, ${v.jabatan}, dengan ini menyampaikan pengunduran diri dari ${v.perusahaan} terhitung sejak ${v.tanggal_akhir}, dengan alasan ${v.uraian}.

Saya mengucapkan terima kasih atas kesempatan bekerja selama ini.

Hormat saya,

${v.pekerja}`,
  },
];

export default function Drafts() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);
  const drafts = app.caseDrafts;
  const [picking, setPicking] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(drafts[0]?.id ?? null);
  const active = drafts.find((d) => d.id === activeId) ?? drafts[0] ?? null;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const improve = async () => {
    if (!active) return;
    if (!app.settings.apiKey) return setErr("Perlu API key untuk penyuntingan model.");
    setBusy(true);
    setErr(null);
    try {
      const out = await complete(
        app.settings,
        `Anda asisten legal drafting Indonesia. Perbaiki draf berikut: bahasa formal, struktur rapi, jangan menambah fakta atau pasal yang tidak ada. Pertahankan placeholder yang belum terisi. Kembalikan teks final saja tanpa penjelasan.`,
        active.body,
      );
      app.updateDraft(active.id, out);
      app.toast("Draf disunting model.");
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Draf & surat</div>
          <h1>Template dokumen</h1>
          <p className="sub">Isi variabel, sunting, lalu cetak atau salin. Model hanya membantu merapikan — bukan mengarang fakta.</p>
        </div>
        <button className="btn primary" onClick={() => setPicking(true)}><Plus size={14} /> Draf baru</button>
      </div>

      {err && <div style={{ marginBottom: 12 }}><Notice kind="danger">{err}</Notice></div>}

      {drafts.length === 0 ? (
        <div className="card"><Empty title="Belum ada draf" body="Pilih template: SP, somasi, gugatan PHI, jawaban, eksepsi, berita acara bipartit, atau pengunduran diri." action={<button className="btn primary" onClick={() => setPicking(true)}><Plus size={14} /> Pilih template</button>} /></div>
      ) : (
        <div className="ws" style={{ height: "calc(100vh - 190px)", border: "1px solid hsl(var(--line))", borderRadius: 12, overflow: "hidden", background: "hsl(var(--card))" }}>
          <aside className="ws-sub">
            <div className="eyebrow" style={{ padding: "4px 4px 8px" }}>Draf perkara</div>
            {drafts.map((d) => (
              <button key={d.id} className={`rail-item ${active?.id === d.id ? "on" : ""}`} style={{ color: active?.id === d.id ? "hsl(var(--gold))" : "hsl(var(--ink-2))", background: active?.id === d.id ? "hsl(var(--gold)/.1)" : undefined }} onClick={() => setActiveId(d.id)}>
                <PenLine size={13} /><span className="truncate">{d.title}</span>
              </button>
            ))}
          </aside>
          <div className="ws-body">
            {active ? (
              <>
                <div className="card-hd" style={{ background: "hsl(var(--card))" }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{active.title}</div>
                    <div className="xs dim">{new Date(active.createdAt).toLocaleString("id-ID")}</div>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn sm" onClick={improve} disabled={busy}><Sparkles size={12} /> {busy ? "Menyunting…" : "Rapikan"}</button>
                    <CopyButton text={active.body} />
                    <button className="btn icon sm" onClick={() => window.print()} aria-label="Cetak" title="Cetak"><Printer size={13} /></button>
                    <button className="btn icon sm" onClick={() => { app.deleteDraft(active.id); setActiveId(null); }} aria-label="Hapus" title="Hapus"><Trash2 size={13} /></button>
                  </div>
                </div>
                <textarea
                  className="textarea"
                  style={{ flex: 1, border: 0, borderRadius: 0, padding: "22px 26px", fontFamily: "var(--font-display)", fontSize: 13.5, lineHeight: 1.8, background: "hsl(var(--bg))" }}
                  value={active.body}
                  onChange={(e) => app.updateDraft(active.id, e.target.value)}
                />
              </>
            ) : (
              <Empty title="Pilih draf" />
            )}
          </div>
        </div>
      )}

      {picking && <Picker caseId={caseId} kase={c} onClose={() => setPicking(false)} onCreated={(id) => { setActiveId(id); setPicking(false); }} />}
    </div>
  );
}

function Picker({ caseId, kase, onClose, onCreated }: { caseId: string; kase: any; onClose: () => void; onCreated: (id: string) => void }) {
  const app = useApp();
  const [tpl, setTpl] = useState<Tpl | null>(null);
  const [v, setV] = useState<Record<string, string>>({
    perusahaan: kase?.company ?? "",
    alamat: "",
    kota: "Jakarta",
    tanggal: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }),
    nomor: `001/${new Date().getFullYear()}`,
    pekerja: kase?.worker ?? "",
    alamat_pekerja: "",
    jabatan: kase?.position ?? "",
    jabatan_ttd: "Direktur",
    penandatangan: "",
    tujuan: kase?.company ?? "",
    uraian: kase?.summary ?? "",
    dasar: "PP 35/2021 dan UU 13/2003",
    tuntutan: "",
    nilai: "",
    mulai_kerja: "",
    tanggal_akhir: "",
    dasar_eksepsi: "UU 2/2004",
  });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  if (!tpl) {
    return (
      <Modal title="Pilih template" onClose={onClose} wide>
        <div className="grid-2">
          {TPLS.map((t) => (
            <button key={t.id} className="card hover pad" style={{ textAlign: "left" }} onClick={() => setTpl(t)}>
              <div className="row" style={{ gap: 7, marginBottom: 5 }}><FileDown size={14} style={{ color: "hsl(var(--gold))" }} /><span style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</span></div>
              <p className="xs muted">{t.about}</p>
            </button>
          ))}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={`Isi variabel — ${tpl.name}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={() => setTpl(null)}>Ganti template</button>
          <button className="btn primary" onClick={() => {
            const body = tpl.body(v).replace(/\n{3,}/g, "\n\n");
            const id = app.addDraft({ caseId, kind: tpl.id, title: `${tpl.name} — ${v.pekerja || v.perusahaan || "perkara"}`, body });
            app.toast("Draf dibuat.");
            onCreated(id);
          }}>Buat draf</button>
        </>
      }
    >
      <div className="grid-2">
        {Object.keys(v).map((k) => (
          <Field key={k} label={k.replace(/_/g, " ")}>
            {k === "uraian" || k === "tuntutan" || k === "dasar" ? (
              <textarea className="textarea" style={{ minHeight: 64 }} value={v[k]} onChange={set(k)} />
            ) : (
              <input className="input" value={v[k]} onChange={set(k)} />
            )}
          </Field>
        ))}
      </div>
    </Modal>
  );
}
