import { useMemo } from "react";
import {
  FileText, MessageSquare, Clock, ArrowRight, CheckCircle2, Circle, Scale, UploadCloud,
  Calculator, PenLine, AlertTriangle, Gavel,
} from "lucide-react";
import { Link, usePath } from "../../lib/router";
import { useApp } from "../../lib/store";
import { searchCorpus } from "../../lib/corpus";
import { BIPARTIT_STATUS, bipartitCountdown } from "../../lib/bipartit";
import { todayISO } from "../../lib/workdays";
import { MEDIASI_STATUS, nextMediasiDeadline } from "../../lib/mediasi";
import { PHI_STATUS, nextPhiDeadline } from "../../lib/phi";
import { matriks } from "../../lib/bukti";
import { progress } from "../../lib/checklist";
import { pbKurang, rupiah, totalPb } from "../../lib/perjanjian";

export default function CaseOverview() {
  const app = useApp();
  const path = usePath();
  const caseId = path.match(/^\/p\/([^/]+)/)?.[1] ?? "";
  const c = app.cases.find((x) => x.id === caseId);

  const relevant = useMemo(
    () => (c ? searchCorpus(`${c.title} ${c.summary} ${c.position}`, 5) : []),
    [c?.id, c?.summary],
  );

  if (!c) return <div className="page"><p className="muted">Perkara tidak ditemukan.</p></div>;

  const docs = app.caseDocs;
  const answers = app.caseChats.filter((m) => m.role === "assistant");
  const events = app.caseTimeline;
  const checks = [
    { ok: docs.length > 0, label: "Minimal satu dokumen perkara", to: `/p/${c.id}/d` },
    { ok: Boolean(c.summary), label: "Ringkasan sengketa terisi", to: `/p/${c.id}/ph` },
    { ok: events.length >= 3, label: "Kronologi memiliki ≥3 peristiwa", to: `/p/${c.id}/k` },
    { ok: answers.length > 0, label: "Sudah ada satu analisis bersitasi", to: `/p/${c.id}/c` },
    { ok: app.caseDrafts.length > 0, label: "Draf surat/argumen dibuat", to: `/p/${c.id}/dw` },
  ];
  const done = checks.filter((x) => x.ok).length;
  const bp = app.bipartit.find((b) => b.caseId === c.id);
  const bpCd = bp ? bipartitCountdown(bp, todayISO()) : null;
  const md = app.mediasi.find((m) => m.caseId === c.id);
  const mdNext = md ? nextMediasiDeadline(md, todayISO()) : null;
  const ps = app.phi.find((p) => p.caseId === c.id);
  const psNext = ps ? nextPhiDeadline(ps, todayISO()) : null;
  const bb = app.pembuktian.find((p) => p.caseId === c.id);
  const bbCelah = bb ? matriks(bb).filter((r) => r.celah).length : 0;
  const pt = app.checklists.find((x) => x.caseId === c.id);
  const ptPr = pt ? progress(pt.items) : null;
  const pb = app.perjanjian.find((x) => x.caseId === c.id);
  const pbMiss = pb ? pbKurang(pb).length : 0;

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}>
            <span className={`badge ${c.status === "aktif" ? "ok" : "gold"}`}>{c.status}</span>
            <span className="badge">{c.forum === "phi" ? "PHI" : c.forum}</span>
            <span className="badge">{c.role}</span>
            {c.number && <span className="mono xs dim">{c.number}</span>}
          </div>
          <h1>{c.title}</h1>
          <p className="sub">{c.summary || "Belum ada ringkasan sengketa."}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link to={`/p/${c.id}/c`} className="btn primary"><MessageSquare size={14} /> Tanya AI</Link>
          <Link to={`/p/${c.id}/ph`} className="btn">Ubah</Link>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 18 }}>
        {[
          ["Dokumen", String(docs.length), FileText, `/p/${c.id}/d`],
          ["Halaman", String(docs.reduce((s, d) => s + d.pages.length, 0)), BookIcon, `/p/${c.id}/pm`],
          ["Peristiwa", String(events.length), Clock, `/p/${c.id}/k`],
          ["Jawaban", String(answers.length), MessageSquare, `/p/${c.id}/c`],
        ].map(([l, v, Icon, to]) => {
          const I = Icon as typeof FileText;
          return (
            <Link key={l as string} to={to as string} className="card pad hover">
              <div className="spread"><span className="eyebrow">{l as string}</span><I size={14} className="dim" /></div>
              <div className="serif" style={{ fontSize: 27, marginTop: 5 }}>{v as string}</div>
            </Link>
          );
        })}
      </div>

      {bp && (
        <Link to={`/p/${c.id}/bp`} className="card pad hover" style={{ marginBottom: 18, display: "block" }} data-testid="overview-bipartit">
          <div className="spread"><span className="eyebrow">Bipartit</span><span className="badge">{BIPARTIT_STATUS[bp.status].label}</span></div>
          <p className="sm" style={{ marginTop: 6 }}>
            {bp.meetings.length} pertemuan
            {bpCd && bp.status === "berjalan" && (bpCd.left >= 0 ? ` · ${bpCd.left} hari kerja tersisa sampai ${bpCd.deadline}` : ` · lewat batas 30 hari kerja (${bpCd.deadline})`)}
          </p>
        </Link>
      )}

      {md && (
        <Link to={`/p/${c.id}/md`} className="card pad hover" style={{ marginBottom: 18, display: "block" }} data-testid="overview-mediasi">
          <div className="spread"><span className="eyebrow">Mediasi</span><span className="badge">{MEDIASI_STATUS[md.status].label}</span></div>
          <p className="sm" style={{ marginTop: 6 }}>
            {md.sidang.length} sidang
            {mdNext && ` · ${mdNext.label}: ${mdNext.cd.deadline} (${mdNext.cd.left < 0 ? `lewat ${-mdNext.cd.left} hari kerja` : `${mdNext.cd.left} hari kerja lagi`})`}
          </p>
        </Link>
      )}

      {ps && (
        <Link to={`/p/${c.id}/ps`} className="card pad hover" style={{ marginBottom: 18, display: "block" }} data-testid="overview-phi">
          <div className="spread"><span className="eyebrow">Sidang PHI</span><span className="badge">{PHI_STATUS[ps.status].label}</span></div>
          <p className="sm" style={{ marginTop: 6 }}>
            {ps.sidang.length} sidang
            {psNext && ` · ${psNext.label}: ${psNext.cd.deadline} (${psNext.cd.left < 0 ? `lewat ${-psNext.cd.left} hari kerja` : `${psNext.cd.left} hari kerja lagi`})`}
          </p>
        </Link>
      )}

      {(bb || ptPr || pb) && (
        <div className="grid-2" style={{ marginBottom: 18 }}>
          {bb && (
            <Link to={`/p/${c.id}/bb`} className="card pad hover" style={{ display: "block" }} data-testid="overview-bukti">
              <div className="spread"><span className="eyebrow">Bukti</span>{bbCelah > 0 ? <span className="badge warn">{bbCelah} celah</span> : <span className="badge ok">lengkap</span>}</div>
              <p className="sm" style={{ marginTop: 6 }}>{bb.bukti.length} bukti · {bb.klaim.length} klaim</p>
            </Link>
          )}
          {pt && ptPr && (
            <Link to={`/p/${c.id}/pt`} className="card pad hover" style={{ display: "block" }} data-testid="overview-checklist">
              <div className="spread"><span className="eyebrow">Checklist</span><span className="badge">{ptPr.done}/{ptPr.total}</span></div>
              <p className="sm" style={{ marginTop: 6 }}>{ptPr.total - ptPr.done} langkah belum selesai</p>
            </Link>
          )}
          {pb && (
            <Link to={`/p/${c.id}/ba`} className="card pad hover" style={{ display: "block" }} data-testid="overview-pb">
              <div className="spread"><span className="eyebrow">Perjanjian Bersama</span>{pbMiss > 0 ? <span className="badge warn">{pbMiss} kosong</span> : <span className="badge ok">siap ditandatangani</span>}</div>
              <p className="sm" style={{ marginTop: 6 }}>{pb.butir.length} butir · {rupiah(totalPb(pb.butir))}</p>
            </Link>
          )}
        </div>
      )}

      <div className="grid-2">
        <div className="stack-4">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Data perkara</span><Link to={`/p/${c.id}/ph`} className="xs gold">Ubah</Link></div>
            <div className="card-bd" style={{ display: "grid", gridTemplateColumns: "110px 1fr", rowGap: 9, fontSize: 13 }}>
              <span className="dim">Perusahaan</span><span>{c.company || "—"}</span>
              <span className="dim">Pekerja</span><span>{c.worker || "—"}</span>
              <span className="dim">Jabatan</span><span>{c.position || "—"}</span>
              <span className="dim">Forum</span><span>{c.forum === "phi" ? "Pengadilan Hubungan Industrial" : c.forum === "bipartit" ? "Perundingan bipartit" : c.forum === "mediasi" ? "Mediasi Disnaker" : "Internal"}</span>
              <span className="dim">Dibuat</span><span>{new Date(c.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Kesiapan berkas</span><span className="badge gold">{done}/{checks.length}</span></div>
            <div className="card-bd stack-2">
              <div style={{ height: 5, borderRadius: 99, background: "hsl(var(--line))", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(done / checks.length) * 100}%`, background: "hsl(var(--gold))", transition: ".3s" }} />
              </div>
              {checks.map((x) => (
                <Link key={x.label} to={x.to} className="row" style={{ gap: 8, fontSize: 12.5, color: x.ok ? "hsl(var(--ink-2))" : "hsl(var(--ink))" }}>
                  {x.ok ? <CheckCircle2 size={14} style={{ color: "hsl(var(--ok))" }} /> : <Circle size={14} className="dim" />}
                  <span className={x.ok ? "" : "muted"}>{x.label}</span>
                  {!x.ok && <ArrowRight size={12} style={{ marginLeft: "auto", color: "hsl(var(--gold))" }} />}
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Aksi cepat</span></div>
            <div className="card-bd grid-2">
              <Link to={`/p/${c.id}/d`} className="btn"><UploadCloud size={14} /> Unggah dokumen</Link>
              <Link to={`/p/${c.id}/pesangon`} className="btn"><Calculator size={14} /> Hitung pesangon</Link>
              <Link to={`/p/${c.id}/dw`} className="btn"><PenLine size={14} /> Buat draf surat</Link>
              <Link to={`/p/${c.id}/bs`} className="btn"><Gavel size={14} /> Persiapan saksi</Link>
            </div>
          </div>
        </div>

        <div className="stack-4">
          <div className="card">
            <div className="card-hd"><span className="eyebrow">Pasal yang paling relevan</span><Link to="/korpus" className="xs gold">Korpus</Link></div>
            <div className="card-bd stack-3">
              {relevant.length === 0 && <p className="sm dim">Isi ringkasan sengketa agar kami bisa menyarankan pasal.</p>}
              {relevant.map((h) => (
                <Link key={h.article.id} to={`/korpus?q=${encodeURIComponent(h.article.citation)}`} className="stack-1" style={{ display: "block" }}>
                  <div className="row" style={{ gap: 6 }}>
                    <Scale size={12} style={{ color: "hsl(var(--gold))" }} />
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{h.article.citation}</span>
                  </div>
                  <p className="xs muted" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {h.article.text.replace(/\s+/g, " ").slice(0, 220)}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Dokumen terbaru</span><Link to={`/p/${c.id}/d`} className="xs gold">Semua</Link></div>
            <div className="card-bd stack-2">
              {docs.length === 0 && <p className="sm dim">Belum ada dokumen.</p>}
              {docs.slice(0, 5).map((d) => (
                <Link key={d.id} to={`/p/${c.id}/d/${d.id}`} className="spread" style={{ fontSize: 12.5 }}>
                  <span className="row truncate" style={{ gap: 7 }}><FileText size={13} className="dim" /> <span className="truncate">{d.name}</span></span>
                  <span className="xs dim">{d.pages.length} hal</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-hd"><span className="eyebrow">Peringatan</span></div>
            <div className="card-bd">
              <div className="row" style={{ alignItems: "flex-start", gap: 8, fontSize: 12.5, color: "hsl(var(--ink-2))" }}>
                <AlertTriangle size={14} style={{ color: "hsl(var(--warn))", flex: "none", marginTop: 2 }} />
                <span>Jawaban AI bisa keliru. Setiap klaim wajib punya sitasi; buka chip sumbernya sebelum dipakai di persidangan.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BookIcon(p: { size?: number; className?: string }) {
  return <span style={{ width: p.size, height: p.size, display: "inline-block" }} />;
}
