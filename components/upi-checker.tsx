'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  ToolEmptyState,
  ToolSampleChips,
  ToolVerdictBanner,
  ToolWhatToDo,
} from '@/components/tool-modal';
import { analyzeUpi, type UpiAnalysis, type UpiStatus } from '@/lib/phishing/upi';
import { defangForHistory, formatInrAmount, recordHistoryEntry } from '@/hooks/use-history';

/**
 * Edit the 3 UPI sample chips or empty-state text below anytime.
 */
export const UPI_EXAMPLES = [
  { label: 'Normal VPA', value: 'rahul.sharma@okicici' },
  { label: 'Pre-filled QR link', value: 'upi://pay?pa=merchant99@ybl&pn=QuickStore&am=2499' },
  {
    label: 'KYC / Refund scam',
    value: 'upi://pay?pa=sbi-kyc-refund@okaxis&pn=SBI%20CustomerCare&am=4999',
  },
];

const UPI_EMPTY_STATE =
  'Your breakdown will appear here: payee handle, bank/app suffix, amount, and impersonation signals.';

const STATUS_ICON: Record<UpiStatus, typeof CheckCircle2> = {
  pass: CheckCircle2,
  warn: TriangleAlert,
  fail: XCircle,
};

const STATUS_STYLE: Record<UpiStatus, { icon: string; badge: string; label: string }> = {
  pass: {
    icon: 'text-[#43D17C]',
    badge: 'border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]',
    label: 'Pass',
  },
  warn: {
    icon: 'text-[#F5B544]',
    badge: 'border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]',
    label: 'Caution',
  },
  fail: {
    icon: 'text-[#FF6B5E]',
    badge: 'border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]',
    label: 'Alert',
  },
};

const REPORT_VERDICT_LABEL = {
  safe: 'Likely Safe',
  suspicious: 'Suspicious',
  'high-risk': 'Likely Scam',
};

interface UPICheckerProps {
  onFocusChange?: (focused: boolean) => void;
}

