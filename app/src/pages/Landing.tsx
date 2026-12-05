import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Lock, ShieldCheck, Code2, KeyRound, Scale, Check, ChevronDown, Quote,
  MessageSquare, FileText, Calculator, LifeBuoy, PenLine, Route, CalendarClock, Wallet, HeartPulse, Landmark,
} from "lucide-react";
import { Link } from "../lib/router";
import { useApp } from "../lib/store";
import { Bars } from "../components/Shell";
import { hitungPesangon } from "../lib/pesangon";
import { JKP_CAP, JKP_RATE, rp } from "../lib/pascaphk";
import { COPY } from "./landingCopy";

const ANCHORS = ["bayangkan", "fitur", "pasca-phk", "harga", "faq"];
const FEAT_ICONS = [MessageSquare, FileText, Calculator, LifeBuoy, PenLine, Route];
const FEAT_TONES = ["sage", "sky", "butter", "rose", "plum", "sage"];

/* ---------------------------------------------------------------- hooks */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

/** Eases a displayed number toward its target so results glide instead of jump. */
function useTween(target: number, ms = 450) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const cur = a + (target - a) * e;
      setV(cur);
      from.current = cur;
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/* ============================================================== page */
export default function Landing() {
  const app = useApp();
  const lang = app.settings.lang === "en" ? "en" : "id";
  const t = COPY[lang];
  const [faq, setFaq] = useState<number | null>(0);
  useReveal();

  return (
    <div className="marketing lp">
      <nav className="lp-nav">
        <Link to="/" className="brand"><Bars /> <span>kerja<b>.ai</b></span></Link>
        <div className="row lp-links">
          {t.nav.map((n, i) => <a key={n} href={`#${ANCHORS[i]}`}>{n}</a>)}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <div className="lp-lang" role="group" aria-label="Language">
            {(["id", "en"] as const).map((l) => (
              <button key={l} className={lang === l ? "on" : ""} onClick={() => app.setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          <Link to="/dashboard" className="btn sm lp-btn">{t.open} <ArrowRight size={13} /></Link>
        </div>
      </nav>

      {/* ------------------------------------------------------------- hero */}
      <header className="lp-hero lp-wrap">
        <div className="lp-hero-copy">
          <span className="lp-pill"><i /> {t.eyebrow}</span>
          <h1 className="lp-h1">
            {t.h1.split(" — ")[0]}{t.h1.includes(" — ") && <> — <mark>{t.h1.split(" — ")[1]}</mark></>}
          </h1>
          <p className="lp-lede">{t.lede}</p>
          <div className="row wrap" style={{ gap: 10, marginTop: 26 }}>
            <a href="#bayangkan" className="btn lg lp-btn">{t.cta} <ArrowRight size={15} /></a>
            <Link to="/dashboard" className="btn lg lp-btn-ghost">{t.cta2}</Link>
          </div>
          <ul className="lp-trust">
            {t.trust.map((x) => <li key={x}><Check size={14} /> {x}</li>)}
          </ul>
        </div>
        <QuickCheck q={t.quick} />
      </header>

      {/* ---------------------------------------------------------- imagine */}
      <section className="lp-sec" id="bayangkan">
        <div className="lp-wrap">
          <SecHead k={t.imgK} h={t.imgH} />
          <div className="lp-imagine">
            {t.imgs.map(([lead, scene, payoff], i) => (
              <article key={lead} className="lp-scene" data-reveal style={{ "--d": `${i * 0.1}s` } as React.CSSProperties}>
                <p className="lp-scene-lead">{lead}</p>
                <p className="lp-scene-body">{scene}</p>
                <p className="lp-scene-pay"><ArrowRight size={14} /> <span>{payoff}</span></p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- features */}
      <section className="lp-sec lp-tint" id="fitur">
        <div className="lp-wrap">
          <SecHead k={t.featK} h={t.featH} sub={t.featSub} />
          <div className="lp-bento">
            {t.feats.map(([h, b], i) => {
              const Icon = FEAT_ICONS[i];
              return (
                <div key={h} className={`lp-feat tone-${FEAT_TONES[i]} ${i === 0 ? "wide" : ""} ${i === 5 ? "full" : ""}`} data-reveal style={{ "--d": `${(i % 3) * 0.08}s` } as React.CSSProperties}>
                  <span className="lp-feat-ico"><Icon size={18} /></span>
                  <h3>{h}</h3>
                  <p>{b}</p>
                  {i === 0 && (
                    <div className="lp-mini-chat">
                      <div className="lp-mini-q">{t.askQ}</div>
                      <div className="lp-mini-a">{t.askA1} <span className="cite"><Quote size={10} /> PKWT · hal. 2</span> {t.askA2} <span className="cite"><Quote size={10} /> UU 13/2003 Ps. 59 (7)</span></div>
                    </div>
                  )}
                  {i === 5 && (
                    <ol className="lp-stages">
                      {["Bipartit", "Mediasi", "PHI", "Putusan"].map((x, k) => <li key={x} style={{ "--d": `${k * 0.15}s` } as React.CSSProperties}><span>{k + 1}</span>{x}</li>)}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------- how answers are made */}
      <section className="lp-sec">
        <div className="lp-wrap">
          <SecHead k={t.ansK} h={t.ansH} sub={t.ansSub} />
          <ol className="lp-ans">
            {t.ansSteps.map(([h, b], i) => (
              <li key={h} data-reveal style={{ "--d": `${i * 0.12}s` } as React.CSSProperties}>
                <span className="lp-ans-n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{h}</h3>
                <p>{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* -------------------------------------------------------- pasca-PHK */}
      <section className="lp-sec lp-pp" id="pasca-phk">
        <div className="lp-wrap">
          <div className="lp-split">
            <div data-reveal>
              <SecHead k={t.ppK} h={t.ppH} sub={t.ppSub} />
              <Link to="/pasca-phk" className="btn lg lp-btn" style={{ marginTop: 22 }}><LifeBuoy size={15} /> {t.ppCta} <ArrowRight size={14} /></Link>
            </div>
            <div className="lp-pp-grid" data-reveal>
              {t.ppStats.map(([big, small], k) => {
                const Icon = [Landmark, Wallet, HeartPulse, CalendarClock][k];
                return (
                  <div key={big} className="lp-pp-stat" style={{ "--d": `${k * 0.08}s` } as React.CSSProperties}>
                    <Icon size={16} />
                    <b>{big}</b>
                    <span>{small}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <ol className="lp-pp-line" data-reveal>
            {t.ppSteps.map(([when, what], k) => (
              <li key={when} style={{ "--d": `${k * 0.15}s` } as React.CSSProperties}>
                <span>{when}</span>
                <b>{what}</b>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ maxim */}
      <section className="lp-maxim">
        <figure className="lp-wrap" data-reveal>
          <blockquote>“{t.maxim}”</blockquote>
          <figcaption>— {t.maximBy}</figcaption>
        </figure>
      </section>

      {/* --------------------------------------------------------- security */}
      <section className="lp-sec" id="keamanan">
        <div className="lp-wrap">
          <SecHead k={t.secK} h={t.secH} sub={t.secSub} />
          <div className="lp-sec-grid">
            {t.secs.map(([h, b], i) => {
              const Icon = [Lock, ShieldCheck, KeyRound, Code2][i];
              return (
                <div key={h} className="lp-sec-item" data-reveal style={{ "--d": `${i * 0.07}s` } as React.CSSProperties}>
                  <span className="lp-feat-ico"><Icon size={17} /></span>
                  <h3>{h}</h3>
                  <p>{b}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- pricing */}
      <section className="lp-sec lp-tint" id="harga">
        <div className="lp-wrap lp-split">
          <div data-reveal>
            <SecHead k={t.priceK} h={t.priceH} sub={t.priceSub} />
            <Link to="/dashboard" className="btn lg lp-btn" style={{ marginTop: 22 }}>{t.priceBtn} <ArrowRight size={15} /></Link>
          </div>
          <div className="lp-price" data-reveal>
            <div className="spread"><span className="lp-pill sm">Open source · MIT</span></div>
            <div className="lp-price-n">Rp0</div>
            <p className="lp-muted">{t.perMonth}</p>
            <hr />
            <div className="stack-2">
              {t.priceList.map((x) => <div key={x} className="row sm" style={{ gap: 8 }}><Check size={14} color="var(--accent)" /> {x}</div>)}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- FAQ */}
      <section className="lp-sec" id="faq">
        <div className="lp-wrap lp-faq-wrap">
          <SecHead k={t.faqK} h={t.faqH} />
          <div className="lp-faq">
            {t.faqs.map(([q, a], i) => (
              <div key={q} className={`lp-faq-item ${faq === i ? "open" : ""}`}>
                <button onClick={() => setFaq(faq === i ? null : i)}>
                  <span>{q}</span><ChevronDown size={16} />
                </button>
                <div className="lp-faq-a"><p>{a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-close">
        <div className="lp-wrap lp-close-in" data-reveal>
          <h2>{t.closeH}</h2>
          <div className="row wrap" style={{ gap: 10 }}>
            <Link to="/dashboard" className="btn lg lp-btn">{t.open} <ArrowRight size={15} /></Link>
            <Link to="/pasca-phk" className="btn lg lp-btn-ghost">{t.ppCta}</Link>
          </div>
        </div>
      </section>

      <footer className="lp-foot lp-wrap">
        <div className="row" style={{ gap: 8 }}><Scale size={14} /> <span>{t.foot}</span></div>
        <div className="row wrap" style={{ gap: 16 }}>
          <Link to="/pasca-phk">Pasca-PHK</Link>
          <Link to="/korpus">Pasal</Link>
          <Link to="/docs">Panduan</Link>
          <Link to="/ketentuan">Ketentuan</Link>
          <Link to="/privasi">Privasi</Link>
          <a href="https://github.com/ayarzuki/kerja-ai" target="_blank" rel="noreferrer" className="row" style={{ gap: 5 }}><Code2 size={13} /> GitHub</a>
        </div>
      </footer>
    </div>
  );
}

function SecHead({ k, h, sub }: { k: string; h: string; sub?: string }) {
  return (
    <div className="lp-head" data-reveal>
      <p className="lp-kicker">{k}</p>
      <h2>{h}</h2>
      {sub && <p className="lp-muted lp-sub">{sub}</p>}
    </div>
  );
}

type Quick = (typeof COPY)["id"]["quick"];

/** Live, on-device estimate of severance and JKP — the hero's working demo. */
function QuickCheck({ q }: { q: Quick }) {
  const [wage, setWage] = useState(5_500_000);
  const [years, setYears] = useState(4);
  const [reason, setReason] = useState(q.reasons[0][0]);
  const pes = hitungPesangon({ upahPokok: wage, tunjanganTetap: 0, years, months: 0, reasonId: reason, sisaCutiHari: 0, biayaPulang: 0, pakai15Persen: false, uangPisah: 0 });
  const jkp = Math.min(wage, JKP_CAP) * JKP_RATE;
  const pesV = useTween(pes.up + pes.upmk);
  const jkpV = useTween(jkp);
  const pct = (v: number, a: number, b: number) => `${((v - a) / (b - a)) * 100}%`;
  return (
    <div className="lp-quick">
      <div className="lp-quick-hd">
        <span className="lp-feat-ico"><Calculator size={17} /></span>
        <div>
          <b>{q.title}</b>
          <p>{q.sub}</p>
        </div>
      </div>
      <label className="lp-range">
        <span className="spread"><span>{q.wage}</span><b className="mono">{rp(wage)}</b></span>
        <input type="range" min={2_000_000} max={20_000_000} step={100_000} value={wage} onChange={(e) => setWage(Number(e.target.value))} style={{ "--p": pct(wage, 2e6, 2e7) } as React.CSSProperties} />
      </label>
      <label className="lp-range">
        <span className="spread"><span>{q.tenure}</span><b className="mono">{years} {q.years}</b></span>
        <input type="range" min={0} max={25} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} style={{ "--p": pct(years, 0, 25) } as React.CSSProperties} />
      </label>
      <div className="lp-seg" role="radiogroup" aria-label={q.reason}>
        {q.reasons.map(([id, label]) => (
          <button key={id} role="radio" aria-checked={reason === id} className={reason === id ? "on" : ""} onClick={() => setReason(id)}>{label}</button>
        ))}
      </div>
      <div className="lp-quick-out">
        <div><span>{q.pes}</span><b className="mono">{rp(pesV)}</b><small>PP 35/2021 Ps. {pes.reason.pasal}</small></div>
        <div><span>{q.jkp}</span><b className="mono">{rp(jkpV)}</b><small>{q.jkpNote} · PP 6/2025</small></div>
      </div>
      <Link to="/pasca-phk" className="lp-quick-more">{q.more} <ArrowRight size={14} /></Link>
    </div>
  );
}
