'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  MessageSquareWarning,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import {
  ToolEmptyState,
  ToolSampleChips,
  ToolVerdictBanner,
  ToolWhatToDo,
} from '@/components/tool-modal';
import {
  analyzeMessage,
  defangTextUrl,
  type MessageAnalysis,
  type MessageStatus,
} from '@/lib/phishing/message';
import { recordHistoryEntry } from '@/hooks/use-history';

export const MESSAGE_SAMPLES = [
  {
    label: 'Normal bank alert',
    value:
      'Your A/c XX4821 is debited by INR 450.00 on 19-Dec-26 at Coffee House. Avl Bal: INR 12,480.50.',
  },
  {
    label: 'Fake SBI KYC + UPI scam',
    value:
      'Dear SBI YONO user, your PAN card KYC is expiring today. Your account will be blocked within 2 hours. Verify immediately by sending Re 1 to sbi-kyc-refund@okaxis or sharing OTP.',
  },
  {
    label: 'WhatsApp .APK / OTP fraud',
    value:
      'URGENT HDFC Reward Points worth Rs 7,950 expire today! Install HDFC_Rewards_Update.apk or share screen on AnyDesk and confirm OTP to redeem now.',
  },
];

const MESSAGE_EMPTY_STATE =
  'Your breakdown will appear here: urgency traps, OTP or remote-access asks, .apk malware lures, and any hidden links or UPI IDs.';

const STATUS_ICON: Record<MessageStatus, typeof CheckCircle2> = {
  pass: CheckCircle2,
  warn: TriangleAlert,
  fail: XCircle,
};

const STATUS_STYLE: Record<MessageStatus, { icon: string; badge: string; label: string }> = {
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

interface MessageScannerProps {
  onFocusChange?: (focused: boolean) => void;
  onDeepScanUrl?: (url: string) => void;
}

export function MessageScanner({ onFocusChange, onDeepScanUrl }: MessageScannerProps) {
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState<MessageAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runScan = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) {
      setError('Paste a WhatsApp or SMS message first so we can check it.');
      setAnalysis(null);
      return;
    }
    const result = analyzeMessage(cleaned);
    if (!result) {
      setError('Could not analyze that message. Try pasting the full text.');
      setAnalysis(null);
      return;
    }
    setText(cleaned);
    setError(null);
    setAnalysis(result);
    const flaggedLabels = result.checks
      .filter((c) => c.status !== 'pass')
      .map((c) => c.label)
      .slice(0, 3);
    const safeSummary = flaggedLabels.length
      ? `Message check · ${flaggedLabels.join(', ')}`
      : 'Message check · No scam signals detected';
    recordHistoryEntry({
      tool: 'message',
      summary: safeSummary,
      score: result.score,
      verdict: result.verdict,
    });
  };

  const copyReport = async () => {
    if (!analysis) return;
    const flagged =
      analysis.checks
        .filter((c) => c.status !== 'pass')
        .map((c) => c.label)
        .join(', ') || 'None';
    const defangedLinks = analysis.extractedUrls.length
      ? analysis.extractedUrls.map(defangTextUrl).join(', ')
      : 'None';
    const report = [
      'PhishLens WhatsApp / SMS Fraud Report',
      `Verdict: ${REPORT_VERDICT_LABEL[analysis.verdict]} (${analysis.score}/100)`,
      `Flagged Signals: ${flagged}`,
      `Triggers Detected: ${analysis.matchedPhrases.slice(0, 6).join(', ') || 'None'}`,
      `Defanged Links: ${defangedLinks}`,
    ].join('\n');
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full text-left">
      <label
        htmlFor="message-scan-input"
        className="block text-sm font-medium text-[var(--pl-text-main)]"
      >
        WhatsApp or SMS message
      </label>
      <p id="message-scan-help" className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
        Paste suspicious bank alerts, KYC warnings, reward claims, or messages with .apk files.
      </p>

      <form
        noValidate
        className="mt-3 flex w-full flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          runScan(text);
        }}
      >
        <textarea
          id="message-scan-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          rows={4}
          maxLength={3000}
          placeholder="Paste the full WhatsApp or SMS text here..."
          aria-describedby="message-scan-help"
          aria-invalid={Boolean(error)}
          className="w-full resize-none rounded-xl border border-white/[0.1] bg-[var(--pl-panel-bg)] p-3.5 font-mono text-xs leading-6 text-[var(--pl-text-main)] placeholder:text-[#6E7B73] focus-visible:border-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]/30 sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pl-accent)] px-5 text-sm font-semibold text-[#0A0E0C] transition-colors hover:bg-[#5ee590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pl-card-bg)] sm:w-auto sm:self-end"
        >
          <MessageSquareWarning className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Scan message
        </button>
      </form>

      <ToolSampleChips samples={MESSAGE_SAMPLES} onSelect={runScan} />

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-sm text-[#FF7E73]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{error}</span>
        </div>
      )}

      {!analysis && !error && <ToolEmptyState text={MESSAGE_EMPTY_STATE} />}

      {analysis && (
        <div className="animate-page-in mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)]">
          <ToolVerdictBanner
            verdict={analysis.verdict}
            score={analysis.score}
            onCopy={copyReport}
            copied={copied}
          />

          {analysis.matchedPhrases.length > 0 && (
            <div className="border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/60 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pl-text-body)]">
                Flagged phrases
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {analysis.matchedPhrases.slice(0, 8).map((phrase) => (
                  <span
                    key={phrase}
                    className="rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2 py-0.5 font-mono text-[11px] font-medium text-[#FF7E73]"
                  >
                    {phrase}
                  </span>
                ))}
              </div>
            </div>
          )}

          {analysis.extractedUrls.length > 0 && (
            <div className="border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/40 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pl-accent)]">
                Extracted links (defanged, non-clickable)
              </p>
              <div className="mt-2 space-y-2">
                {analysis.extractedUrls.map((extracted) => (
                  <div
                    key={extracted}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-white/[0.08] bg-[var(--pl-panel-bg)] px-3 py-2 sm:flex-row sm:items-center"
                  >
                    <span className="break-all font-mono text-xs text-[var(--pl-text-main)]">
                      {defangTextUrl(extracted)}
                    </span>
                    {onDeepScanUrl && (
                      <button
                        type="button"
                        onClick={() => onDeepScanUrl(extracted)}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#43D17C]/35 bg-[#43D17C]/[0.12] px-2.5 text-[11px] font-semibold text-[var(--pl-accent)] transition-colors hover:bg-[#43D17C]/[0.2]"
                      >
                        Deep scan link
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {analysis.extractedUpis.length > 0 && (
            <div className="border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/40 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pl-accent)]">
                Extracted UPI IDs
              </p>
              <div className="mt-2 space-y-2">
                {analysis.extractedUpis.map((upi) => (
                  <div
                    key={upi.vpa}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[var(--pl-panel-bg)] px-3 py-2"
                  >
                    <span className="break-all font-mono text-xs text-[var(--pl-text-main)]">
                      {upi.vpa}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        upi.verdict === 'high-risk'
                          ? 'border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]'
                          : upi.verdict === 'suspicious'
                            ? 'border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]'
                            : 'border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]'
                      }`}
                    >
                      UPI risk: {upi.score}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="divide-y divide-white/[0.08]">
            {analysis.checks.map((check) => {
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

          <ToolWhatToDo verdict={analysis.verdict} context="message" />
        </div>
      )}
    </div>
  );
}
