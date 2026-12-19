'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  IndianRupee,
  Link2,
  MessageCircleWarning,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { CyberEye } from '@/components/cyber-eye';

interface HeroSectionProps {
  protectedMode: boolean;
  inspectionSuiteId?: string;
}

interface ScamCard {
  id: string;
  channel: string;
  message: string;
  alertTag: string;
  safeTag: string;
  icon: typeof MessageCircleWarning;
  desktopPos: string;
  depthX: number;
  depthY: number;
  baseRotate: number;
}

// Existing PhishLens scam message cards (all links defanged and non-clickable)
const SCAM_CARDS: ScamCard[] = [
  {
    id: 'whatsapp-kyc',
    channel: 'WhatsApp · 2m ago',
    message: 'SBI YONO KYC expires in 2 hrs. Tap to update now',
    alertTag: 'Urgency trap',
    safeTag: 'Blocked',
    icon: MessageCircleWarning,
    desktopPos: 'left-0 top-10 xl:left-4',
    depthX: 12,
    depthY: 9,
    baseRotate: -1.6,
  },
  {
    id: 'upi-qr',
    channel: 'UPI QR · Payload',
    message: '₹4,999 pre-filled collect request hidden in QR',
    alertTag: 'Amount alert',
    safeTag: 'Shielded',
    icon: IndianRupee,
    desktopPos: 'left-2 bottom-12 xl:left-8',
    depthX: 10,
    depthY: 8,
    baseRotate: 1.2,
  },
  {
    id: 'url-spoof',
    channel: 'URL X-Ray · Spoof',
    message: 'Subdomain says paypal — true host is verify[.]xyz',
    alertTag: 'Impersonation',
    safeTag: 'Intercepted',
    icon: Link2,
    desktopPos: 'right-0 top-14 xl:right-4',
    depthX: 12,
    depthY: 9,
    baseRotate: 1.5,
  },
  {
    id: 'apk-scam',
    channel: 'SMS · Attachment',
    message: 'HDFC_Rewards_Update.apk detected in message',
    alertTag: 'Malware risk',
    safeTag: 'Quarantined',
    icon: Smartphone,
    desktopPos: 'right-2 bottom-10 xl:right-8',
    depthX: 10,
    depthY: 8,
    baseRotate: -1.4,
  },
];

// Scroll math helpers (from PhoneHero choreography)
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

// Tunable cursor + scroll animation constants
const MAX_PUPIL_X = 22; // px left/right inside the eye
const MAX_PUPIL_Y = 9; // px up/down inside the eye
const MAX_PHONE_SHIFT_X = 12; // px phone follows cursor left/right
const MAX_PHONE_SHIFT_Y = 8; // px phone follows cursor up/down
const MAX_PHONE_TILT_X = 4.0; // deg vertical 3D cursor tilt
const MAX_PHONE_TILT_Y = 4.8; // deg horizontal 3D cursor tilt
const CURSOR_SMOOTHING = 0.11;
const SCROLL_SMOOTHING = 0.16;

function formatLiveTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function HeroSection({ protectedMode, inspectionSuiteId = 'tools' }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const screenViewportRef = useRef<HTMLDivElement>(null);
  const screenScrollRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [liveTime, setLiveTime] = useState<string>('--:--');

  const handleGoToInspectionSuite = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const section = document.getElementById(inspectionSuiteId);
    if (!section) return;
    event.preventDefault();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });

    const nextHash = `#${inspectionSuiteId}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }

    const heading = document.getElementById(`${inspectionSuiteId}-heading`) ?? section;
    heading.focus({ preventScroll: true });
  };

  // Real-time ticking clock on the left of the phone status bar
  useEffect(() => {
    const updateClock = () => setLiveTime(formatLiveTime(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Combined scroll-driven phone choreography + live cursor-following animation in one rAF loop
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      if (pupilRef.current) pupilRef.current.style.transform = 'translate(0px, 0px)';
      if (phoneRef.current) phoneRef.current.style.transform = 'none';
      if (screenScrollRef.current) screenScrollRef.current.style.transform = 'translateY(0px)';
      if (copyRef.current) {
        copyRef.current.style.opacity = '1';
        copyRef.current.style.transform = 'none';
        copyRef.current.style.pointerEvents = 'auto';
      }
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = '1';
        el.style.transform = `rotate(${SCAM_CARDS[i].baseRotate}deg)`;
      });
      return;
    }

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let targetScroll = 0;
    let currentScroll = 0;
    let lastInteraction = 0;

    const updateScrollTarget = () => {
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight);
      targetScroll = clamp(-rect.top / total, 0, 1);
    };

    const updateTargetFromPoint = (clientX: number, clientY: number) => {
      if (protectedMode) {
        target.x = 0;
        target.y = 0;
        return;
      }
      const refW = window.innerWidth || 1;
      const refH = window.innerHeight || 1;
      const centerX = refW / 2;
      const centerY = refH / 2;

      target.x = clamp((clientX - centerX) / (refW * 0.5), -1, 1);
      target.y = clamp((clientY - centerY) / (refH * 0.5), -1, 1);
      lastInteraction = performance.now();
    };

    const onMouseMove = (e: MouseEvent) => updateTargetFromPoint(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) updateTargetFromPoint(touch.clientX, touch.clientY);
    };
    const onMouseLeave = () => {
      target.x = 0;
      target.y = 0;
    };

    updateScrollTarget();
    currentScroll = targetScroll;

    let frameId = 0;
    const tick = (now: number) => {
      if (protectedMode) {
        target.x = 0;
        target.y = 0;
      } else if (now - lastInteraction > 2600) {
        // Gentle autonomous look-around on mobile or idle cursor
        const t = now * 0.001;
        target.x = Math.sin(t * 0.7) * 0.52;
        target.y = Math.cos(t * 0.48) * 0.32;
      }

      current.x += (target.x - current.x) * CURSOR_SMOOTHING;
      current.y += (target.y - current.y) * CURSOR_SMOOTHING;
      currentScroll += (targetScroll - currentScroll) * SCROLL_SMOOTHING;

      const p = currentScroll;

      // 1. Move eye pupil smoothly inside eye bounds (synced with cursor)
      if (pupilRef.current) {
        const px = (current.x * MAX_PUPIL_X).toFixed(2);
        const py = (current.y * MAX_PUPIL_Y).toFixed(2);
        pupilRef.current.style.transform = `translate(${px}px, ${py}px)`;
      }

      // 2. Hero headline + CTA copy fades and glides up as you scroll into the phone
      const copyProgress = seg(p, 0, 0.28);
      if (copyRef.current) {
        copyRef.current.style.opacity = (1 - copyProgress).toFixed(3);
        copyRef.current.style.transform = `translate3d(0, ${(-copyProgress * 44).toFixed(2)}px, 0)`;
        copyRef.current.style.pointerEvents = copyProgress > 0.75 ? 'none' : 'auto';
      }

      // 3. Phone: rises, un-tilts (rotateX + rotateZ), scales to 1.0, AND stays synced with cursor tilt
      const isCompact = window.innerWidth < 1024;
      const land = easeOutCubic(seg(p, 0, 0.5));
      const scrollRotX = (isCompact ? 24 : 42) * (1 - land);
      const scrollRotZ = (isCompact ? -4 : -9) * (1 - land);
      const scrollScale = (isCompact ? 0.88 : 0.78) + (isCompact ? 0.12 : 0.22) * land;
      const scrollYOffsetPct = (isCompact ? 2 : 14) * (1 - land);

      if (phoneRef.current) {
        const sx = (current.x * MAX_PHONE_SHIFT_X).toFixed(2);
        const sy = (current.y * MAX_PHONE_SHIFT_Y).toFixed(2);
        const rx = (scrollRotX - current.y * MAX_PHONE_TILT_X).toFixed(2);
        const ry = (current.x * MAX_PHONE_TILT_Y).toFixed(2);
        const rz = scrollRotZ.toFixed(2);
        phoneRef.current.style.transform = `translateY(${scrollYOffsetPct.toFixed(2)}%) perspective(1400px) translate3d(${sx}px, ${sy}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scrollScale.toFixed(4)})`;
      }

      // 4. Inner phone screen scrolls smoothly from Cyber Eye -> live PhishLens scan cards
      const screenProgress = easeOutCubic(seg(p, 0.34, 0.94));
      if (screenScrollRef.current && screenViewportRef.current) {
        const maxScrollPx = Math.max(
          0,
          screenScrollRef.current.scrollHeight - screenViewportRef.current.clientHeight,
        );
        screenScrollRef.current.style.transform = `translate3d(0, ${(-screenProgress * maxScrollPx).toFixed(2)}px, 0)`;
      }

      // 5. Floating scam cards fade & scale in sequentially as the phone lands + follow cursor in sync
      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const card = SCAM_CARDS[idx];
        const t = easeOutCubic(seg(p, 0.46 + idx * 0.08, 0.68 + idx * 0.08));
        const tx = (current.x * card.depthX).toFixed(2);
        const ty = (current.y * card.depthY + (1 - t) * 24).toFixed(2);
        const rot = (card.baseRotate + current.x * 1.1).toFixed(2);
        const sc = (0.9 + 0.1 * t).toFixed(4);
        el.style.opacity = t.toFixed(3);
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
      });

      frameId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', updateScrollTarget, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('resize', updateScrollTarget);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.cancelAnimationFrame(frameId);
    };
  }, [protectedMode]);

  return (
    <section
      id="scanner"
      ref={heroRef}
      aria-label="PhishLens hero and interactive app preview"
      className="relative mx-auto max-w-6xl scroll-mt-16 px-6 pb-12 sm:px-8 sm:pb-16"
    >
      {/* Tall Scroll Track (240vh desktop / 190vh mobile; collapses automatically under reduced motion) */}
      <div className="relative min-h-[190vh] motion-reduce:min-h-0 lg:min-h-[240vh]">
        {/* Sticky Full-Viewport Stage */}
        <div className="sticky top-16 flex min-h-[calc(100vh-4rem)] flex-col items-center justify-start overflow-hidden pb-6 pt-5 motion-reduce:relative motion-reduce:top-0 motion-reduce:min-h-0 motion-reduce:py-10 lg:justify-center lg:py-8">
          {/* Top Hero Header — Large Bold Headline, Supporting Copy & CTAs (fades up on scroll) */}
          <div
            ref={copyRef}
            className="relative z-20 mx-auto flex max-w-3xl flex-col items-center text-center will-change-transform"
          >
            <p className="animate-page-in mb-3 flex items-center gap-2 font-mono text-xs font-medium text-[#9ba3af]">
              <span className="h-px w-5 bg-[#30363d]" />
              PhishLens
              <span className="h-px w-5 bg-[#30363d]" />
            </p>

            <h1 className="animate-page-in text-balance text-[clamp(2.5rem,6.5vw,4.75rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-[#f3f5f7] [animation-delay:60ms]">
              Meet PhishLens
            </h1>

            <p className="animate-page-in mt-4 max-w-xl text-sm leading-6 text-[#9ba3af] [animation-delay:110ms] sm:text-base sm:leading-7">
              Check suspicious links, QR codes, UPI IDs and WhatsApp messages before you click or
              pay. QR, UPI, lookalike and message checks run locally; link and redirect checks
              inspect addresses without opening the page.
            </p>

            <div className="animate-page-in mt-6 flex flex-wrap items-center justify-center gap-3 [animation-delay:150ms]">
              <a
                href={`#${inspectionSuiteId}`}
                onClick={handleGoToInspectionSuite}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#f3f5f7] px-6 text-sm font-semibold text-[#000000] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a]"
              >
                <ScanLine className="h-4 w-4" strokeWidth={1.7} />
                Scan a Link
              </a>

              <Link
                href="/quiz"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#30363d] bg-[#161b22] px-5 text-sm font-medium text-[#f3f5f7] transition-colors hover:border-white/30 hover:bg-[#1c232d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a]"
              >
                Spot the Scam Quiz
                <ArrowRight className="h-4 w-4 text-[#9ba3af]" strokeWidth={1.6} />
              </Link>
            </div>
          </div>

          {/* Center Stage: Space Black Phone Mockup + Floating Scam Message Cards */}
          <div className="relative mx-auto mt-3 flex w-full max-w-5xl flex-col items-center justify-center sm:mt-6">
            {/* Desktop Floating Scam Message Cards framing the phone (reveal sequentially on scroll + follow cursor) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden lg:block"
            >
              {SCAM_CARDS.map((card, index) => {
                const Icon = protectedMode ? ShieldCheck : card.icon;
                return (
                  <div
                    key={card.id}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    style={{ opacity: 0, transform: `rotate(${card.baseRotate}deg)` }}
                    className={`absolute w-60 rounded-xl border bg-[#161b22]/95 p-4 text-left transition-colors duration-300 will-change-transform motion-reduce:!opacity-100 ${card.desktopPos} ${
                      protectedMode ? 'border-[#224732]' : 'border-[#30363d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-[#9ba3af]">
                        <Icon
                          strokeWidth={1.6}
                          className={`h-3.5 w-3.5 shrink-0 transition-colors duration-300 ${
                            protectedMode ? 'text-[#6fd396]' : 'text-[#f07570]'
                          }`}
                        />
                        {card.channel}
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors duration-300 ${
                          protectedMode
                            ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                            : 'border-[#4f2224] bg-[#261213] text-[#f07570]'
                        }`}
                      >
                        {protectedMode ? card.safeTag : card.alertTag}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[11px] leading-4 text-[#d8dee6] tabular-nums">
                      {card.message}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Layer 1: Pure CSS Space Black iPhone Frame */}
            <div
              ref={phoneRef}
              className="relative z-10 w-[282px] max-w-full origin-[50%_60%] select-none will-change-transform sm:w-[300px]"
            >
              {/* Hardware side buttons */}
              <span
                aria-hidden="true"
                className="absolute -left-[2.5px] top-[104px] h-7 w-[2.5px] rounded-l-sm bg-[#3a414b]"
              />
              <span
                aria-hidden="true"
                className="absolute -left-[2.5px] top-[148px] h-11 w-[2.5px] rounded-l-sm bg-[#3a414b]"
              />
              <span
                aria-hidden="true"
                className="absolute -left-[2.5px] top-[202px] h-11 w-[2.5px] rounded-l-sm bg-[#3a414b]"
              />
              <span
                aria-hidden="true"
                className="absolute -right-[2.5px] top-[168px] h-16 w-[2.5px] rounded-r-sm bg-[#3a414b]"
              />

              {/* Metallic Space Black outer rim */}
              <div className="relative rounded-[54px] bg-gradient-to-b from-[#4f5763] via-[#252a32] to-[#3c434d] p-[2px] shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
                {/* Inner black bezel */}
                <div className="rounded-[52px] bg-[#060709] p-[10px]">
                  {/* Clipped iPhone Screen */}
                  <div className="relative flex h-[520px] w-full flex-col overflow-hidden rounded-[42px] border border-white/[0.06] bg-[#000000] px-3.5 pb-3 pt-3.5 sm:h-[556px]">
                    {/* Subtle glass reflection */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-white/[0.04] to-transparent"
                    />

                    {/* Pinned Top Status Bar: Live Ticking Time (Left), Dynamic Island (Center), Signal & Battery (Right) */}
                    <div className="relative z-20 flex shrink-0 items-center justify-between px-2 pb-2">
                      <span
                        className="font-mono text-[11px] font-semibold tracking-tight text-[#f3f5f7] tabular-nums"
                        aria-label="Current local time"
                      >
                        {liveTime}
                      </span>

                      {/* Dynamic Island cutout */}
                      <div
                        aria-hidden="true"
                        className="flex h-[24px] w-[86px] items-center justify-end rounded-full bg-[#090b0f] px-2.5 ring-1 ring-white/[0.06]"
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-[#131a26] ring-1 ring-[#223047]" />
                      </div>

                      {/* Cellular signal bars + Wi-Fi + Battery icon */}
                      <div className="flex items-center gap-1.5 text-[#f3f5f7]" aria-hidden="true">
                        <div className="flex items-end gap-[1.5px]">
                          <span className="h-1.5 w-[2px] rounded-full bg-current" />
                          <span className="h-2 w-[2px] rounded-full bg-current" />
                          <span className="h-2.5 w-[2px] rounded-full bg-current" />
                          <span className="h-3 w-[2px] rounded-full bg-current" />
                        </div>
                        <Wifi className="h-3 w-3" strokeWidth={2} />
                        <div className="flex items-center">
                          <div className="flex h-[10px] w-[18px] items-center rounded-[3px] border border-white/60 p-[1.5px]">
                            <span className="h-full w-full rounded-[1px] bg-[#6fd396]" />
                          </div>
                          <span className="ml-[1px] h-1 w-[1.5px] rounded-r-sm bg-white/60" />
                        </div>
                      </div>
                    </div>

                    {/* Layer 2: Scrollable Inner Screen Viewport */}
                    <div ref={screenViewportRef} className="relative flex-1 overflow-hidden">
                      <div ref={screenScrollRef} className="will-change-transform">
                        {/* Screen Frame 1: Balanced Heading + Live Cursor-Tracking CyberEye */}
                        <div className="flex min-h-[430px] flex-col items-center justify-center px-1 text-center sm:min-h-[464px]">
                          <p className="text-[clamp(1.2rem,4.8vw,1.45rem)] font-semibold leading-[1.14] tracking-[-0.03em] text-[#f3f5f7]">
                            <span className="block">Know what&apos;s</span>
                            <span className="block whitespace-nowrap">behind the link</span>
                          </p>
                          <p className="mt-2 font-mono text-[clamp(0.64rem,2.4vw,0.7rem)] leading-[1.45] text-[#6fd396]">
                            <span className="block">Safe by default,</span>
                            <span className="block whitespace-nowrap">verified before you click</span>
                          </p>

                          <div className="mt-4 w-full overflow-hidden">
                            <CyberEye
                              protectedMode={protectedMode}
                              pupilRef={pupilRef}
                              className="!w-full"
                            />
                          </div>

                          <p className="mt-3 font-mono text-[10px] text-[#646d7a]">
                            Scroll to preview live checks ↓
                          </p>
                        </div>

                        {/* Screen Frame 2: Scroll-Driven Live PhishLens Scan Feed (PhishLens Dark Theme + Defanged) */}
                        <div className="space-y-2.5 pb-4 pt-2 text-left">
                          <div className="flex items-center justify-between px-1">
                            <span className="font-mono text-[11px] font-semibold text-[#6fd396]">
                              PhishLens · Live Checks
                            </span>
                            <span className="font-mono text-[10px] text-[#646d7a]">Defanged</span>
                          </div>

                          <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3">
                            <p className="font-mono text-[10px] text-[#6fd396]">URL X-Ray</p>
                            <p className="mt-1 break-all rounded-md border border-[#30363d]/80 bg-[#0d1117] px-2 py-1.5 font-mono text-[10px] leading-4 text-[#d8dee6]">
                              hxxps://sbi[.]co[.]in[.]account-verify[.]top/login
                            </p>
                            <span className="mt-2 inline-block rounded-md border border-[#4f2224] bg-[#261213] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f07570]">
                              Risk 92 / 100
                            </span>
                            <ul className="mt-2 list-disc space-y-1 pl-4 text-[10px] leading-4 text-[#9ba3af]">
                              <li>Real root domain: account-verify[.]top</li>
                              <li>Brand name used as subdomain</li>
                              <li>Domain registered 3 days ago</li>
                            </ul>
                          </div>

                          <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3">
                            <p className="font-mono text-[10px] text-[#6fd396]">UPI Check</p>
                            <p className="mt-1 break-all rounded-md border border-[#30363d]/80 bg-[#0d1117] px-2 py-1.5 font-mono text-[10px] leading-4 text-[#d8dee6]">
                              sbi-kyc-refund[@]okaxis
                            </p>
                            <span className="mt-2 inline-block rounded-md border border-[#5c4518] bg-[#2a2110] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#eab85c]">
                              Pre-filled amount ₹4,999
                            </span>
                            <ul className="mt-2 list-disc space-y-1 pl-4 text-[10px] leading-4 text-[#9ba3af]">
                              <li>Impersonation keywords detected</li>
                              <li>Collect request: you would PAY</li>
                            </ul>
                          </div>

                          <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3">
                            <p className="font-mono text-[10px] text-[#6fd396]">WhatsApp Fraud</p>
                            <p className="mt-1 rounded-md border border-[#30363d]/80 bg-[#0d1117] px-2 py-1.5 font-mono text-[10px] leading-4 text-[#d8dee6]">
                              &ldquo;URGENT: Install HDFC_Rewards.apk and share OTP now.&rdquo;
                            </p>
                            <span className="mt-2 inline-block rounded-md border border-[#4f2224] bg-[#261213] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f07570]">
                              3 red flags
                            </span>
                            <ul className="mt-2 list-disc space-y-1 pl-4 text-[10px] leading-4 text-[#9ba3af]">
                              <li>Malware .apk</li>
                              <li>OTP request</li>
                              <li>Urgency pressure</li>
                            </ul>
                          </div>

                          <div className="rounded-xl border border-[#224732] bg-[#102419] p-3">
                            <p className="font-mono text-[10px] text-[#6fd396]">Result</p>
                            <p className="mt-1 text-[11px] font-semibold leading-4 text-[#f3f5f7]">
                              Do not click. Report at 1930 or cybercrime[.]gov[.]in
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pinned bottom iOS home bar */}
                    <div className="relative z-20 flex shrink-0 justify-center pt-2">
                      <span className="h-1 w-28 rounded-full bg-white/25" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Stacked Scam Cards (shown cleanly below sticky track on smaller screens — zero overlap) */}
      <div className="mx-auto mt-6 grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {SCAM_CARDS.slice(0, 2).map((card) => {
          const Icon = protectedMode ? ShieldCheck : card.icon;
          return (
            <div
              key={card.id}
              className={`rounded-xl border bg-[#161b22] p-3.5 text-left ${
                protectedMode ? 'border-[#224732]' : 'border-[#30363d]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#9ba3af]">
                  <Icon
                    strokeWidth={1.6}
                    className={`h-3.5 w-3.5 shrink-0 ${
                      protectedMode ? 'text-[#6fd396]' : 'text-[#f07570]'
                    }`}
                  />
                  {card.channel}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                    protectedMode
                      ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                      : 'border-[#4f2224] bg-[#261213] text-[#f07570]'
                  }`}
                >
                  {protectedMode ? card.safeTag : card.alertTag}
                </span>
              </div>
              <p className="mt-2 font-mono text-[11px] leading-4 text-[#d8dee6]">
                {card.message}
              </p>
            </div>
          );
        })}
      </div>

      {/* Simple Honest Strip Below the Hero */}
      <div className="mx-auto mt-10 max-w-4xl border-y border-[#30363d]/70 py-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-mono text-xs tracking-tight text-[#9ba3af]">
          <span className="whitespace-nowrap text-[#f3f5f7]">QR · UPI · Message checks on-device</span>
          <span className="hidden text-[#30363d] sm:inline" aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Link &amp; redirect checks without opening the destination</span>
        </div>
      </div>
    </section>
  );
}
