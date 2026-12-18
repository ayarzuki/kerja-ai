import { useState } from "react";
import { Calculator, FileSignature, Plus, Printer, Save, Trash2 } from "lucide-react";
import { useApp } from "../../lib/store";
import { usePath, navigate } from "../../lib/router";
import { uid } from "../../lib/db";
import type { PerjanjianBersama } from "../../lib/types";
import { risalahText, sortedMeetings, tgl } from "../../lib/bipartit";
import { LANGKAH_PENDAFTARAN, butirDariPesangon, emptyPb, pbKurang, pbText, rupiah, totalPb } from "../../lib/perjanjian";
import { REASONS, hitungPesangon } from "../../lib/pesangon";
import { CopyButton, Empty, Field, Modal, Notice, Tabs } from "../../components/ui";

type Tab = "risalah" | "pb" | "daftar";

export default function RisalahPb() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const bp = app.bipartit.find((b) => b.caseId === caseId) ?? null;
  const md = app.mediasi.find((m) => m.caseId === caseId) ?? null;
  const pb: Omit<PerjanjianBersama, "updatedAt"> = app.perjanjian.find((p) => p.caseId === caseId) ?? emptyPb(caseId, bp, md);
  const save = (p: Partial<PerjanjianBersama>) => app.savePerjanjian({ ...pb, ...p });
  const [tab, setTab] = useState<Tab>("pb");
  const meetings = bp ? sortedMeetings(bp) : [];
  const [ke, setKe] = useState(1);
  const [calc, setCalc] = useState(false);
  const [f, setF] = useState({ upahPokok: 0, tunjanganTetap: 0, years: 0, months: 0, reasonId: REASONS[0].id, sisaCutiHari: 0 });
  const kurang = pbKurang(pb);
  const text = pbText(pb);
  const meeting = meetings[ke - 1];
  const risalah = bp && meeting ? risalahText(bp, meeting, ke) : "";

  const toDraft = (kind: string, title: string, body: string) => {
    app.addDraft({ caseId, kind, title, body });
    app.toast("Disimpan ke Draf & surat.");
  };

  const fromCalc = () => {
    const r = hitungPesangon({ ...f, biayaPulang: 0, pakai15Persen: false, uangPisah: 0 });
    save({ butir: [...pb.butir, ...butirDariPesangon(r, () => uid("pb"))] });
    setCalc(false);
  };

  return (
    <div className="page narrow">
      <div className="page-hd">
        <div>
          <div className="eyebrow">Dokumen keluar</div>
          <h1>Risalah & Perjanjian Bersama</h1>
          <p className="sub">Risalah perundingan bipartit dan draf Perjanjian Bersama dari data perkara, lalu panduan pendaftarannya ke PHI.</p>
        </div>
      </div>

      <div className="no-print" style={{ marginBottom: 16 }}>
        <Tabs<Tab> tabs={[{ id: "pb", label: "Perjanjian Bersama" }, { id: "risalah", label: "Risalah bipartit", count: meetings.length }, { id: "daftar", label: "Pendaftaran" }]} value={tab} onChange={setTab} />
      </div>

      {tab === "risalah" && (
        <div className="stack-4">
          {!bp || meetings.length === 0 ? (
            <div className="card"><Empty title="Belum ada perundingan" body="Catat perundingan di halaman Bipartit; risalahnya dibuat dari data itu." action={<button className="btn" onClick={() => navigate(`/p/${caseId}/bp`)}>Buka bipartit</button>} /></div>
          ) : (
            <div className="card">
              <div className="card-hd">
                <select className="select no-print" style={{ maxWidth: 260 }} aria-label="Pilih perundingan" value={ke} onChange={(e) => setKe(+e.target.value)}>
                  {meetings.map((m, i) => <option key={m.id} value={i + 1}>Perundingan ke-{i + 1} · {tgl(m.date)}</option>)}
                </select>
                <div className="row no-print" style={{ gap: 6 }}>
                  <CopyButton text={risalah} />
                  <button className="btn sm" onClick={() => toDraft("Risalah bipartit", `Risalah perundingan bipartit ke-${ke}`, risalah)}><Save size={13} /> Simpan ke draf</button>
                  <button className="btn sm" onClick={() => window.print()}><Printer size={13} /> Cetak</button>
                </div>
              </div>
              <div className="card-bd"><pre className="mono xs" data-testid="ba-risalah" style={{ whiteSpace: "pre-wrap", margin: 0 }}>{risalah}</pre></div>
            </div>
          )}
          <Notice kind="info">Untuk mediasi, mintakan risalah penyelesaian dari mediator. Gugatan ke PHI yang tidak dilampiri risalah itu wajib dikembalikan hakim (UU 2/2004 Pasal 83 ayat (1)).</Notice>
        </div>
      )}

      {tab === "pb" && (
        <div className="stack-4">
          <div className="card no-print">
            <div className="card-hd"><span className="eyebrow">Data Perjanjian Bersama</span><FileSignature size={13} className="dim" /></div>
            <div className="card-bd stack-3">
              <div className="grid-2">
                <Field label="Dicapai melalui">
                  <select className="select" aria-label="Forum kesepakatan" value={pb.forum} onChange={(e) => save({ forum: e.target.value as PerjanjianBersama["forum"] })}>
                    <option value="bipartit">Perundingan bipartit</option>
                    <option value="mediasi">Mediasi (disaksikan mediator)</option>
                  </select>
                </Field>
                {pb.forum === "mediasi" && <Field label="Mediator"><input className="input" aria-label="Nama mediator" value={pb.mediator} onChange={(e) => save({ mediator: e.target.value })} /></Field>}
              </div>
              <Field label="Pihak pertama (pengusaha)" hint="Nama dan alamat"><input className="input" aria-label="Pihak pengusaha" value={pb.pihakPengusaha} onChange={(e) => save({ pihakPengusaha: e.target.value })} /></Field>
              <Field label="Pihak kedua (pekerja)" hint="Nama dan alamat"><input className="input" aria-label="Pihak pekerja" value={pb.pihakPekerja} onChange={(e) => save({ pihakPekerja: e.target.value })} /></Field>
              <Field label="Pokok perselisihan"><input className="input" aria-label="Pokok perselisihan" value={pb.pokok} onChange={(e) => save({ pokok: e.target.value })} /></Field>
              <div className="grid-2">
                <Field label="Tempat"><input className="input" aria-label="Tempat PB" value={pb.tempat} onChange={(e) => save({ tempat: e.target.value })} /></Field>
                <Field label="Tanggal"><input type="date" className="input" aria-label="Tanggal PB" value={pb.tanggal} onChange={(e) => save({ tanggal: e.target.value })} /></Field>
              </div>
              <Field label="Didaftarkan ke" hint="PHI pada PN di wilayah para pihak mengadakan PB (Pasal 7 ayat (3))"><input className="input" aria-label="PHI tempat pendaftaran" value={pb.pengadilan} onChange={(e) => save({ pengadilan: e.target.value })} placeholder="mis. PHI pada PN Bandung" /></Field>
            </div>
          </div>

          <div className="card no-print">
            <div className="card-hd">
              <span className="eyebrow">Butir kesepakatan</span>
              <div className="row" style={{ gap: 6 }}>
                <button className="btn sm" onClick={() => setCalc(true)}><Calculator size={13} /> Dari kalkulator</button>
                <button className="btn sm" onClick={() => save({ butir: [...pb.butir, { id: uid("pb"), uraian: "", nominal: 0 }] })}><Plus size={13} /> Butir</button>
              </div>
            </div>
            <div className="card-bd stack-3">
              {pb.butir.length === 0 && <p className="sm muted">Tambah butir, mis. tanggal berakhirnya hubungan kerja, uang pesangon, atau surat keterangan kerja.</p>}
              {pb.butir.map((b, i) => (
                <div key={b.id} className="row" style={{ gap: 8 }} data-testid="ba-butir">
                  <span className="mono xs dim">{i + 1}.</span>
                  <input className="input" aria-label={`Uraian butir ${i + 1}`} value={b.uraian} onChange={(e) => save({ butir: pb.butir.map((x) => (x.id === b.id ? { ...x, uraian: e.target.value } : x)) })} />
                  <input type="number" min={0} className="input" style={{ maxWidth: 150 }} aria-label={`Nominal butir ${i + 1}`} value={b.nominal || ""} placeholder="Rp" onChange={(e) => save({ butir: pb.butir.map((x) => (x.id === b.id ? { ...x, nominal: Math.max(0, +e.target.value || 0) } : x)) })} />
                  <button className="btn icon ghost" aria-label={`Hapus butir ${i + 1}`} title="Hapus" onClick={() => save({ butir: pb.butir.filter((x) => x.id !== b.id) })}><Trash2 size={13} /></button>
                </div>
              ))}
              {totalPb(pb.butir) > 0 && (
                <>
                  <div className="spread sm"><span>Total</span><span className="mono" data-testid="ba-total">{rupiah(totalPb(pb.butir))}</span></div>
                  <div className="grid-2">
                    <Field label="Dibayar paling lambat"><input type="date" className="input" aria-label="Tanggal pembayaran" value={pb.tanggalBayar} onChange={(e) => save({ tanggalBayar: e.target.value })} /></Field>
                    <Field label="Cara pembayaran"><input className="input" aria-label="Cara pembayaran" value={pb.caraBayar} onChange={(e) => save({ caraBayar: e.target.value })} placeholder="mis. transfer ke rekening pekerja" /></Field>
                  </div>
                </>
              )}
            </div>
          </div>

          {kurang.length > 0 && <div className="no-print"><Notice kind="warn">Masih kosong: {kurang.join(", ")}.</Notice></div>}

          <div className="card">
            <div className="card-hd">
              <span className="eyebrow">Draf</span>
              <div className="row no-print" style={{ gap: 6 }}>
                <CopyButton text={text} />
                <button className="btn sm" onClick={() => toDraft("Perjanjian Bersama", "Perjanjian Bersama", text)}><Save size={13} /> Simpan ke draf</button>
                <button className="btn sm" onClick={() => window.print()}><Printer size={13} /> Cetak</button>
              </div>
            </div>
            <div className="card-bd"><pre className="mono xs" data-testid="ba-pb" style={{ whiteSpace: "pre-wrap", margin: 0 }}>{text}</pre></div>
          </div>
        </div>
      )}

      {tab === "daftar" && (
        <div className="card">
          <div className="card-hd"><span className="eyebrow">Pendaftaran Perjanjian Bersama</span></div>
          <div className="card-bd stack-3">
            {LANGKAH_PENDAFTARAN.map((l, i) => (
              <div key={l.judul} data-testid="ba-langkah">
                <div className="sm" style={{ fontWeight: 600 }}>{i + 1}. {l.judul}</div>
                <div className="sm">{l.isi}</div>
                <div className="xs dim">Dasar: {l.basis}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {calc && (
        <Modal
          title="Butir dari kalkulator pesangon"
          onClose={() => setCalc(false)}
          footer={<><button className="btn ghost" onClick={() => setCalc(false)}>Batal</button><button className="btn primary" onClick={fromCalc}>Tambahkan butir</button></>}
        >
          <div className="stack-3">
            <Field label="Alasan PHK">
              <select className="select" aria-label="Alasan PHK" value={f.reasonId} onChange={(e) => setF({ ...f, reasonId: e.target.value })}>
                {REASONS.map((r) => <option key={r.id} value={r.id}>{r.label} (PP 35/2021 Pasal {r.pasal})</option>)}
              </select>
            </Field>
            <div className="grid-2">
              <Field label="Upah pokok"><input type="number" min={0} className="input" aria-label="Upah pokok" value={f.upahPokok || ""} onChange={(e) => setF({ ...f, upahPokok: +e.target.value || 0 })} /></Field>
              <Field label="Tunjangan tetap"><input type="number" min={0} className="input" aria-label="Tunjangan tetap" value={f.tunjanganTetap || ""} onChange={(e) => setF({ ...f, tunjanganTetap: +e.target.value || 0 })} /></Field>
            </div>
            <div className="grid-2">
              <Field label="Masa kerja (tahun)"><input type="number" min={0} className="input" aria-label="Masa kerja tahun" value={f.years || ""} onChange={(e) => setF({ ...f, years: +e.target.value || 0 })} /></Field>
              <Field label="Masa kerja (bulan)"><input type="number" min={0} max={11} className="input" aria-label="Masa kerja bulan" value={f.months || ""} onChange={(e) => setF({ ...f, months: +e.target.value || 0 })} /></Field>
            </div>
            <Field label="Sisa cuti (hari)"><input type="number" min={0} className="input" aria-label="Sisa cuti" value={f.sisaCutiHari || ""} onChange={(e) => setF({ ...f, sisaCutiHari: +e.target.value || 0 })} /></Field>
            <p className="xs dim">Estimasi menurut PP 35/2021 Pasal 40. Untuk rincian lengkap (ongkos pulang, uang pisah) gunakan halaman Kalkulator pesangon.</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
