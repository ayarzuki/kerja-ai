import { useEffect, useState } from "react";
import {
  ArrowRight, Play, Lock, ShieldCheck, Code2, KeyRound, Scale, Check, ChevronDown, Quote,
  Upload, ListChecks, MessageSquare, LifeBuoy, CalendarClock, Wallet, HeartPulse, Landmark,
} from "lucide-react";
import { Link } from "../lib/router";
import { useApp } from "../lib/store";
import { COPY } from "./landingCopy";
import { Bars } from "../components/Shell";

const T = COPY;

const ANCHORS = ["bayangkan", "fitur", "pasca-phk", "cara-kerja", "faq"];
const CITES = ["UU 13/2003 Pasal 59 ayat (7)", "PP 35/2021 Pasal 40", "PP 6/2025 Pasal 21", "UU 2/2004 Pasal 3", "PP 35/2021 Pasal 39", "Permenaker 4/2022", "PP 68/2009 Pasal 4", "Perpres 59/2024", "PKWT klien · hal. 2", "Surat PHK · hal. 1"];

/* ---------------------------------------------------------------- hooks */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}
function useTicker(n: number, ms: number, enabled = true) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms, enabled]);
  return [i, setI] as const;
}

/* ============================================================== page */
export default function Landing() {
  const app = useApp();
  const lang = app.settings.lang === "en" ? "en" : "id";
  const t = T[lang];
  const [faq, setFaq] = useState<number | null>(0);
  const [slot] = useTicker(t.slot.length, 2600);
  const [chap, setChap] = useTicker(t.chapters.length, 4800);
  useReveal();

  return (
    <div className="marketing lp">
      <nav className="mk-nav lp-nav">
        <Link to="/" className="row" style={{ gap: 9, fontWeight: 600 }}>
          <span style={{ color: "var(--accent)" }}><Bars /></span>
          <span className="serif">Kerja<span style={{ color: "var(--accent)" }}> AI</span></span>
        </Link>
        <div className="row lp-links" style={{ gap: 22 }}>
          {t.nav.map((n, i) => <a key={n} href={`#${ANCHORS[i]}`}>{n}</a>)}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <div className="lp-lang" role="group" aria-label="Language">
            {(["id", "en"] as const).map((l) => (
              <button key={l} className={lang === l ? "on" : ""} onClick={() => app.setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          <Link to="/dashboard" className="btn sm lp-btn-gold">{t.open} <ArrowRight size={13} /></Link>
        </div>
      </nav>

      {/* ------------------------------------------------------------- hero */}
      <header className="lp-hero">
        <Vortex label={t.inbox} />
        <div className="lp-wrap lp-hero-in">
          <p className="lp-eyebrow mono">{t.eyebrow}</p>
          <div className="lp-slot" aria-hidden="true">
            <ul style={{ transform: `translateY(${-slot * 1.12}em)` }}>
              {t.slot.map(([big, small]) => <li key={big}><span>{big}</span><small className="mono">{small}</small></li>)}
            </ul>
          </div>
          <h1 className="lp-h1">{t.h1.split(" — ")[0]}{t.h1.includes(" — ") && <> — <span>{t.h1.split(" — ")[1]}</span></>}</h1>
          <p className="lp-lede">{t.lede}</p>
          <div className="row wrap" style={{ gap: 10, marginTop: 28 }}>
            <a href="#fitur" className="btn lg lp-btn-gold"><Play size={14} fill="currentColor" /> {t.cta}</a>
            <Link to="/dashboard" className="btn lg lp-btn-ghost">{t.cta2}</Link>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------- imagine */}
      <section className="lp-sec" id="bayangkan">
        <div className="lp-wrap">
          <SecHead k={t.imgK} h={t.imgH} />
          <div className="lp-imagine">
            {t.imgs.map(([lead, scene, payoff], i) => (
              <article key={lead} className="lp-scene" data-reveal style={{ "--d": `${i * 0.12}s` } as React.CSSProperties}>
                <p className="lp-scene-lead serif">{lead}</p>
                <p className="lp-scene-body">{scene}</p>
                <p className="lp-scene-pay"><ArrowRight size={14} /> <span>{payoff}</span></p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- features */}
      <section className="lp-sec" id="fitur">
        <div className="lp-wrap">
          <SecHead k={t.featK} h={t.featH} sub={t.featSub} />
          <div className="lp-chapters" data-reveal>
            <ol className="lp-chap-list">
              {t.chapters.map(([title], i) => (
                <li key={title}>
                  <button className={chap === i ? "on" : ""} onClick={() => setChap(i)}>
                    <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                    <span>{title}</span>
                    {chap === i && <i key={`p${chap}`} className="lp-prog" />}
                  </button>
                </li>
              ))}
            </ol>
            <div className="lp-window" key={`w${chap}`}>
              <div className="lp-window-bar"><span /><span /><span /><em className="mono">app.kerja-ai · {t.chapters[chap][0]}</em></div>
              <div className="lp-window-bd">
                <h3 className="serif">{t.chapters[chap][0]}</h3>
                <p>{t.chapters[chap][1]}</p>
                <div className="lp-lines mono">
                  {t.chapters[chap][2].map((l, k) => <div key={l} style={{ animationDelay: `${0.15 + k * 0.18}s` }}>{l}</div>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- layers */}
      <section className="lp-sec">
        <div className="lp-wrap lp-split">
          <div data-reveal><SecHead k={t.lyK} h={t.lyH} sub={t.lySub} /></div>
          <div className="lp-layers" data-reveal>
            {t.layers.map(([code, name], k) => (
              <div key={code} className="lp-layer" style={{ "--c": `var(--l${5 - k})`, "--d": `${(4 - k) * 0.12}s` } as React.CSSProperties}>
                <b className="mono">{code}</b><span className="mono">{name}</span><i />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- ask */}
      <section className="lp-sec">
        <div className="lp-wrap lp-split rev">
          <div className="lp-ask" data-reveal>
            <div className="lp-q"><MessageSquare size={13} /> {t.askQ}<i className="lp-caret" /></div>
            <div className="lp-props">
              {t.proposals.map((p, k) => <span key={p} className="mono" style={{ animationDelay: `${0.4 + k * 0.15}s` }}>{p}</span>)}
            </div>
            <div className="lp-answer">
              <p>{t.askA1} <span className="cite"><Quote size={10} /> PKWT klien · hal. 2</span></p>
              <p>{t.askA2} <span className="cite"><Quote size={10} /> UU 13/2003 Pasal 59 ayat (7)</span></p>
              <span className="lp-stamp mono">✓ {t.verified}</span>
            </div>
          </div>
          <div data-reveal><SecHead k={t.askK} h={t.askH} sub={t.askSub} /></div>
        </div>
      </section>

      {/* -------------------------------------------------------- pasca-PHK */}
      <section className="lp-sec lp-pp" id="pasca-phk">
        <div className="lp-wrap">
          <div className="lp-split">
            <div data-reveal>
              <SecHead k={t.ppK} h={t.ppH} sub={t.ppSub} />
              <Link to="/pasca-phk" className="btn lg lp-btn-gold" style={{ marginTop: 22 }}><LifeBuoy size={15} /> {t.ppCta} <ArrowRight size={14} /></Link>
            </div>
            <div className="lp-pp-grid" data-reveal>
              {t.ppStats.map(([big, small], k) => {
                const Icon = [Landmark, Wallet, HeartPulse, CalendarClock][k];
                return (
                  <div key={big} className="lp-pp-stat" style={{ "--d": `${k * 0.1}s` } as React.CSSProperties}>
                    <Icon size={15} />
                    <div className="serif">{big}</div>
                    <span className="mono">{small}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <ol className="lp-pp-line" data-reveal>
            {t.ppSteps.map(([when, what], k) => (
              <li key={when} style={{ "--d": `${k * 0.18}s` } as React.CSSProperties}>
                <span className="mono">{when}</span>
                <b>{what}</b>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ proof */}
      <section className="lp-proof">
        <h2 className="lp-wrap serif" data-reveal>{t.proofA} <em>{t.proofB}</em></h2>
        <div className="lp-marquee" aria-hidden="true">
          <div>{[...CITES, ...CITES].map((c, k) => <span key={k} className="cite"><Quote size={10} /> {c}</span>)}</div>
        </div>
      </section>

      {/* -------------------------------------------------------------- how */}
      <section className="lp-sec" id="cara-kerja">
        <div className="lp-wrap">
          <SecHead k={t.howK} h={t.howH} sub={t.howSub} />
          <div className="lp-steps">
            {t.steps.map(([k, h, b], i) => {
              const Icon = [Upload, ListChecks, MessageSquare][i];
              return (
                <div key={k} className="lp-step" data-reveal style={{ "--d": `${i * 0.12}s` } as React.CSSProperties}>
                  <div className="lp-step-n serif">{i + 1}</div>
                  <p className="lp-eyebrow mono" style={{ marginTop: 14 }}>{k}</p>
                  <h3 className="serif">{h}</h3>
                  <p className="lp-muted">{b}</p>
                  <div className="lp-step-ico"><Icon size={18} /></div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- security */}
      <section className="lp-sec" id="keamanan">
        <div className="lp-wrap">
          <SecHead k={t.secK} h={t.secH} sub={t.secSub} />
          <div className="lp-sec-grid">
            {t.secs.map(([h, b], i) => {
              const Icon = [Lock, ShieldCheck, KeyRound, Code2][i];
              return (
                <div key={h} className="lp-sec-item" data-reveal style={{ "--d": `${i * 0.08}s` } as React.CSSProperties}>
                  <Icon size={17} />
                  <h3>{h}</h3>
                  <p className="lp-muted">{b}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- pricing */}
      <section className="lp-sec" id="harga">
        <div className="lp-wrap lp-split">
          <div data-reveal>
            <SecHead k={t.priceK} h={t.priceH} sub={t.priceSub} />
            <Link to="/dashboard" className="btn lg lp-btn-gold" style={{ marginTop: 22 }}>{t.priceBtn} <ArrowRight size={15} /></Link>
          </div>
          <div className="lp-price" data-reveal>
            <div className="spread"><span className="lp-eyebrow mono">Open source</span><span className="badge gold">MIT</span></div>
            <div className="serif lp-price-n">Rp0</div>
            <p className="lp-muted">{t.perMonth}</p>
            <hr />
            <div className="stack-2">
              {t.priceList.map((x) => <div key={x} className="row sm" style={{ gap: 8 }}><Check size={13} color="var(--accent)" /> {x}</div>)}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- FAQ */}
      <section className="lp-sec" id="faq">
        <div className="lp-wrap">
          <SecHead k={t.faqK} h={t.faqH} />
          <div className="lp-faq">
            {t.faqs.map(([q, a], i) => (
              <div key={q} className={`lp-faq-item ${faq === i ? "open" : ""}`}>
                <button onClick={() => setFaq(faq === i ? null : i)}>
                  <span>{q}</span><ChevronDown size={15} />
                </button>
                <div className="lp-faq-a"><p>{a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-close">
        <div className="lp-wrap" data-reveal>
          <span style={{ color: "var(--accent)" }}><Bars /></span>
          <h2 className="serif">{t.closeH}</h2>
          <Link to="/dashboard" className="btn lg lp-btn-gold">{t.open} <ArrowRight size={15} /></Link>
        </div>
      </section>

      <footer className="footer">
        <div className="row" style={{ gap: 8 }}><Scale size={14} /> <span>{t.foot}</span></div>
        <div className="row" style={{ gap: 16 }}>
          <Link to="/pasca-phk">Pasca-PHK</Link>
          <Link to="/docs">Docs</Link>
          <Link to="/arsitektur">Arsitektur</Link>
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
      <p className="lp-eyebrow mono">{k}</p>
      <h2 className="serif">{h}</h2>
      {sub && <p className="lp-muted lp-sub">{sub}</p>}
    </div>
  );
}

/** Pages drifting in from the edges and dissolving into a slowly turning ring. */
function Vortex({ label }: { label: string }) {
  const sheets = Array.from({ length: 14 }, (_, k) => {
    const ang = (k / 14) * Math.PI * 2 + (k % 3) * 0.4;
    const dist = 420 + (k % 4) * 90;
    return {
      x: Math.round(Math.cos(ang) * dist),
      y: Math.round(Math.sin(ang) * dist * 0.62),
      r: Math.round(((k * 47) % 70) - 35),
      d: (k * 0.73) % 9,
      s: 0.7 + ((k * 13) % 5) / 10,
    };
  });
  return (
    <div className="lp-vortex" aria-hidden="true">
      <div className="lp-glow" />
      <div className="lp-ring" /><div className="lp-ring r2" />
      {sheets.map((p, k) => (
        <span key={k} className="lp-sheet" style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, "--s": p.s, animationDelay: `-${p.d}s` } as React.CSSProperties}>
          <i /><i /><i /><i />
        </span>
      ))}
      <span className="lp-inbox mono"><b /> {label}</span>
    </div>
  );
}
