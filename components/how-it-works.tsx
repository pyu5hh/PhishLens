'use client';

import { useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Lock,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { Reveal } from '@/components/reveal';
import { VERDICT_THEME } from '@/lib/phishing/theme';

type StepId = 'input' | 'scan' | 'verdict';

interface HowItWorksStep {
  id: StepId;
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Edit the 3 steps or the static fictional demo content below
 * to update wording, examples, or breakdown items later.
 * Keep all example URLs defanged (hxxps://, [.]) so they stay non-clickable.
 */
export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    id: 'input',
    number: '01',
    title: 'Paste or upload',
    description: 'Drop in a suspicious link, QR screenshot, UPI ID, or WhatsApp/SMS message.',
    icon: Upload,
  },
  {
    id: 'scan',
    number: '02',
    title: 'Heuristic scan',
    description:
      'QR, UPI, lookalike and message checks run locally in your browser; link and redirect checks inspect addresses on our server without opening the destination.',
    icon: ScanSearch,
  },
  {
    id: 'verdict',
    number: '03',
    title: 'Verdict and next step',
    description: 'Get a clear risk score, the exact warning signs, and what to do next.',
    icon: BadgeCheck,
  },
];

export const HOW_IT_WORKS_DEMO = {
  sampleMessage: 'URGENT: Verify your SBI KYC now: hxxps://sbi-kyc-update[.]xyz/login',
  inputTypes: ['Link', 'QR', 'UPI', 'Message'] as const,
  privacyNote: 'Message, UPI, QR and lookalike checks run locally in your browser.',
  anatomyItems: [
    {
      field: 'Claimed brand',
      value: 'SBI',
      tag: 'Impersonation',
      level: 'fail' as const,
    },
    {
      field: 'Real domain',
      value: 'sbi-kyc-update[.]xyz',
      tag: 'Unofficial host',
      level: 'fail' as const,
    },
    {
      field: 'Suspicious TLD',
      value: '.xyz',
      tag: 'High-abuse TLD',
      level: 'warn' as const,
    },
    {
      field: 'Pressure word',
      value: 'URGENT',
      tag: 'Urgency trap',
      level: 'warn' as const,
    },
    {
      field: 'Risky path',
      value: '/login',
      tag: 'Credential lure',
      level: 'fail' as const,
    },
  ],
  noVisitNote:
    'Destination never opened — PhishLens inspects the address and wording without loading the website.',
  verdict: {
    label: 'Likely Scam',
    score: 92,
    reasons: ['Brand impersonation', 'Suspicious TLD', 'Urgency pressure'],
    nextStep:
      'Do not click or share OTP. If money/OTP was shared, contact your bank immediately and call 1930.',
  },
};

export function HowItWorks() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = HOW_IT_WORKS_STEPS[activeIndex];
  const highRiskTheme = VERDICT_THEME['high-risk'];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = (index + 1) % HOW_IT_WORKS_STEPS.length;
      setActiveIndex(next);
      document.getElementById(`hiw-tab-${HOW_IT_WORKS_STEPS[next].id}`)?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = (index - 1 + HOW_IT_WORKS_STEPS.length) % HOW_IT_WORKS_STEPS.length;
      setActiveIndex(prev);
      document.getElementById(`hiw-tab-${HOW_IT_WORKS_STEPS[prev].id}`)?.focus();
    }
  };

  // Progress bar percentage along the vertical connecting line (0%, 50%, 100%)
  const progressPct = (activeIndex / (HOW_IT_WORKS_STEPS.length - 1)) * 100;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16 sm:px-8 sm:py-24"
    >
      {/* Section Header */}
      <Reveal className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-xl">
          <p className="font-mono text-xs text-[#6fd396] tabular-nums">01 — How it works</p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.03em] text-[#f3f5f7] sm:text-4xl"
          >
            One private check, a clear answer
          </h2>
          <p className="mt-3 text-sm leading-6 text-[#9ba3af] sm:text-base">
            PhishLens reads the link, QR payload, UPI ID or message text itself — never opening the
            page behind it. Select a step to inspect the flow.
          </p>
        </div>

        <p className="font-mono text-xs text-[#646d7a]">
          Interactive walkthrough · Fictional defanged sample
        </p>
      </Reveal>

      {/* Guided Scan Journey: Left 3-Step Track + Right Live Demo Panel */}
      <Reveal
        delay={60}
        className="mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-[0.95fr_1.15fr] lg:items-start lg:gap-8"
      >
        {/* Left: Selectable Steps with Connecting Progress Line */}
        <div
          role="tablist"
          aria-label="How a PhishLens check works"
          className="relative space-y-3"
        >
          {/* Subtle vertical connecting line behind the step icons */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 left-[31px] top-10 w-px bg-[#30363d]"
          >
            <div
              className="w-full bg-[#6fd396] transition-[height] duration-300 ease-out"
              style={{ height: `${progressPct}%` }}
            />
          </div>

          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const Icon = step.icon;
            const isSelected = index === activeIndex;
            const isCompleted = index < activeIndex;

            return (
              <button
                key={step.id}
                id={`hiw-tab-${step.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="hiw-demo-panel"
                onClick={() => setActiveIndex(index)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`group relative flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#000000] sm:p-5 ${
                  isSelected
                    ? 'border-[#224732] bg-[#161b22]'
                    : 'border-[#30363d]/70 bg-[#0d1117]/80 hover:border-white/20 hover:bg-[#161b22]/70'
                }`}
              >
                {/* Step Node Icon */}
                <span
                  className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                      : isCompleted
                        ? 'border-[#224732]/70 bg-[#0d1117] text-[#6fd396]'
                        : 'border-[#30363d] bg-[#0d1117] text-[#9ba3af] group-hover:text-[#f3f5f7]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                </span>

                {/* Step Copy */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isSelected ? 'text-[#6fd396]' : 'text-[#646d7a]'
                      }`}
                    >
                      Step {step.number}
                    </span>
                    {isSelected && (
                      <span className="rounded-md border border-[#224732] bg-[#102419] px-2 py-0.5 font-mono text-[10px] font-medium text-[#6fd396]">
                        Viewing
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-[#f3f5f7] sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#9ba3af] sm:text-sm sm:leading-6">
                    {step.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Dynamic Demo Panel */}
        <div
          id="hiw-demo-panel"
          role="tabpanel"
          aria-labelledby={`hiw-tab-${activeStep.id}`}
          className="rounded-2xl border border-[#30363d] bg-[#161b22] p-5 sm:p-6"
        >
          {/* Demo Panel Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363d]/80 pb-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#6fd396]" aria-hidden="true" />
              <span className="font-mono text-xs font-medium text-[#f3f5f7] tabular-nums">
                Step {activeStep.number} of 03 · {activeStep.title}
              </span>
            </div>
            <span className="rounded-md border border-[#30363d] bg-[#0d1117] px-2 py-0.5 font-mono text-[10px] text-[#9ba3af]">
              Sample evidence
            </span>
          </div>

          {/* Step-Specific Demo View */}
          <div key={activeStep.id} className="animate-page-in mt-5">
            {activeStep.id === 'input' && (
              <div className="space-y-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#646d7a]">
                    Supported inputs
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {HOW_IT_WORKS_DEMO.inputTypes.map((type) => {
                      const highlighted = type === 'Link' || type === 'Message';
                      return (
                        <span
                          key={type}
                          className={`rounded-lg border px-2.5 py-1 font-mono text-xs ${
                            highlighted
                              ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                              : 'border-[#30363d] bg-[#0d1117] text-[#9ba3af]'
                          }`}
                        >
                          {type}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Fictional Suspicious Message / Link Card (Non-clickable) */}
                <div className="rounded-xl border border-[#30363d] bg-[#0d1117] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#9ba3af]">
                      Pasted suspicious message
                    </span>
                    <span className="rounded border border-[#30363d] bg-[#161b22] px-1.5 py-0.5 font-mono text-[10px] text-[#9ba3af]">
                      Defanged
                    </span>
                  </div>
                  <p className="mt-3 break-all rounded-lg border border-[#30363d]/80 bg-[#161b22] px-3 py-2.5 font-mono text-xs leading-5 text-[#f3f5f7]">
                    {HOW_IT_WORKS_DEMO.sampleMessage}
                  </p>
                </div>

                {/* Visible Privacy Proof */}
                <div className="flex items-center gap-2.5 rounded-xl border border-[#224732] bg-[#102419] px-3.5 py-3">
                  <Lock className="h-4 w-4 shrink-0 text-[#6fd396]" strokeWidth={1.7} aria-hidden="true" />
                  <p className="text-xs font-medium text-[#6fd396]">
                    {HOW_IT_WORKS_DEMO.privacyNote}
                  </p>
                </div>
              </div>
            )}

            {activeStep.id === 'scan' && (
              <div className="space-y-4">
                {/* Inline Highlighted Risk Parts (non-clickable plain text) */}
                <div className="rounded-xl border border-[#30363d] bg-[#0d1117] p-3.5 font-mono text-xs leading-6 text-[#9ba3af]">
                  <span className="rounded bg-[#241d0f] px-1.5 py-0.5 text-[#eab85c] ring-1 ring-[#4a3918]">
                    URGENT
                  </span>
                  : Verify your{' '}
                  <span className="rounded bg-[#261213] px-1.5 py-0.5 text-[#f07570] ring-1 ring-[#4f2224]">
                    SBI
                  </span>{' '}
                  KYC now: hxxps://
                  <span className="rounded bg-[#261213] px-1.5 py-0.5 text-[#f07570] ring-1 ring-[#4f2224]">
                    sbi-kyc-update
                  </span>
                  <span className="rounded bg-[#241d0f] px-1 py-0.5 text-[#eab85c] ring-1 ring-[#4a3918]">
                    [.]xyz
                  </span>
                  <span className="rounded bg-[#261213] px-1.5 py-0.5 text-[#f07570] ring-1 ring-[#4f2224]">
                    /login
                  </span>
                </div>

                {/* 5-Point Anatomy Breakdown */}
                <div className="divide-y divide-[#30363d]/70 overflow-hidden rounded-xl border border-[#30363d] bg-[#0d1117]">
                  {HOW_IT_WORKS_DEMO.anatomyItems.map((item) => {
                    const isFail = item.level === 'fail';
                    return (
                      <div
                        key={item.field}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#646d7a]">{item.field}</p>
                          <p className="break-all font-mono text-xs font-medium text-[#f3f5f7]">
                            {item.value}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            isFail
                              ? 'border-[#4f2224] bg-[#261213] text-[#f07570]'
                              : 'border-[#4a3918] bg-[#241d0f] text-[#eab85c]'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Offline / No-Visit Guarantee */}
                <div className="flex items-start gap-2.5 rounded-xl border border-[#224732] bg-[#102419] px-3.5 py-3">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#6fd396]"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-5 text-[#6fd396]">
                    {HOW_IT_WORKS_DEMO.noVisitNote}
                  </p>
                </div>
              </div>
            )}

            {activeStep.id === 'verdict' && (
              <div className="space-y-4">
                {/* Sample Verdict Card reusing PhishLens VERDICT_THEME['high-risk'] */}
                <div className="rounded-xl border border-[#30363d] bg-[#0d1117] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${highRiskTheme.badge}`}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                      {HOW_IT_WORKS_DEMO.verdict.label}
                    </span>

                    <div className="text-right">
                      <span className="font-mono text-lg font-semibold text-[#f3f5f7] tabular-nums">
                        {HOW_IT_WORKS_DEMO.verdict.score}
                      </span>
                      <span className="font-mono text-xs text-[#646d7a]"> / 100</span>
                    </div>
                  </div>

                  {/* Simple Risk Score Meter */}
                  <div className="mt-3">
                    <div
                      role="progressbar"
                      aria-label="Sample risk score"
                      aria-valuenow={HOW_IT_WORKS_DEMO.verdict.score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 w-full overflow-hidden rounded-full bg-[#161b22]"
                    >
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${HOW_IT_WORKS_DEMO.verdict.score}%`,
                          backgroundColor: highRiskTheme.stroke,
                        }}
                      />
                    </div>
                  </div>

                  {/* Top Reasons */}
                  <div className="mt-4">
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#646d7a]">
                      Top reasons
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {HOW_IT_WORKS_DEMO.verdict.reasons.map((reason) => (
                        <li
                          key={reason}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#4f2224] bg-[#261213] px-2.5 py-1 font-mono text-[11px] text-[#f07570]"
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Clear Next Step */}
                <div className="rounded-xl border border-[#30363d] bg-[#0d1117] p-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6fd396]">
                    What to do
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[#f3f5f7] sm:text-sm sm:leading-6">
                    {HOW_IT_WORKS_DEMO.verdict.nextStep}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
