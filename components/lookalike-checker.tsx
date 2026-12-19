'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  AtSign,
  CheckCircle2,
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
import {
  analyzeLookalike,
  type LookalikeAnalysis,
  type LookalikeStatus,
} from '@/lib/phishing/lookalike';
import { defangForHistory, recordHistoryEntry } from '@/hooks/use-history';

export const LOOKALIKE_EXAMPLES = [
  { label: 'Cyrillic HDFC', value: 'hdfcb\u0430nk[.]com' },
  { label: 'Typosquat IRCTC', value: 'irctcc-ticket[.]in' },
  { label: 'Leet PhonePe', value: 'ph0nepe-kyc[.]com' },
  { label: 'Official HDFC', value: 'hdfcbank[.]com' },
];

const LOOKALIKE_EMPTY_STATE =
  'Your breakdown will appear here: spoofed Unicode characters, Punycode DNS form, and closest Indian bank or UPI brand match.';

const STATUS_ICON: Record<LookalikeStatus, typeof CheckCircle2> = {
  pass: CheckCircle2,
  warn: TriangleAlert,
  fail: XCircle,
};

const STATUS_STYLE: Record<LookalikeStatus, { icon: string; badge: string; label: string }> = {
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

interface LookalikeCheckerProps {
  onFocusChange?: (focused: boolean) => void;
}

export function LookalikeChecker({ onFocusChange }: LookalikeCheckerProps) {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<LookalikeAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runCheck = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) {
      setError('Enter a domain or URL to inspect for homographs and typosquatting.');
      setAnalysis(null);
      return;
    }
    const result = analyzeLookalike(cleaned);
    if (!result) {
      setError(
        'That does not look like a valid domain yet. Include a domain ending like brand[.]com.',
      );
      setAnalysis(null);
      return;
    }
    setInput(result.rawHost);
    setError(null);
    setAnalysis(result);
    const topBrand = result.closestMatches[0];
    const brandNote = topBrand ? ` · near ${topBrand.brand}` : '';
    recordHistoryEntry({
      tool: 'lookalike',
      summary: `${defangForHistory(result.rawHost, 72)}${brandNote}`,
      score: result.score,
      verdict: result.verdict,
    });
  };

  const copyReport = async () => {
    if (!analysis) return;
    const defanged = analysis.rawHost.replace(/\./g, '[.]');
    const topBrand = analysis.closestMatches[0];
    const report = [
      'PhishLens Lookalike & Homograph Report',
      `Verdict: ${REPORT_VERDICT_LABEL[analysis.verdict]} (${analysis.score}/100)`,
      `Defanged Host: ${defanged}`,
      `Punycode: ${analysis.punycodeHost.replace(/\./g, '[.]')}`,
      `Confusable Glyphs: ${analysis.confusables.length}`,
      `Closest Indian Brand: ${topBrand ? `${topBrand.brand} (distance ${topBrand.distance})` : 'None'}`,
    ].join('\n');
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const confusableIndexSet = new Set(analysis?.confusables.map((c) => c.index) ?? []);

  return (
    <div className="w-full text-left">
      <label
        htmlFor="lookalike-input"
        className="block text-sm font-medium text-[var(--pl-text-main)]"
      >
        Domain or link to inspect
      </label>
      <p id="lookalike-help" className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
        Paste a domain to check for disguised Cyrillic/Greek letters or typosquats of Indian banks.
      </p>

      <form
        noValidate
        className="mt-3 flex w-full flex-col gap-2.5 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          runCheck(input);
        }}
      >
        <Input
          id="lookalike-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          placeholder="e.g. hdfcbank[.]com or suspicious link"
          aria-describedby="lookalike-help"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[var(--pl-panel-bg)] px-3.5 font-mono text-xs text-[var(--pl-text-main)] shadow-none placeholder:text-[#6E7B73] focus-visible:border-[var(--pl-accent)] focus-visible:ring-2 focus-visible:ring-[#4ADE80]/30 sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--pl-accent)] px-5 text-sm font-semibold text-[#0A0E0C] transition-colors hover:bg-[#5ee590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pl-card-bg)]"
        >
          <AtSign className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Inspect domain
        </button>
      </form>

      <ToolSampleChips samples={LOOKALIKE_EXAMPLES} onSelect={runCheck} />

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-sm text-[#FF7E73]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{error}</span>
        </div>
      )}

      {!analysis && !error && <ToolEmptyState text={LOOKALIKE_EMPTY_STATE} />}

      {analysis && (
        <div className="animate-page-in mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)]">
          <ToolVerdictBanner
            verdict={analysis.verdict}
            score={analysis.score}
            onCopy={copyReport}
            copied={copied}
          />

          {/* Character-by-character glyph inspector */}
          <div className="border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/60 px-4 py-3.5 sm:px-5">
            <p className="font-mono text-[11px] text-[var(--pl-text-body)]">Character inspection</p>
            <div className="mt-2 flex flex-wrap items-center gap-0.5 font-mono text-sm">
              {Array.from(analysis.rawHost).map((ch, idx) => {
                const isBad = confusableIndexSet.has(idx);
                return (
                  <span
                    key={`${idx}-${ch}`}
                    className={
                      isBad
                        ? 'rounded border border-[#FF6B5E]/40 bg-[#FF6B5E]/[0.15] px-1 font-semibold text-[#FF7E73]'
                        : 'text-[var(--pl-text-main)]'
                    }
                    title={isBad ? 'Non-Latin confusable glyph' : undefined}
                  >
                    {ch}
                  </span>
                );
              })}
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 border-b border-white/[0.08] p-4 text-xs sm:grid-cols-3 sm:p-5">
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Punycode DNS</dt>
              <dd className="mt-1 break-all font-mono text-[13px] text-[var(--pl-text-main)]">
                {analysis.punycodeHost}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">ASCII skeleton</dt>
              <dd className="mt-1 break-all font-mono text-[13px] text-[var(--pl-text-main)]">
                {analysis.asciiSkeleton}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">
                Confusable glyphs
              </dt>
              <dd className="mt-1 font-mono text-[13px] font-semibold text-[var(--pl-text-main)] tabular-nums">
                {analysis.confusables.length === 0
                  ? '0 (Pure ASCII)'
                  : `${analysis.confusables.length} detected`}
              </dd>
            </div>
          </dl>

          {analysis.confusables.length > 0 && (
            <div className="border-b border-white/[0.08] bg-[#FF6B5E]/[0.06] px-4 py-3.5 sm:px-5">
              <p className="font-mono text-[11px] font-semibold text-[#FF7E73]">
                Spoofed Unicode characters
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {analysis.confusables.map((c) => (
                  <span
                    key={`${c.index}-${c.codePoint}`}
                    className="rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2.5 py-1 font-mono text-[11px] text-[#FF7E73]"
                  >
                    &ldquo;{c.char}&rdquo; · {c.codePoint} ({c.script}) → looks like &ldquo;
                    {c.looksLike}&rdquo;
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="border-b border-white/[0.08] p-4 sm:p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pl-accent)]">
              Closest monitored Indian brands
            </p>
            <div className="mt-2.5 space-y-2">
              {analysis.closestMatches.map((match) => (
                <div
                  key={match.brand}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--pl-text-main)]">
                      {match.brand}{' '}
                      <span className="font-mono text-[11px] font-normal text-[var(--pl-text-body)]">
                        ({match.officialDomain})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--pl-text-body)]">{match.reason}</p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      analysis.isOfficialMatch && match.distance === 0
                        ? 'border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]'
                        : match.distance <= 1
                          ? 'border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]'
                          : match.distance === 2
                            ? 'border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]'
                            : 'border-white/[0.1] bg-[var(--pl-panel-bg)] text-[var(--pl-text-body)]'
                    }`}
                  >
                    Edit distance: {match.distance}
                  </span>
                </div>
              ))}
            </div>
          </div>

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

          <ToolWhatToDo verdict={analysis.verdict} context="lookalike" />
        </div>
      )}
    </div>
  );
}