export function UPIChecker({ onFocusChange }: UPICheckerProps) {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<UpiAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runCheck = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) {
      setError('Enter a UPI ID like name@okicici or a upi://pay link first.');
      setAnalysis(null);
      return;
    }
    const looksLikeUpi = /^upi:\/\//i.test(cleaned) || cleaned.includes('@');
    if (!looksLikeUpi) {
      setError('That does not look like a UPI ID or upi://pay link yet.');
      setAnalysis(null);
      return;
    }
    const result = analyzeUpi(cleaned);
    if (!result) {
      setError('That does not look like a UPI ID or upi://pay link yet.');
      setAnalysis(null);
      return;
    }
    setInput(cleaned);
    setError(null);
    setAnalysis(result);
    const amt = result.amount ? ` · ₹${formatInrAmount(result.amount)}` : '';
    recordHistoryEntry({
      tool: 'upi',
      summary: `${defangForHistory(result.vpa || 'UPI payment check', 78)}${amt}`,
      score: result.score,
      verdict: result.verdict,
    });
  };

  const copyUpiReport = async () => {
    if (!analysis) return;
    const flagged =
      analysis.checks
        .filter((c) => c.status !== 'pass')
        .map((c) => c.label)
        .join(', ') || 'None';
    const report = [
      'PhishLens UPI Safety Report',
      `Verdict: ${REPORT_VERDICT_LABEL[analysis.verdict]} (${analysis.score}/100)`,
      `Payee VPA: ${analysis.vpa || 'N/A'}`,
      `Bank/App Suffix: ${analysis.handle ? `@${analysis.handle}` : 'Unknown'}`,
      `Payee Name: ${analysis.payeeName || 'Not provided'}`,
      `Pre-filled Amount: ${analysis.amount ? `INR ${analysis.amount}` : 'None'}`,
      `Flagged Signals: ${flagged}`,
    ].join('\n');
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const scamCheck = analysis?.checks.find((c) => c.id === 'scam-lure');
  const flaggedReasons = analysis?.checks.filter((c) => c.status !== 'pass') ?? [];

  return (
    <div className="w-full text-left">
      {/* Visible Label + Helper Text */}
      <label
        htmlFor="upi-check-input"
        className="block text-sm font-medium text-[var(--pl-text-main)]"
      >
        UPI ID or payment link
      </label>
      <p id="upi-check-help" className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
        Paste a UPI ID like name@okicici, or a full upi://pay link.
      </p>

      {/* Input + Mint Primary Button */}
      <form
        noValidate
        className="mt-3 flex w-full flex-col gap-2.5 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          runCheck(input);
        }}
      >
        <Input
          id="upi-check-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          placeholder="name@okicici or upi://pay?pa=..."
          aria-describedby="upi-check-help"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[var(--pl-panel-bg)] px-3.5 font-mono text-xs text-[var(--pl-text-main)] shadow-none placeholder:text-[#6E7B73] focus-visible:border-[var(--pl-accent)] focus-visible:ring-2 focus-visible:ring-[#4ADE80]/30 sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--pl-accent)] px-5 text-sm font-semibold text-[#0A0E0C] transition-colors hover:bg-[#5ee590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pl-card-bg)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IndianRupee className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Check UPI
        </button>
      </form>

      {/* Bordered Sample Chips */}
      <ToolSampleChips samples={UPI_EXAMPLES} onSelect={runCheck} />

      {/* Inline Plain-English Validation Error */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-sm text-[#FF7E73]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Useful Empty State Before Checking */}
      {!analysis && !error && <ToolEmptyState text={UPI_EMPTY_STATE} />}

      {/* Result & Breakdown Panel */}
      {analysis && (
        <div className="animate-page-in mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)]">
          <ToolVerdictBanner
            verdict={analysis.verdict}
            score={analysis.score}
            subject={analysis.vpa || analysis.rawInput}
            onCopy={copyUpiReport}
            copied={copied}
          />

          {/* Structured UPI Breakdown Rows */}
          <dl className="grid grid-cols-1 gap-3 border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/60 p-4 text-xs sm:grid-cols-2 sm:p-5">
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Payee handle</dt>
              <dd className="mt-1 break-all font-mono text-[13px] text-[var(--pl-text-main)]">
                {analysis.vpa || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Bank / app suffix</dt>
              <dd className="mt-1 font-mono text-[13px] text-[var(--pl-text-main)]">
                {analysis.handle ? `@${analysis.handle}` : 'Not detected'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Pre-filled amount</dt>
              <dd className="mt-1 font-mono text-[13px] font-semibold text-[var(--pl-text-main)] tabular-nums">
                {analysis.amount ? `₹${formatInrAmount(analysis.amount)}` : 'None'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">
                Impersonation keywords
              </dt>
              <dd
                className={`mt-1 text-[13px] font-medium ${
                  scamCheck?.status === 'fail'
                    ? 'text-[#FF7E73]'
                    : scamCheck?.status === 'warn'
                      ? 'text-[#F5B544]'
                      : 'text-[#4ADE80]'
                }`}
              >
                {scamCheck?.status === 'fail'
                  ? 'Scam keyword detected'
                  : scamCheck?.status === 'warn'
                    ? 'Bank brand keyword found'
                    : 'None detected'}
              </dd>
            </div>
            {analysis.payeeName && (
              <div>
                <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Payee name</dt>
                <dd className="mt-1 break-words text-[13px] text-[var(--pl-text-main)]">
                  {analysis.payeeName}
                </dd>
              </div>
            )}
            {analysis.note && (
              <div>
                <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Note / message</dt>
                <dd className="mt-1 break-words text-[13px] text-[var(--pl-text-main)]">
                  {analysis.note}
                </dd>
              </div>
            )}
          </dl>

          {/* Top Reasons & Individual Checks */}
          <div className="divide-y divide-white/[0.08]">
            {(flaggedReasons.length > 0 ? analysis.checks : analysis.checks).map((check) => {
              const Icon = STATUS_ICON[check.status];
              const style = STATUS_STYLE[check.status];
              return (
                <div key={check.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`} strokeWidth={1.75} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--pl-text-main)]">
                        {check.label}
                      </p>
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${style.badge}`}
                      >
                        {style.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
                      {check.explanation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <ToolWhatToDo verdict={analysis.verdict} context="upi" />
        </div>
      )}
    </div>
  );
}
