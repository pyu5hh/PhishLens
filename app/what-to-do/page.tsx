'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  Copy,
  KeyRound,
  Link2,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

type ScenarioId = 'link' | 'upi' | 'apk' | 'password';

interface ActionStep {
  id: string;
  timing: string;
  title: string;
  detail: string;
}

interface Scenario {
  id: ScenarioId;
  label: string;
  shortDesc: string;
  icon: typeof Link2;
  summary: string;
  steps: ActionStep[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'link',
    label: 'Clicked a bad link',
    shortDesc: 'Opened a suspicious URL or QR destination',
    icon: Link2,
    summary: 'Simply opening a link rarely compromises an updated phone or browser on its own — act quickly to make sure nothing was downloaded or submitted.',
    steps: [
      {
        id: 'link-1',
        timing: 'First 2 mins',
        title: 'Close the tab without tapping anything else',
        detail: 'Do not click "Cancel", "Verify", or "Allow notifications" pop-ups inside the page. Close the entire browser tab immediately.',
      },
      {
        id: 'link-2',
        timing: 'First 2 mins',
        title: 'Check your Downloads folder',
        detail: 'Verify that no file (.apk, .zip, .exe, or .pdf) was automatically downloaded. Delete any unfamiliar file without opening it.',
      },
      {
        id: 'link-3',
        timing: 'Next',
        title: 'Clear browser site data & permissions',
        detail: 'Remove site cookies, cache, and any notification permissions granted to that domain in your browser settings.',
      },
      {
        id: 'link-4',
        timing: 'If you typed info',
        title: 'Lock down any account or card you entered',
        detail: 'If you typed a password, OTP, or card number, switch to the "UPI / OTP fraud" or "Entered a password" tab right away.',
      },
    ],
  },
  {
    id: 'upi',
    label: 'UPI / OTP fraud',
    shortDesc: 'Approved a payment, collect request, or shared an OTP',
    icon: Wallet,
    summary: 'The first 1–2 hours ("Golden Hour") are critical for freezing stolen funds before they move across mule accounts.',
    steps: [
      {
        id: 'upi-1',
        timing: 'Immediate',
        title: 'Call National Cyber Crime Helpline 1930',
        detail: 'Dial 1930 immediately (India, 24×7) to place a lien on the fraudster\'s receiving account before the money is withdrawn.',
      },
      {
        id: 'upi-2',
        timing: 'First 5 mins',
        title: 'Freeze UPI, cards, and net banking via your bank',
        detail: 'Open your official bank app or call the bank\'s 24×7 toll-free number on the back of your card to block UPI and debit/credit cards.',
      },
      {
        id: 'upi-3',
        timing: 'First 15 mins',
        title: 'Save the UTR number and screenshots',
        detail: 'Record the 12-digit UTR / transaction reference, fraudster UPI VPA, phone number, and chat screenshots before anything disappears.',
      },
      {
        id: 'upi-4',
        timing: 'Within 1 hour',
        title: 'File an online complaint on cybercrime.gov.in',
        detail: 'Submit a formal financial fraud report with your UTR, bank statement snippet, and acknowledgement number for your bank dispute.',
      },
      {
        id: 'upi-5',
        timing: 'Follow-up',
        title: 'Raise a UPI dispute in your payment app or NPCI',
        detail: 'Log a formal unauthorized transaction ticket with your bank and keep the complaint reference ID for RBI zero-liability timelines.',
      },
    ],
  },
  {
    id: 'apk',
    label: 'Installed a .apk file',
    shortDesc: 'Installed an app sent over WhatsApp, Telegram, or SMS',
    icon: Smartphone,
    summary: 'Malicious .apk files often read incoming SMS/OTPs and forward them silently. Cut network access first so the app cannot exfiltrate data.',
    steps: [
      {
        id: 'apk-1',
        timing: 'Immediate',
        title: 'Turn on Airplane Mode right now',
        detail: 'Disconnect Wi-Fi and mobile data immediately to stop the app from forwarding your SMS OTPs or receiving remote commands.',
      },
      {
        id: 'apk-2',
        timing: 'First 5 mins',
        title: 'Revoke Device Admin & Accessibility access',
        detail: 'Go to Settings → Security → Device Admin Apps and Settings → Accessibility, and disable any unfamiliar app before uninstalling.',
      },
      {
        id: 'apk-3',
        timing: 'First 10 mins',
        title: 'Uninstall the app (use Safe Mode if blocked)',
        detail: 'Remove the suspicious app from Settings → Apps. If the Uninstall button is greyed out, reboot into Android Safe Mode and remove it there.',
      },
      {
        id: 'apk-4',
        timing: 'From another device',
        title: 'Change banking, UPI, and email passwords',
        detail: 'Using a clean phone or computer, change your primary email password, net banking PIN, and check recent bank SMS/transactions.',
      },
      {
        id: 'apk-5',
        timing: 'If money moved',
        title: 'Call 1930 and consider a full factory reset',
        detail: 'If you notice unauthorized activity or persistent pop-ups, back up only essential photos/docs and factory reset the device.',
      },
    ],
  },
  {
    id: 'password',
    label: 'Entered a password',
    shortDesc: 'Typed login credentials into a look-alike page',
    icon: KeyRound,
    summary: 'Attackers test stolen credentials within minutes using automated scripts. Rotate passwords and kick out active sessions immediately.',
    steps: [
      {
        id: 'pw-1',
        timing: 'Immediate',
        title: 'Change the password on the real website',
        detail: 'Type the official address manually (never from the suspicious link) and set a brand-new, unique password.',
      },
      {
        id: 'pw-2',
        timing: 'First 5 mins',
        title: 'Sign out of all active devices & sessions',
        detail: 'In Account Security settings, revoke all active web sessions, app passwords, and unfamiliar connected devices.',
      },
      {
        id: 'pw-3',
        timing: 'Next',
        title: 'Enable app-based 2FA or a passkey',
        detail: 'Turn on two-factor authentication using an authenticator app or passkey so a leaked password alone cannot unlock your account.',
      },
      {
        id: 'pw-4',
        timing: 'Follow-up',
        title: 'Change reused passwords & check mail rules',
        detail: 'If you reused that password anywhere else, update those accounts too. In email settings, check for unauthorized forwarding rules.',
      },
    ],
  },
];

