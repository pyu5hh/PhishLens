'use client';

import { useEffect, useRef } from 'react';
import type { ScannerToolId } from '@/components/scanner-bento';
import { ThreatGlobe } from '@/components/threat-globe';

/* ThreatOrbit:
   - Desktop (>= 1024px, motion enabled): short pinned 3D Earth + orbiting scam cards -> collapses into "Your inbox, scanned."
   - Mobile / narrow screens (< 1024px) & prefers-reduced-motion: clean normal-flow stacked layout (no overlap, no scroll-jacking, no horizontal overflow).
*/

const CARDS = [
  {
    src: 'SMS',
    from: 'VM-HDFCRW',
    title: 'HDFC Reward Points expire today',
    text: 'Install HDFC_Rewards.apk and share OTP now.',
    tag: 'Malware .apk',
    risk: 96,
  },
  {
    src: 'WhatsApp',
    from: '+92 unknown number',
    title: 'CBI Cyber Cell',
    text: 'You are under digital arrest. Stay on camera.',
    tag: 'Digital arrest',
    risk: 98,
  },
  {
    src: 'Email',
    from: 'sbi-kyc-update[.]co[.]in',
    title: 'Your account will be blocked',
    text: 'Verify KYC within 24 hours to avoid closure.',
    tag: 'Lookalike domain',
    risk: 91,
  },
  {
    src: 'UPI',
    from: 'shoprefund[@]okaxis',
    title: 'Refund of ₹4,999 waiting',
    text: 'Enter UPI PIN to receive your refund.',
    tag: 'Collect request',
    risk: 94,
  },
  {
    src: 'QR',
    from: 'Parking meter sticker',
    title: 'Scan to pay ₹10',
    text: 'A sticker covers the original QR code.',
    tag: 'Quishing',
    risk: 88,
  },
  {
    src: 'Link',
    from: 'bit[.]ly/3xYk',
    title: 'Electricity bill pending',
    text: 'Pay tonight or power will be cut.',
    tag: '3-hop redirect',
    risk: 85,
  },
  {
    src: 'Telegram',
    from: 'Part-time job group',
    title: 'Earn ₹3,000/day liking videos',
    text: 'Pay a small deposit for your first task.',
    tag: 'Task scam',
    risk: 90,
  },
  {
    src: 'SMS',
    from: 'AX-HDFCBK',
    title: 'OTP for ₹1,250 at Amazon',
    text: 'Do not share this OTP with anyone.',
    tag: 'Safe',
    risk: 12,
  },
  {
    src: 'SMS',
    from: 'FASTag Support',
    title: 'FASTag KYC expiring',
    text: 'Update at fastag-kyc[.]top today.',
    tag: 'Fake link',
    risk: 87,
  },
  {
    src: 'Call',
    from: 'Courier desk',
    title: 'Parcel held at customs',
    text: 'Pay a ₹2,500 clearance fee to release it.',
    tag: 'Courier scam',
    risk: 89,
  },
  {
    src: 'Email',
    from: 'shipment[@]amazon[.]in',
    title: 'Your package arrives tomorrow',
    text: 'No action needed. Track in the app.',
    tag: 'Safe',
    risk: 8,
  },
  {
    src: 'WhatsApp',
    from: 'Instant Loan App',
    title: '₹50,000 in 5 minutes',
    text: 'No CIBIL check. Allow access to contacts.',
    tag: 'Loan app trap',
    risk: 93,
  },
];

const RESULTS: ReadonlyArray<[string, string]> = [
  ['98', 'Digital arrest call, hang up'],
  ['96', 'HDFC_Rewards.apk, do not install'],
  ['94', 'UPI collect request, do not enter PIN'],
  ['93', 'Loan app asking for contacts, block'],
  ['91', 'sbi-kyc-update lookalike, report'],
];

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

interface ThreatOrbitProps {
  onSelectTool?: (tool: ScannerToolId) => void;
}

