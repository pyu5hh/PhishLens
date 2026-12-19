'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Check, Copy, Lock, ShieldAlert, ShieldCheck, TriangleAlert, X } from 'lucide-react';

export type SharedVerdict = 'safe' | 'suspicious' | 'high-risk';

interface ToolModalProps {
  eyebrow: string;
  title: string;
  description: string;
  privacyNote?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Shared popup shell for all 6 PhishLens tools.
 * Edit modal width (`max-w-2xl`), surface colours (`--pl-card-bg`, `--pl-panel-bg`),
 * or spacing here to update every tool popup at once.
 */
export function ToolModal({
  eyebrow,
  title,
  description,
  privacyNote = 'Checked locally in your browser. Nothing is uploaded.',
  onClose,
  children,
}: ToolModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    // Move focus into the modal on open (prefer first interactive input/button inside body, fallback to dialog)
    const timer = window.requestAnimationFrame(() => {
      const focusable = dialogRef.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), [data-modal-autofocus]',
      );
      if (focusable) {
        focusable.focus({ preventScroll: true });
      } else {
        dialogRef.current?.focus({ preventScroll: true });
      }
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      // Return keyboard focus to the card/button that opened the popup
      previousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tool-modal-title"
      aria-describedby="tool-modal-desc"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-modal-in relative flex h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/[0.08] bg-[var(--pl-card-bg)] text-left focus:outline-none sm:h-auto sm:max-h-[88vh] sm:rounded-2xl"
      >
        {/* Pinned Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--pl-accent)]">
              {eyebrow}
            </p>
            <h2
              id="tool-modal-title"
              className="font-heading mt-1 text-2xl font-semibold leading-tight tracking-[-0.025em] text-[var(--pl-text-main)]"
            >
              {title}
            </h2>
            <p id="tool-modal-desc" className="mt-1 text-sm leading-5 text-[var(--pl-text-body)]">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title} popup`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[var(--pl-panel-bg)] text-[var(--pl-text-body)] transition-colors hover:border-[#4ADE80]/50 hover:text-[var(--pl-text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        {/* Calm Privacy Reassurance Strip */}
        <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.08] bg-[var(--pl-panel-bg)] px-5 py-2.5 text-xs text-[var(--pl-text-body)] sm:px-6">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--pl-accent)]" strokeWidth={1.8} aria-hidden="true" />
          <span>{privacyNote}</span>
        </div>

