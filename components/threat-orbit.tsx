'use client';

import { useEffect, useRef } from 'react';
import type { ScannerToolId } from '@/components/scanner-bento';
import { ThreatGlobe } from '@/components/threat-globe';

/* ThreatOrbit: ring of scam cards rotating around the headline.
   Scroll: ring rotates -> cards collapse into the centre -> "Your inbox, scanned." result list appears.
   No external dependencies. Styled to match PhishLens (#000000 / #161b22 / #30363d / #6fd396). */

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
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const frame = () => {
      raf = window.requestAnimationFrame(frame);
      if (!visible || !sec.current || !stage.current) return;

      const r = sec.current.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      const p = clamp(-r.top / total);
      const W = stage.current.clientWidth;
      const H = stage.current.clientHeight;
      const mobile = W < 640;
      const rx = W * (mobile ? 0.36 : 0.4);
      const ry = H * 0.34;

      const t = reduce ? 0 : (performance.now() - start) / 1000;
      const theta = t * 0.07 + p * Math.PI * 1.5 - Math.PI / 2;
      const c = ease(seg(p, 0.62, 0.9)); // collapse into centre

      cards.current.forEach((el, i) => {
        if (!el) return;
        const a = theta + (i * 2 * Math.PI) / CARDS.length;
        const x = Math.cos(a) * rx * (1 - c);
        const y = Math.sin(a) * ry * (1 - c);
        const depth = (Math.sin(a) + 1) / 2; // 0 back (top) ... 1 front (bottom)
        const s = (0.72 + 0.32 * depth) * (1 - 0.7 * c);
        el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
        el.style.opacity = ((0.4 + 0.6 * depth) * (1 - c)).toFixed(3);
        // Back half orbits behind the Earth (1..4); front half sweeps in front (6..11)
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
        const h = seg(p, 0.5, 0.68);
        head.current.style.opacity = (1 - h).toFixed(3);
        head.current.style.transform = `translateY(${(-h * 30).toFixed(2)}px)`;
      }

      if (result.current) {
        const o = seg(p, 0.78, 0.92);
        result.current.style.opacity = o.toFixed(3);
        result.current.style.transform = `translateY(${((1 - o) * 24).toFixed(2)}px)`;
        result.current.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
        items.current.forEach((li, k) => {
          if (!li) return;
          const q = seg(p, 0.8 + k * 0.025, 0.92 + k * 0.025);
          li.style.opacity = q.toFixed(3);
          li.style.transform = `translateX(${((1 - q) * 16).toFixed(2)}px)`;
        });
      }
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    }, { threshold: 0 });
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
        <div ref={globe} className="to-globe">
          <ThreatGlobe fullSphere interactive />
        </div>

        {CARDS.map((c, i) => (
          <article
            key={c.title}
            ref={(n) => {
              cards.current[i] = n;
            }}
            className="to-card"
            aria-hidden="true"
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

        <div ref={head} className="to-head">
          <h2>Scams, caught before you click.</h2>
          <p>Messages, links, QR codes and UPI requests, checked on your device.</p>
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
  position:relative;height:340vh;background:transparent;color:var(--txt);
  font-family:var(--font-sans),ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.to *{box-sizing:border-box}
.to-stage{position:sticky;top:64px;height:calc(100vh - 64px);height:calc(100svh - 64px);overflow:hidden}
.to-globe{position:absolute;left:50%;top:50%;width:min(480px,78vw,68svh);height:min(480px,78vw,68svh);translate:-50% -50%;z-index:5;pointer-events:auto;will-change:transform,opacity}
.to-card{position:absolute;left:50%;top:50%;width:252px;padding:14px;border-radius:16px;background:var(--panel);
  border:1px solid var(--line);box-shadow:0 18px 40px rgba(0,0,0,.6);pointer-events:none;will-change:transform,opacity}
.to-top{display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:.7rem;min-width:0}
.to-src{flex:none;font-family:var(--font-mono),ui-monospace,Consolas,monospace;color:var(--grn);background:#102419;border:1px solid #224732;border-radius:6px;padding:1px 6px}
.to-from{color:var(--mut);font-family:var(--font-mono),ui-monospace,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.to-card h3{margin:0 0 4px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-size:.94rem;font-weight:600;line-height:1.25;color:var(--txt)}
.to-card p{margin:0 0 10px;font-size:.78rem;line-height:1.45;color:var(--mut)}
.to-foot{display:flex;justify-content:space-between;align-items:center;font-size:.72rem}
.to-chip{padding:2px 8px;border-radius:999px;font-weight:600;border:1px solid;font-family:var(--font-mono),ui-monospace,Consolas,monospace}
.to-chip.red{color:var(--red);border-color:#4f2224;background:#261213}
.to-chip.amb{color:var(--amb);border-color:#4a3918;background:#241d0f}
.to-chip.grn{color:var(--grn);border-color:#224732;background:#102419}
.to-risk{color:var(--mut);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}
.to-head{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(580px,86vw);text-align:center;z-index:20;pointer-events:none}
.to-head h2{margin:0 0 12px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-weight:600;font-size:clamp(2.1rem,5.2vw,3.85rem);line-height:1.04;letter-spacing:-.035em;
  text-shadow:0 0 30px var(--bg),0 0 12px var(--bg)}
.to-head p{margin:0;color:var(--mut);font-size:clamp(.95rem,1.9vw,1.1rem);text-shadow:0 0 14px var(--bg)}
.to-result{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(520px,90vw);opacity:0;z-index:30}
.to-result h2{margin:0 0 6px;font-family:var(--font-heading),var(--font-sans),sans-serif;font-weight:600;font-size:clamp(1.9rem,4.6vw,3rem);letter-spacing:-.03em;line-height:1.06;color:var(--txt)}
.to-sub{margin:0 0 18px;color:var(--grn);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-size:.82rem}
.to-result ol{list-style:none;margin:0 0 22px;padding:0;display:grid;gap:8px}
.to-result li{display:flex;gap:14px;align-items:center;padding:11px 14px;border-radius:12px;background:var(--panel);border:1px solid var(--line);font-size:.88rem;color:var(--txt)}
.to-result li b{flex:none;min-width:2.2em;color:var(--red);font-family:var(--font-mono),ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}
.to-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 22px;border-radius:12px;background:var(--grn);color:#000000;font-weight:600;font-size:.9rem;border:0;cursor:pointer;transition:background-color 180ms ease}
.to-btn:hover{background:#84dfa8}
.to-btn:focus-visible{outline:2px solid var(--grn);outline-offset:3px}
@media (max-width:640px){.to-card{width:170px;padding:10px}.to-card p{display:none}.to-card h3{font-size:.8rem}.to-globe{width:min(300px,74vw,48svh);height:min(300px,74vw,48svh)}}
@media (prefers-reduced-motion:reduce){.to{height:240vh}}
`;