export function ThreatOrbit({ onSelectTool }: ThreatOrbitProps) {
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const globe = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const head = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const clearInlineStyles = () => {
      cards.current.forEach((el) => {
        if (!el) return;
        el.style.transform = '';
        el.style.opacity = '';
        el.style.zIndex = '';
      });
      if (globe.current) {
        globe.current.style.opacity = '';
        globe.current.style.transform = '';
        globe.current.style.pointerEvents = '';
      }
      if (head.current) {
        head.current.style.opacity = '';
        head.current.style.transform = '';
      }
      if (result.current) {
        result.current.style.opacity = '';
        result.current.style.transform = '';
        result.current.style.pointerEvents = '';
      }
      items.current.forEach((li) => {
        if (!li) return;
        li.style.opacity = '';
        li.style.transform = '';
      });
    };

    const frame = () => {
      raf = window.requestAnimationFrame(frame);
      if (!visible || !sec.current || !stage.current) return;

      // Mobile/tablet or reduced-motion: keep normal document flow with zero JS positioning
      if (reduceQuery.matches || !desktopQuery.matches) {
        clearInlineStyles();
        return;
      }

      const r = sec.current.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      const p = clamp(-r.top / total);
      const W = stage.current.clientWidth;
      const H = stage.current.clientHeight;
      // Keep every orbiting card safely inside the viewport edges
      const rx = Math.max(180, Math.min(W * 0.37, W / 2 - 148));
      const ry = Math.max(140, Math.min(H * 0.33, H / 2 - 115));

      const t = (performance.now() - start) / 1000;
      const theta = t * 0.065 + p * Math.PI * 1.35 - Math.PI / 2;
      const c = ease(seg(p, 0.56, 0.86)); // shorter, brisk collapse into centre

      cards.current.forEach((el, i) => {
        if (!el) return;
        const a = theta + (i * 2 * Math.PI) / CARDS.length;
        const x = Math.cos(a) * rx * (1 - c);
        const y = Math.sin(a) * ry * (1 - c);
        const depth = (Math.sin(a) + 1) / 2;
        const s = (0.76 + 0.24 * depth) * (1 - 0.7 * c);
        el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
        el.style.opacity = ((0.44 + 0.56 * depth) * (1 - c)).toFixed(3);
        const z = depth < 0.5 ? 1 + Math.round(depth * 6) : 6 + Math.round((depth - 0.5) * 10);
        el.style.zIndex = String(z);
      });

      if (globe.current) {
        const gs = 1 - c * 0.16;
        globe.current.style.opacity = (1 - c * 0.78).toFixed(3);
        globe.current.style.transform = `scale(${gs.toFixed(4)})`;
        globe.current.style.pointerEvents = c > 0.45 ? 'none' : 'auto';
      }

      if (head.current) {
        const h = seg(p, 0.46, 0.64);
        head.current.style.opacity = (1 - h).toFixed(3);
        head.current.style.transform = `translateY(${(-h * 26).toFixed(2)}px)`;
      }

      if (result.current) {
        const o = seg(p, 0.72, 0.88);
        result.current.style.opacity = o.toFixed(3);
        result.current.style.transform = `translateY(${((1 - o) * 20).toFixed(2)}px)`;
        result.current.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
        items.current.forEach((li, k) => {
          if (!li) return;
          const q = seg(p, 0.74 + k * 0.024, 0.88 + k * 0.024);
          li.style.opacity = q.toFixed(3);
          li.style.transform = `translateX(${((1 - q) * 14).toFixed(2)}px)`;
        });
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
      },
      { threshold: 0 },
    );
    if (sec.current) io.observe(sec.current);
    frame();

    return () => {
      window.cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <section
      id="threats"
      ref={sec}
      className="to scroll-mt-16"
      aria-label="Scams caught by PhishLens"
    >
      <style>{css}</style>
      <div ref={stage} className="to-stage">
        <div ref={head} className="to-head">
          <h2>Scams, caught before you click.</h2>
          <p>Messages, links, QR codes and UPI requests inspected before you tap or pay.</p>
        </div>

        <div ref={globe} className="to-globe">
          <ThreatGlobe fullSphere interactive />
        </div>

        <div className="to-cards">
          {CARDS.map((c, i) => (
            <article
              key={c.title}
              ref={(n) => {
                cards.current[i] = n;
              }}
              className="to-card"
            >
              <div className="to-top">
                <span className="to-src">{c.src}</span>
                <span className="to-from">{c.from}</span>
              </div>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
              <div className="to-foot">
                <span className={`to-chip ${c.risk < 30 ? 'grn' : c.risk < 90 ? 'amb' : 'red'}`}>
                  {c.tag}
                </span>
                <span className="to-risk">{c.risk < 30 ? 'Safe' : `Risk ${c.risk}`}</span>
              </div>
            </article>
          ))}
        </div>

        <div ref={result} className="to-result">
          <h2>Your inbox, scanned.</h2>
          <p className="to-sub">10 threats blocked · 2 messages safe</p>
          <ol>
            {RESULTS.map(([risk, text], k) => (
              <li
                key={text}
                ref={(n) => {
                  items.current[k] = n;
                }}
              >
                <b>{risk}</b>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="to-btn"
            onClick={() => onSelectTool?.('message')}
          >
            Scan a message
          </button>
        </div>
      </div>
    </section>
  );
}

export default ThreatOrbit;

const css = `
.to{--bg:#000000;--panel:#161b22;--well:#0d1117;--line:#30363d;--txt:#f3f5f7;--mut:#9ba3af;--grn:#6fd396;--red:#f07570;--amb:#eab85c;
  position:relative;background:transparent;color:var(--txt);overflow-x:clip;
  font-family:var(--font-sans),ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.to *{box-sizing:border-box}

/* Mobile, tablet (<1024px), and reduced-motion default: normal document flow, zero overlap, zero scroll-jack */
.to-stage{position:relative;max-width:72rem;margin:0 auto;padding:64px 20px 80px;display:flex;flex-direction:column;gap:32px}
.to-head{position:relative;text-align:left;max-width:40rem}
.to-head h2{margin:0 0 10px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-weight:600;font-size:clamp(1.85rem,6vw,2.75rem);line-height:1.08;letter-spacing:-.03em;color:var(--txt)}
.to-head p{margin:0;color:var(--mut);font-size:0.95rem;line-height:1.55}
.to-globe{display:none}
.to-cards{display:grid;grid-template-columns:1fr;gap:14px;width:100%}
.to-card{position:relative;width:100%;max-width:100%;padding:16px;border-radius:16px;background:var(--panel);
  border:1px solid var(--line);box-shadow:0 12px 28px rgba(0,0,0,.45)}
.to-top{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin-bottom:8px;font-size:.72rem;min-width:0}
.to-src{flex:none;font-family:var(--font-mono),ui-monospace,Consolas,monospace;color:var(--grn);background:#102419;border:1px solid #224732;border-radius:6px;padding:2px 7px}
.to-from{color:var(--mut);font-family:var(--font-mono),ui-monospace,Consolas,monospace;word-break:break-word}
.to-card h3{margin:0 0 6px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-size:.98rem;font-weight:600;line-height:1.3;color:var(--txt)}
.to-card p{margin:0 0 12px;font-size:.84rem;line-height:1.5;color:var(--mut)}
.to-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:.74rem}
.to-chip{padding:3px 9px;border-radius:999px;font-weight:600;border:1px solid;font-family:var(--font-mono),ui-monospace,Consolas,monospace;white-space:nowrap}
.to-chip.red{color:var(--red);border-color:#4f2224;background:#261213}
.to-chip.amb{color:var(--amb);border-color:#4a3918;background:#241d0f}
.to-chip.grn{color:var(--grn);border-color:#224732;background:#102419}
.to-risk{color:var(--mut);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap}
.to-result{position:relative;width:100%;max-width:560px;padding:22px;border-radius:18px;background:var(--well);border:1px solid var(--line)}
.to-result h2{margin:0 0 6px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-weight:600;font-size:clamp(1.5rem,5vw,2.2rem);letter-spacing:-.03em;line-height:1.1;color:var(--txt)}
.to-sub{margin:0 0 16px;color:var(--grn);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-size:.82rem}
.to-result ol{list-style:none;margin:0 0 20px;padding:0;display:grid;gap:8px}
.to-result li{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;border-radius:12px;background:var(--panel);border:1px solid var(--line);font-size:.86rem;line-height:1.45;color:var(--txt)}
.to-result li b{flex:none;min-width:2.1em;color:var(--red);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}
.to-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 22px;border-radius:12px;background:var(--grn);color:#000000;font-weight:600;font-size:.9rem;border:0;cursor:pointer;transition:background-color 180ms ease}
.to-btn:hover{background:#84dfa8}
.to-btn:focus-visible{outline:2px solid var(--grn);outline-offset:3px}

@media (min-width: 640px) {
  .to-stage{padding:72px 32px 88px}
  .to-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
}

/* Desktop (>= 1024px) with motion enabled: crisp, shorter pinned 3D orbit */
@media (min-width: 1024px) and (prefers-reduced-motion: no-preference) {
  .to{height:210vh}
  .to-stage{position:sticky;top:64px;max-width:none;margin:0;padding:0;height:calc(100vh - 64px);height:calc(100svh - 64px);overflow:hidden;display:block}
  .to-globe{display:block;position:absolute;left:50%;top:50%;width:min(460px,46vw,64svh);height:min(460px,46vw,64svh);translate:-50% -50%;z-index:5;pointer-events:auto;will-change:transform,opacity}
  .to-cards{display:contents}
  .to-card{position:absolute;left:50%;top:50%;width:248px;padding:14px;pointer-events:none;box-shadow:0 18px 40px rgba(0,0,0,.6);will-change:transform,opacity}
  .to-card h3{font-size:.92rem;margin:0 0 4px}
  .to-card p{font-size:.78rem;margin:0 0 10px;line-height:1.45}
  .to-head{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(560px,82vw);max-width:none;text-align:center;z-index:20;pointer-events:none}
  .to-head h2{font-size:clamp(2.2rem,4.6vw,3.6rem);line-height:1.05;text-shadow:0 0 30px var(--bg),0 0 12px var(--bg)}
  .to-head p{font-size:clamp(.95rem,1.6vw,1.08rem);text-shadow:0 0 14px var(--bg)}
  .to-result{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(520px,88vw);max-width:none;padding:0;background:transparent;border:0;opacity:0;z-index:30}
  .to-result h2{font-size:clamp(1.9rem,4.2vw,2.9rem)}
}
`;
