'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FileWarning,
  Link2,
  MessageSquareWarning,
  QrCode,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Reveal } from '@/components/reveal';
import type { ScannerToolId } from '@/components/scanner-bento';

type ThreatSeverity = 'high' | 'medium';

type ThreatAction =
  | { kind: 'tool'; tool: ScannerToolId; label: string }
  | { kind: 'route'; href: string; label: string };

type CardLayoutVariant = 'wide-url' | 'compact-qr' | 'compact-upi' | 'wide-chat' | 'medium-email' | 'medium-apk';

export interface ThreatCardItem {
  id: string;
  code: string;
  category: string;
  title: string;
  severity: ThreatSeverity;
  howItWorks: string;
  redFlags: [string, string, string];
  exampleLabel: string;
  exampleText: string;
  exampleNote: string;
  action: ThreatAction;
  icon: LucideIcon;
  layout: CardLayoutVariant;
}

/**
 * Edit any of the 6 threat cards below to update titles, descriptions,
 * red flags, defanged examples, severity, or button text.
 * Keep all example URLs/addresses defanged (hxxps://, [.], [@]) so they stay non-clickable.
 */
export const THREAT_CARDS: ThreatCardItem[] = [
  {
    id: 'phishing-links',
    code: '01',
    category: 'Link Threat',
    title: 'Phishing Links',
    severity: 'high',
    howItWorks: 'Fake bank, KYC, delivery or reward pages steal passwords and OTPs.',
    redFlags: ['Unofficial domain', 'Urgency', 'Login or OTP request'],
    exampleLabel: 'Defanged URL sample',
    exampleText: 'hxxps://sbi-kyc-update[.]xyz/login',
    exampleNote: 'Real domain is sbi-kyc-update[.]xyz, not the official bank site.',
    action: { kind: 'tool', tool: 'url', label: 'Check a link' },
    icon: Link2,
    layout: 'wide-url',
  },
  {
    id: 'qr-code-scams',
    code: '02',
    category: 'QR Threat',
    title: 'QR Code Scams (Quishing)',
    severity: 'high',
    howItWorks: 'A QR code hides a fake payment request or phishing website.',
    redFlags: ['"Scan to receive money"', 'Unknown payee', 'Pre-filled amount'],
    exampleLabel: 'Decoded QR payload',
    exampleText: 'upi://pay?pa=refund-desk[@]ybl&am=4999',
    exampleNote: 'Scanning to "receive" money is always a trap.',
    action: { kind: 'tool', tool: 'qr', label: 'Check a QR' },
    icon: QrCode,
    layout: 'compact-qr',
  },
  {
    id: 'upi-fraud',
    code: '03',
    category: 'Payment Threat',
    title: 'UPI Fraud',
    severity: 'high',
    howItWorks:
      'Scammers use lookalike UPI IDs and impersonation words like KYC, refund, support or reward.',
    redFlags: ['Pre-filled amount', 'Pressure to pay quickly', 'Bank or govt impersonation'],
    exampleLabel: 'Suspicious VPA sample',
    exampleText: 'kyc-refund-support[@]okaxis · ₹9,999',
    exampleNote: 'Receiving a refund never requires entering your UPI PIN.',
    action: { kind: 'tool', tool: 'upi', label: 'Check a UPI ID' },
    icon: Wallet,
    layout: 'compact-upi',
  },
  {
    id: 'whatsapp-sms-scams',
    code: '04',
    category: 'Messaging Threat',
    title: 'WhatsApp and SMS Scams',
    severity: 'high',
    howItWorks:
      'Urgent messages push victims to share OTPs, install AnyDesk/remote-access apps, or download .apk files.',
    redFlags: ['Account-block threats', 'OTP requests', '.apk attachments & unknown numbers'],
    exampleLabel: 'Defanged chat lure',
    exampleText:
      'Dear customer, your KYC expires in 2 hrs. Install HDFC_KYC.apk or tap hxxps://hdfc-verify[.]in[.]net',
    exampleNote: 'Banks never threaten instant block over WhatsApp or send .apk installers.',
    action: { kind: 'tool', tool: 'message', label: 'Check a message' },
    icon: MessageSquareWarning,
    layout: 'wide-chat',
  },
  {
    id: 'fake-job-offers',
    code: '05',
    category: 'Career Threat',
    title: 'Fake Job and Internship Offers',
    severity: 'medium',
    howItWorks:
      'Fake recruiters ask students for registration, training or security-deposit fees.',
    redFlags: ['Gmail or Yahoo sender', 'Fee before joining', 'Unrealistic stipend & urgent payment'],
    exampleLabel: 'Defanged email header',
    exampleText: 'From: hr-campus-hiring[@]gmail[.]com · Deposit ₹1,499 within 1 hr',
    exampleNote: 'Legitimate employers never charge students a fee to join or interview.',
    action: { kind: 'route', href: '/quiz', label: 'Spot the red flags' },
    icon: BriefcaseBusiness,
    layout: 'medium-email',
  },
  {
    id: 'malicious-apk-apps',
    code: '06',
    category: 'Malware Threat',
    title: 'Malicious APK and Remote-Access Apps',
    severity: 'high',
    howItWorks:
      'Victims are told to install an app for KYC, refunds, rewards or customer support, giving attackers control or access.',
    redFlags: ['APK sent on WhatsApp', 'Screen-sharing request', 'Accessibility & OTP permission'],
    exampleLabel: 'Suspicious file sample',
    exampleText: 'eChallan_Support_Update.apk · Requests SMS & Accessibility access',
    exampleNote: 'Install apps only from Google Play or the App Store — never from chat files.',
    action: { kind: 'route', href: '/quiz', label: 'Learn the warning signs' },
    icon: FileWarning,
    layout: 'medium-apk',
  },
];