        {/* Internally Scrollable Tool Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">{children}</div>
      </div>
    </div>
  );
}

interface SampleItem {
  label: string;
  value: string;
}

interface ToolSampleChipsProps {
  samples: SampleItem[];
  onSelect: (value: string) => void;
  disabled?: boolean;
  label?: string;
}

export function ToolSampleChips({
  samples,
  onSelect,
  disabled = false,
  label = 'Try a sample',
}: ToolSampleChipsProps) {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-2">
      <span className="font-mono text-[11px] font-medium text-[var(--pl-text-body)]">{label}</span>
      {samples.map((sample) => (
        <button
          key={sample.label}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(sample.value)}
          className="rounded-lg border border-white/[0.1] bg-[var(--pl-panel-bg)] px-2.5 py-1 text-xs font-medium text-[var(--pl-text-main)] transition-colors hover:border-[#4ADE80]/50 hover:bg-[#4ADE80]/[0.08] hover:text-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

export function ToolEmptyState({ text }: { text: string }) {
  return (
    <div className="mt-5 rounded-xl border border-dashed border-white/[0.1] bg-[var(--pl-panel-bg)]/80 px-4 py-5 text-sm leading-6 text-[var(--pl-text-body)]">
      {text}
    </div>
  );
}

const VERDICT_META: Record<
  SharedVerdict,
  { label: string; badge: string; barColor: string; Icon: typeof ShieldCheck }
> = {
  safe: {
    label: 'Likely Safe',
    badge: 'border border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]',
    barColor: '#43D17C',
    Icon: ShieldCheck,
  },
  suspicious: {
    label: 'Suspicious',
    badge: 'border border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]',
    barColor: '#F5B544',
    Icon: TriangleAlert,
  },
  'high-risk': {
    label: 'Likely Scam',
    badge: 'border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]',
    barColor: '#FF6B5E',
    Icon: ShieldAlert,
  },
};

interface ToolVerdictBannerProps {
  verdict: SharedVerdict;
  score: number;
  subject?: string;
  onCopy?: () => void;
  copied?: boolean;
  copyLabel?: string;
}

export function ToolVerdictBanner({
  verdict,
  score,
  subject,
  onCopy,
  copied = false,
  copyLabel = 'Copy safe report',
}: ToolVerdictBannerProps) {
  const meta = VERDICT_META[verdict];
  const Icon = meta.Icon;

  return (
    <div className="border-b border-white/[0.08] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${meta.badge}`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              {meta.label}
            </span>
            <span className="font-mono text-xs font-medium text-[var(--pl-text-body)] tabular-nums">
              Risk score:{' '}
              <strong className="font-semibold text-[var(--pl-text-main)]">{score}</strong> / 100
            </span>
          </div>
          {subject && (
            <p className="mt-2.5 break-all font-mono text-xs leading-5 text-[var(--pl-text-main)]">
              {subject}
            </p>
          )}
        </div>

        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[var(--pl-subpanel-bg)] px-3 text-xs font-medium text-[var(--pl-text-main)] transition-colors hover:border-[#4ADE80]/50 hover:text-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--pl-accent)]" strokeWidth={1.8} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
            )}
            {copied ? 'Copied' : copyLabel}
          </button>
        )}
      </div>

      {/* Simple Risk Meter */}
      <div
        role="progressbar"
        aria-label="Risk score"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${Math.max(4, Math.min(100, score))}%`, backgroundColor: meta.barColor }}
        />
      </div>
    </div>
  );
}

export type ToolAdviceContext = 'url' | 'qr-url' | 'upi' | 'message' | 'lookalike';

export function ToolWhatToDo({
  verdict,
  context = 'upi',
}: {
  verdict: SharedVerdict;
  context?: ToolAdviceContext;
}) {
  const isLinkContext = context === 'url' || context === 'qr-url' || context === 'lookalike';

  const steps = isLinkContext
    ? verdict === 'high-risk'
      ? [
          'Do not open this link, sign in, or download any file (.apk or document) from it.',
          'If you need the service, open a new tab and type the official website address yourself.',
          'If you already entered a password or OTP, change your password and contact your bank immediately.',
          'Report cyber fraud by calling 1930 or filing a complaint at cybercrime[.]gov[.]in.',
        ]
      : verdict === 'suspicious'
        ? [
            'Pause before opening this link — verify the domain spelling and sender first.',
            'Avoid entering passwords, card details, or OTPs on pages reached from unsolicited messages.',
            'When in doubt, visit the official website or app directly instead of tapping the link.',
          ]
        : [
            'No major phishing signals were found in the URL structure alone.',
            'Heuristics cannot inspect page content — still verify the domain in your browser before signing in.',
          ]
    : verdict === 'high-risk'
      ? [
          'Do not pay, click, or approve any collect request.',
          'Never share an OTP or enter your UPI PIN — receiving money never requires a PIN.',
          'If money or an OTP was already shared, contact your bank immediately to freeze/block access.',
          'Call the national cybercrime helpline 1930 and file a complaint at cybercrime[.]gov[.]in.',
        ]
      : verdict === 'suspicious'
        ? [
            'Pause before paying or tapping — verify the sender through an official app or phone number.',
            'Double-check the registered recipient name and exact amount inside your UPI app.',
            'If anything feels rushed or off, decline and report at 1930 or cybercrime[.]gov[.]in.',
          ]
        : [
            'No major red flags were found in the structure alone.',
            'Still verify the registered recipient name inside your UPI app before sending money.',
          ];

  return (
    <div className="border-t border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-4 py-4 sm:px-5">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--pl-accent)]">
        What to do now
      </p>
      <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-[var(--pl-text-body)]">
        {steps.map((step) => (
          <li key={step} className="flex items-start gap-2">
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pl-accent)]"
              aria-hidden="true"
            />
            <span>{step}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