const HELPLINES = [
  {
    badge: '24×7 Financial Fraud',
    title: 'National Cyber Crime Helpline',
    value: '1930',
    detail: 'Call immediately during the Golden Hour to freeze fraudulent UPI, card, or bank transfers across India.',
  },
  {
    badge: 'Official Portal',
    title: 'National Cyber Crime Portal',
    value: 'cybercrime.gov.in',
    detail: 'File an online cyber fraud complaint and track your acknowledgement number for bank chargebacks.',
  },
  {
    badge: 'Telecom & SMS Fraud',
    title: 'Chakshu — Sanchar Saathi',
    value: 'sancharsaathi.gov.in',
    detail: 'Report suspected scam calls, fake KYC SMS, and WhatsApp impersonation numbers directly to DoT.',
  },
  {
    badge: 'UPI Escalation',
    title: 'NPCI Dispute Redressal',
    value: 'npci.org.in',
    detail: 'Escalate unresolved unauthorized UPI transactions after logging a complaint with your bank.',
  },
];

const EVIDENCE_ITEMS = [
  {
    number: '01',
    title: 'UTR & transaction ID',
    text: 'Keep the 12-digit UTR reference, bank debit SMS, and exact timestamp of every unauthorized transfer.',
  },
  {
    number: '02',
    title: 'Chat & caller screenshots',
    text: 'Capture the full WhatsApp/SMS thread, sender phone number, and any QR code image before blocking them.',
  },
  {
    number: '03',
    title: 'Defanged link or VPA',
    text: 'Run the suspicious link in PhishLens and copy the defanged report so you can share evidence safely.',
  },
  {
    number: '04',
    title: 'Bank & 1930 ticket IDs',
    text: 'Store your bank complaint number and cybercrime acknowledgement ID together for follow-up.',
  },
];