const SEVERITY_STYLES: Record<
  ThreatSeverity,
  { label: string; dot: string; badge: string }
> = {
  high: {
    label: 'High',
    dot: 'bg-[#f07570]',
    badge: 'border-[#4f2224] bg-[#261213] text-[#f07570]',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-[#eab85c]',
    badge: 'border-[#5c4518] bg-[#2a2110] text-[#eab85c]',
  },
};

const LAYOUT_COL_SPAN: Record<CardLayoutVariant, string> = {
  'wide-url': 'lg:col-span-7',
  'compact-qr': 'lg:col-span-5',
  'compact-upi': 'lg:col-span-5',
  'wide-chat': 'lg:col-span-7',
  'medium-email': 'lg:col-span-6',
  'medium-apk': 'lg:col-span-6',
};

interface ThreatLandscapeProps {
  onSelectTool: (tool: ScannerToolId) => void;
}

export function ThreatLandscape({ onSelectTool }: ThreatLandscapeProps) {
  return (
    <section
      id="threats"
      aria-labelledby="threats-heading"
      className="mx-auto max-w-6xl scroll-mt-20 border-x border-t border-[#30363d]/60 px-6 py-20 sm:px-8 sm:py-28"
    >
      {/* Editorial Top Bar — inspired by Orbit chapter header chrome */}
      <div className="flex items-center justify-between gap-4 border-b border-[#30363d]/60 pb-4 font-mono text-xs text-[#9ba3af]">
        <span className="inline-flex items-center gap-2 text-[#6fd396]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#6fd396]" aria-hidden="true" />
          Threat Landscape
        </span>
        <span className="tabular-nums text-[#646d7a]">02 · 06 Threat Files</span>
      </div>

      {/* Editorial Heading Row — wide headline left, bottom-aligned supporting copy right */}
      <Reveal className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
        <h2
          id="threats-heading"
          className="text-balance max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#f3f5f7] sm:text-4xl lg:text-5xl"
        >
          Know the scams before they reach you.
        </h2>
        <p className="max-w-sm text-sm leading-6 text-[#9ba3af] lg:pb-1">
          The most common ways attackers try to steal money, OTPs and accounts in India, and the
          warning signs to spot in seconds.
        </p>
      </Reveal>

      {/* Editorial Threat Dossier Grid: 7/5 -> 5/7 -> 6/6 on desktop, 2-col tablet, 1-col mobile */}
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:mt-16 lg:grid-cols-12">
        {THREAT_CARDS.map((card, index) => {
          const Icon = card.icon;
          const severity = SEVERITY_STYLES[card.severity];
          const isWide = card.layout === 'wide-url' || card.layout === 'wide-chat';

          return (
            <Reveal
              key={card.id}
              delay={index * 55}
              className={LAYOUT_COL_SPAN[card.layout]}
            >
              <article className="group flex h-full flex-col justify-between rounded-2xl border border-[#30363d] bg-[#161b22] p-5 transition-[border-color,background-color,transform] duration-200 hover:border-white/25 hover:bg-[#192029] motion-safe:hover:-translate-y-0.5 sm:p-6">
                <div>
                  {/* Card Top Meta Row: Category/Number + Severity Pill (dot + text) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#30363d] bg-[#0d1117] text-[#9ba3af] transition-colors group-hover:border-[#224732] group-hover:text-[#6fd396]">
                        <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs text-[#9ba3af] tabular-nums">
                        {card.code} · {card.category}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${severity.badge}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${severity.dot}`}
                        aria-hidden="true"
                      />
                      {severity.label} risk
                    </span>
                  </div>

                  {/* Title & How It Works */}
                  <h3 className="mt-5 text-xl font-semibold leading-snug tracking-[-0.025em] text-[#f3f5f7]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#9ba3af]">{card.howItWorks}</p>

                  {/* Varied Internal Evidence Layout: side-by-side on wide cards (lg), stacked on compact/medium */}
                  <div
                    className={`mt-5 grid gap-4 ${
                      isWide ? 'lg:grid-cols-[1fr_1.08fr] lg:items-stretch' : 'grid-cols-1'
                    }`}
                  >
                    {/* Red Flags List */}
                    <div className="rounded-xl border border-[#30363d]/80 bg-[#0d1117]/70 p-3.5">
                      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#646d7a]">
                        Red flags
                      </p>
                      <ul className="mt-2.5 space-y-2">
                        {card.redFlags.map((flag) => (
                          <li
                            key={flag}
                            className="flex items-start gap-2 text-xs leading-5 text-[#d8dee6]"
                          >
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${severity.dot}`}
                              aria-hidden="true"
                            />
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Defanged Fictional Evidence Panel (strictly non-clickable) */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#30363d] bg-[#0d1117] p-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono text-[11px] text-[#646d7a]">
                            {card.exampleLabel}
                          </p>
                          <span className="rounded border border-[#30363d] bg-[#161b22] px-1.5 py-0.5 font-mono text-[10px] text-[#9ba3af]">
                            Defanged
                          </span>
                        </div>
                        <p className="mt-2.5 break-all rounded-lg border border-[#30363d]/70 bg-[#161b22]/80 px-2.5 py-2 font-mono text-xs leading-5 text-[#f3f5f7]">
                          {card.exampleText}
                        </p>
                      </div>
                      <p className="mt-2.5 text-[11px] leading-4 text-[#9ba3af]">
                        {card.exampleNote}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Footer CTA — real button or Next.js Link with clear focus ring */}
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#30363d]/70 pt-4">
                  <span className="font-mono text-[11px] text-[#646d7a]">
                    {card.action.kind === 'tool' ? 'Runs locally in browser' : 'Interactive practice'}
                  </span>

                  {(() => {
                    const action = card.action;
                    if (action.kind === 'tool') {
                      const toolId = action.tool;
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectTool(toolId)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#30363d] bg-[#0d1117] px-3.5 text-xs font-medium text-[#f3f5f7] transition-colors hover:border-[#6fd396]/60 hover:bg-[#102419] hover:text-[#6fd396] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161b22]"
                        >
                          {action.label}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            strokeWidth={1.7}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    }
                    return (
                      <Link
                        href={action.href}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#30363d] bg-[#0d1117] px-3.5 text-xs font-medium text-[#f3f5f7] transition-colors hover:border-[#6fd396]/60 hover:bg-[#102419] hover:text-[#6fd396] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161b22]"
                      >
                        {action.label}
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })()}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
