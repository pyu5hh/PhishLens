'use client';

import { useState, type MouseEvent, type ReactNode } from 'react';
import {
  ArrowUpRight,
  AtSign,
  IndianRupee,
  MessageSquareWarning,
  Route,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export type ScannerToolId = 'url' | 'qr' | 'upi' | 'message' | 'lookalike' | 'redirect';

interface ScannerBentoProps {
  onSelectTool: (tool: ScannerToolId) => void;
}

interface BentoCardProps {
  id: ScannerToolId;
  spanClass: string;
  title: string;
  description: string;
  tag: string;
  textFirst?: boolean;
  onSelect: (tool: ScannerToolId) => void;
  preview: ReactNode;
}

function BentoCard({
  id,
  spanClass,
  title,
  description,
  tag,
  textFirst = false,
  onSelect,
  preview,
}: BentoCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0, lx: 50, ly: 50, active: false });

  const handleMouseMove = (event: MouseEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const nx = (px - 0.5) * 2;
    const ny = (py - 0.5) * 2;
    setTilt({
      rx: -ny * 3.2,
      ry: nx * 3.2,
      tx: -nx * 5,
      ty: -ny * 4,
      lx: px * 100,
      ly: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, tx: 0, ty: 0, lx: 50, ly: 50, active: false });
  };

  const textBlock = (
    <div
      style={{
        transform: `translate3d(${tilt.tx}px, ${tilt.ty}px, 0)`,
        transition: tilt.active
          ? 'transform 120ms ease-out'
          : 'transform 380ms cubic-bezier(.22, 1, .36, 1)',
      }}
      className="relative z-10 flex flex-col gap-2.5 px-6 py-6 text-left sm:px-8 sm:py-7"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--pl-accent)]">
          {tag}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#30363d] bg-[var(--pl-panel-bg)] text-[#9ba3af] transition-colors duration-200 group-hover:border-[#6fd396]/60 group-hover:text-[#f3f5f7] group-focus-visible:border-[#6fd396] group-focus-visible:text-[#f3f5f7]">
          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>
      <h3 className="font-heading text-[26px] font-semibold leading-[1.14] tracking-[-0.025em] text-[var(--pl-text-main)] sm:text-[30px]">
        {title}
      </h3>
      <p className="max-w-md text-[15px] leading-[1.6] text-[var(--pl-text-body)]">
        {description}
      </p>
    </div>
  );

  const previewBlock = (
    <div className="relative flex-1 px-5 py-5 sm:px-7 sm:py-6">
      <div className="relative flex h-full min-h-[206px] w-full flex-col justify-center rounded-2xl border border-[#30363d]/80 bg-[var(--pl-panel-bg)] p-4 sm:min-h-[222px]">
        {preview}
      </div>
    </div>
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translate3d(0, ${tilt.active ? -4 : 0}px, 0)`,
        transition: tilt.active
          ? 'transform 120ms ease-out'
          : 'transform 420ms cubic-bezier(.22, 1, .36, 1)',
      }}
      className={`group relative flex cursor-pointer overflow-hidden rounded-[26px] bg-[#30363d] p-px text-left will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pl-page-bg)] ${spanClass}`}
    >
      {/* Subtle cursor-following border highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${tilt.lx}% ${tilt.ly}%, rgba(255, 255, 255, 0.24), transparent 65%)`,
        }}
      />

      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[25px] bg-[var(--pl-card-bg)]">
        {/* Subtle cursor-following inner surface light */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(320px circle at ${tilt.lx}% ${tilt.ly}%, rgba(255, 255, 255, 0.06), transparent 70%)`,
          }}
        />

        {textFirst ? (
          <>
            {textBlock}
            {previewBlock}
          </>
        ) : (
          <>
            {previewBlock}
            {textBlock}
          </>
        )}
      </div>
    </button>
  );
}

export function ScannerBento({ onSelectTool }: ScannerBentoProps) {
  return (
    <section
      id="tools"
      tabIndex={-1}
      className="mx-auto max-w-6xl scroll-mt-20 px-6 pb-20 pt-6 focus:outline-none sm:px-8 sm:pb-28 sm:pt-10"
    >
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--pl-accent)]">
            Inspection suite
          </p>
          <h2
            id="tools-heading"
            tabIndex={-1}
            className="font-heading mt-2 text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-[var(--pl-text-main)] focus:outline-none sm:text-4xl"
          >
            Pick a lens to inspect before you act
          </h2>
        </div>
        <p className="max-w-sm text-[15px] leading-[1.6] text-[var(--pl-text-body)]">
          Most checks run on your device. Link and redirect checks use our server without opening the
          destination.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-8">
        {/* Row 1 Left — Wide (5 cols): URL Scanner */}
        <BentoCard
          id="url"
          spanClass="lg:col-span-5"
          tag="01 · URL X-Ray"
          title="Scan a Link"
          description="Break down any URL into protocol, spoofed subdomain, and true root domain with 8 heuristic phishing checks."
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-3 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2 font-mono text-[12px] text-[var(--pl-text-main)] sm:text-[13px]">
                  <ScanLine className="h-4 w-4 shrink-0 text-[var(--pl-accent)]" strokeWidth={1.7} />
                  <span className="break-all">hxxp://paypal.com.verify-login[.]xyz</span>
                </span>
                <span className="shrink-0 rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FF7E73] tabular-nums">
                  88/100
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.09] p-2.5">
                  <p className="font-mono text-[11px] font-medium text-[#FF8F85]">Protocol</p>
                  <p className="mt-1 font-mono text-[12px] font-medium text-[#FF7E73]">http</p>
                </div>
                <div className="rounded-xl border border-[#F5B544]/30 bg-[#F5B544]/[0.09] p-2.5">
                  <p className="font-mono text-[11px] font-medium text-[#F7C66A]">Subdomain</p>
                  <p className="mt-1 break-all font-mono text-[12px] font-medium text-[#F5B544]">
                    paypal.com
                  </p>
                </div>
                <div className="rounded-xl border border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.09] p-2.5">
                  <p className="font-mono text-[11px] font-medium text-[#FF8F85]">True host</p>
                  <p className="mt-1 break-all font-mono text-[12px] font-medium text-[#FF7E73]">
                    verify-login[.]xyz
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2 text-xs text-[var(--pl-text-body)]">
                <span>Brand spoofing &amp; risky TLD flagged</span>
                <span className="font-mono text-[11px] font-semibold text-[var(--pl-safe)]">
                  Defang ready
                </span>
              </div>
            </div>
          }
        />

        {/* Row 1 Right — Narrow (3 cols): Upload QR */}
        <BentoCard
          id="qr"
          spanClass="lg:col-span-3"
          tag="02 · Quishing guard"
          title="Upload QR"
          description="Decode QR screenshots locally via upload or Ctrl + V before opening hidden links or payment requests."
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-3 text-left">
              <div className="flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] p-3">
                {/* Fictional decorative QR-like pattern (non-scannable) */}
                <div
                  aria-hidden="true"
                  className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#0b0f14] p-2"
                >
                  <svg viewBox="0 0 28 28" className="h-full w-full" fill="none">
                    <rect x="1" y="1" width="8" height="8" rx="1.5" stroke="#6fd396" strokeWidth="2" />
                    <rect x="4" y="4" width="2" height="2" fill="#6fd396" />
                    <rect x="19" y="1" width="8" height="8" rx="1.5" stroke="#6fd396" strokeWidth="2" />
                    <rect x="22" y="4" width="2" height="2" fill="#6fd396" />
                    <rect x="1" y="19" width="8" height="8" rx="1.5" stroke="#6fd396" strokeWidth="2" />
                    <rect x="4" y="22" width="2" height="2" fill="#6fd396" />
                    <rect x="12" y="3" width="3" height="3" rx="0.6" fill="#9ba3af" />
                    <rect x="12" y="9" width="3" height="3" rx="0.6" fill="#6fd396" />
                    <rect x="16" y="12" width="3" height="3" rx="0.6" fill="#9ba3af" />
                    <rect x="12" y="15" width="3" height="3" rx="0.6" fill="#9ba3af" />
                    <rect x="21" y="15" width="3" height="3" rx="0.6" fill="#6fd396" />
                    <rect x="15" y="21" width="4" height="4" rx="0.8" fill="#9ba3af" />
                    <rect x="22" y="22" width="3" height="3" rx="0.6" fill="#6fd396" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--pl-safe)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                    <span>Decoded locally</span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
                    Inspects hidden links or UPI payees before you open.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-md border border-white/[0.12] bg-[var(--pl-subpanel-bg)] px-2.5 py-1 font-semibold text-[var(--pl-text-main)]">
                  Ctrl + V
                </span>
                <span className="rounded-md border border-[#43D17C]/30 bg-[#43D17C]/[0.1] px-2.5 py-1 font-medium text-[var(--pl-safe)]">
                  PNG · JPG · WebP
                </span>
              </div>
            </div>
          }
        />

        {/* Row 2 Left — Narrow (3 cols): UPI Check */}
        <BentoCard
          id="upi"
          spanClass="lg:col-span-3"
          tag="03 · Payment safety"
          title="UPI Check"
          description="Inspect UPI IDs and upi://pay links for KYC refund lures, unknown handles, and pre-filled amounts."
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-1.5 font-mono text-[12px] text-[var(--pl-text-main)] sm:text-[13px]">
                  <IndianRupee
                    className="h-3.5 w-3.5 shrink-0 text-[var(--pl-accent)]"
                    strokeWidth={1.7}
                  />
                  <span className="break-all">sbi-kyc-refund[@]okaxis</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-3 py-2.5">
                <span className="text-xs font-medium text-[#FF8F85]">Pre-filled amount</span>
                <span className="font-mono text-[13px] font-semibold text-[#FF7E73] tabular-nums">
                  ₹4,999
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-[#F5B544]/30 bg-[#F5B544]/[0.1] px-3 py-2 text-xs font-medium text-[#F5B544]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                <span>Impersonation keywords detected</span>
              </div>
            </div>
          }
        />

        {/* Row 2 Right — Wide (5 cols): WhatsApp Fraud (text above preview) */}
        <BentoCard
          id="message"
          spanClass="lg:col-span-5"
          tag="04 · Banking scam shield"
          title="WhatsApp Fraud"
          description="Paste suspicious WhatsApp or SMS bank alerts to catch urgency traps, OTP requests, AnyDesk lures, and .apk files."
          textFirst
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-3 text-left">
              <div className="rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] p-3.5 font-mono text-[13px] leading-[1.55] text-[var(--pl-text-main)]">
                &ldquo;URGENT: HDFC Reward Points worth ₹7,950 expire today. Install{' '}
                <span className="rounded border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.14] px-1.5 py-0.5 text-[#FF7E73]">
                  HDFC_Rewards.apk
                </span>{' '}
                and share OTP now.&rdquo;
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FF7E73]">
                  <MessageSquareWarning className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Malware .apk trap
                </span>
                <span className="rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FF7E73]">
                  OTP phishing
                </span>
                <span className="rounded-md border border-[#F5B544]/35 bg-[#F5B544]/[0.12] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F5B544]">
                  Urgency pressure
                </span>
              </div>
            </div>
          }
        />

        {/* Row 3 Left — Wide (5 cols): Typosquatting & Homograph Detector */}
        <BentoCard
          id="lookalike"
          spanClass="lg:col-span-5"
          tag="05 · IDN & typosquat"
          title="Lookalike Check"
          description="Spot Punycode/IDN homographs like Cyrillic 'а' spoofs and Levenshtein typosquats against HDFC, SBI, Paytm, PhonePe, and IRCTC."
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-3 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2.5">
                <span className="flex items-center gap-2 font-mono text-[13px] text-[var(--pl-text-main)]">
                  <AtSign className="h-4 w-4 shrink-0 text-[var(--pl-accent)]" strokeWidth={1.7} />
                  <span>
                    hdfcb
                    <span className="mx-0.5 rounded border border-[#FF6B5E]/40 bg-[#FF6B5E]/[0.15] px-1 text-[#FF7E73]">
                      а
                    </span>
                    nk[.]com
                  </span>
                </span>
                <span className="rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FF7E73]">
                  U+0430 Cyrillic
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#F5B544]/30 bg-[#F5B544]/[0.09] p-2.5">
                  <p className="font-mono text-[11px] font-medium text-[#F7C66A]">Punycode DNS</p>
                  <p className="mt-1 break-all font-mono text-[12px] font-medium text-[#F5B544]">
                    xn--hdfcbnk-9ve[.]com
                  </p>
                </div>
                <div className="rounded-xl border border-[#43D17C]/30 bg-[#43D17C]/[0.09] p-2.5">
                  <p className="font-mono text-[11px] font-medium text-[#7FE8A8]">Closest brand</p>
                  <p className="mt-1 font-mono text-[12px] font-medium text-[var(--pl-safe)]">
                    HDFC Bank · dist 0
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2 text-xs text-[var(--pl-text-body)]">
                <span>16 Indian banks &amp; portals</span>
                <span className="font-mono text-[11px] font-semibold text-[var(--pl-accent)]">
                  Levenshtein + IDN
                </span>
              </div>
            </div>
          }
        />

        {/* Row 3 Right — Narrow (3 cols): Redirect Chain Tracer */}
        <BentoCard
          id="redirect"
          spanClass="lg:col-span-3"
          tag="06 · Hop tracer"
          title="Redirect Tracer"
          description="Expand shorteners like bit.ly and t.co server-side to inspect every hop without touching the link."
          onSelect={onSelectTool}
          preview={
            <div className="flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F5B544]/35 bg-[#F5B544]/[0.11] px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-1.5 font-mono text-[13px] font-medium text-[#F5B544]">
                  <Route className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                  <span className="truncate">bit[.]ly/kyc-alert</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-[#F5B544] tabular-nums">
                  301
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3 py-2.5">
                <span className="truncate font-mono text-[13px] text-[var(--pl-text-body)]">
                  track[.]bounce[.]xyz
                </span>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--pl-text-body)] tabular-nums">
                  302
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#43D17C]/35 bg-[#43D17C]/[0.11] px-3 py-2.5">
                <span className="truncate font-mono text-[13px] font-medium text-[var(--pl-safe)]">
                  Final host revealed
                </span>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--pl-safe)] tabular-nums">
                  200
                </span>
              </div>
            </div>
          }
        />
      </div>
    </section>
  );
}