export default function WhatToDoPage() {
  const [selectedId, setSelectedId] = useState<ScenarioId>('upi');
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const activeScenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  const copyText = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedValue(value);
    window.setTimeout(() => setCopiedValue(null), 1600);
  };

  return (
    <main className="sy-grid min-h-[calc(100vh-64px)] bg-[#000000] px-6 pb-20 pt-12 text-[#f3f5f7] sm:px-8 sm:pt-16">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#30363d]/70 pb-10 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#224732] bg-[#102419] px-2.5 py-1 font-mono text-xs font-medium text-[#6fd396]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6fd396]" />
              Incident response guide
            </div>
            <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-0.04em] text-[#f3f5f7] sm:text-5xl">
              What to do now
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#9ba3af] sm:text-base">
              Already tapped a suspicious link, scanned a bad QR, or shared an OTP? Stay calm — pick what happened below and work through the steps in order.
            </p>
          </div>
          <Button
            asChild
            size="sm"
            className="h-10 shrink-0 self-start rounded-lg bg-[#f3f5f7] px-4 text-xs font-medium text-[#000000] transition-colors hover:bg-white sm:self-auto"
          >
            <Link href="/#scanner">
              Open scanner
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Link>
          </Button>
        </div>

        {/* Scenario Selector */}
        <section className="mt-10" aria-label="Select what happened">
          <p className="font-mono text-xs text-[#6fd396] tabular-nums">01 — Choose your situation</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SCENARIOS.map((scenario) => {
              const Icon = scenario.icon;
              const isSelected = scenario.id === activeScenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setSelectedId(scenario.id)}
                  className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#224732] bg-[#102419]/60'
                      : 'border-[#30363d] bg-[#161b22] hover:border-[#224732]/70'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                      isSelected
                        ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                        : 'border-[#30363d] bg-[#0d1117] text-[#9ba3af]'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </div>
                  <h2 className="mt-4 text-base font-medium tracking-[-0.02em] text-[#f3f5f7]">
                    {scenario.label}
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#9ba3af]">{scenario.shortDesc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step-by-Step Playbook */}
        <section className="mt-8 rounded-[26px] bg-[#30363d] p-px">
          <div className="rounded-[25px] bg-[#161b22] p-6 sm:p-8">
            <div className="border-b border-[#30363d] pb-6">
              <p className="font-mono text-xs text-[#6fd396]">Recommended steps · {activeScenario.label}</p>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#9ba3af]">{activeScenario.summary}</p>
            </div>

            <ol className="mt-6 space-y-3">
              {activeScenario.steps.map((step, index) => (
                <li
                  key={step.id}
                  className="flex items-start gap-4 rounded-xl border border-[#30363d] bg-[#0d1117] p-4 sm:p-5"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#224732] bg-[#102419] font-mono text-xs font-medium text-[#6fd396] tabular-nums">
                    0{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#f3f5f7] sm:text-base">
                        {step.title}
                      </h3>
                      <span className="rounded-md border border-[#224732] bg-[#102419] px-2 py-0.5 font-mono text-[11px] text-[#6fd396]">
                        {step.timing}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#9ba3af] sm:text-sm">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Official Emergency & Reporting Channels */}
        <section className="mt-14 border-t border-[#30363d]/60 pt-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs text-[#6fd396] tabular-nums">02 — Official reporting (India)</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#f3f5f7] sm:text-3xl">
                Verified helplines & portals
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-5 text-[#9ba3af]">
              Never search Google for &ldquo;bank customer care&rdquo; — scammers buy fake ads. Use only official numbers and domains below.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {HELPLINES.map((item) => {
              const isCopied = copiedValue === item.value;
              return (
                <div
                  key={item.value}
                  className="flex flex-col justify-between rounded-2xl border border-[#30363d] bg-[#161b22] p-6"
                >
                  <div>
                    <span className="inline-block rounded-md border border-[#224732] bg-[#102419] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#6fd396]">
                      {item.badge}
                    </span>
                    <h3 className="mt-4 text-lg font-medium tracking-[-0.02em] text-[#f3f5f7]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#9ba3af]">{item.detail}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-[#30363d] bg-[#0d1117] px-3.5 py-2.5">
                    <span className="flex items-center gap-2 font-mono text-sm font-medium text-[#f3f5f7] tabular-nums">
                      {item.value === '1930' && <PhoneCall className="h-3.5 w-3.5 text-[#6fd396]" strokeWidth={1.6} />}
                      {item.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(item.value)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1 font-mono text-[11px] text-[#9ba3af] transition-colors hover:border-[#224732] hover:text-[#f3f5f7]"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-[#6fd396]" strokeWidth={1.6} /> : <Copy className="h-3 w-3" strokeWidth={1.6} />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Evidence Checklist */}
        <section className="mt-14 border-t border-[#30363d]/60 pt-14">
          <p className="font-mono text-xs text-[#6fd396] tabular-nums">03 — Preserve evidence</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#f3f5f7] sm:text-3xl">
            What to save before deleting anything
          </h2>
          <div className="mt-8 grid border-y border-[#30363d]/60 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#30363d]/60">
            {EVIDENCE_ITEMS.map((item) => (
              <div
                key={item.number}
                className="border-b border-[#30363d]/60 p-6 last:border-b-0 sm:odd:border-r lg:border-b-0 lg:odd:border-r-0"
              >
                <span className="font-mono text-xs text-[#6fd396] tabular-nums">{item.number}</span>
                <h3 className="mt-4 text-base font-medium tracking-[-0.02em] text-[#f3f5f7]">{item.title}</h3>
                <p className="mt-2 text-xs leading-5 text-[#9ba3af]">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer note */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#30363d]/60 pt-8 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs text-[#9ba3af]">
            <ShieldCheck className="h-4 w-4 text-[#6fd396]" strokeWidth={1.6} />
            QR, UPI, lookalike and message checks run locally; link and redirect checks inspect addresses without storing data.
          </p>
          <p className="flex items-center gap-2 text-xs text-[#646d7a]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            For active bank fraud, contact your bank and 1930 directly.
          </p>
        </div>
      </div>
    </main>
  );
}
