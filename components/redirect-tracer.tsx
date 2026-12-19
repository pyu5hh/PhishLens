'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  Check,
  Copy,
  Loader2,
  Route,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ToolEmptyState, ToolSampleChips } from '@/components/tool-modal';
import { defangForHistory, recordHistoryEntry } from '@/hooks/use-history';

interface TraceHop {
  step: number;
  url: string;
  host: string;
  protocol: string;
  status: number;
  statusText: string;
  durationMs: number;
  isRedirect: boolean;
  isShortener: boolean;
  crossDomain: boolean;
  downgradedToHttp: boolean;
  error?: string;
}

interface TraceResponse {
  hops: TraceHop[];
  finalUrl: string;
  totalHops: number;
  redirectCount: number;
  crossedDomains: boolean;
  downgradedToHttp: boolean;
  startedWithShortener: boolean;
  loopDetected: boolean;
  truncated: boolean;
  timestamp: string;
}

export const TRACE_EXAMPLES = [
  { label: 'Wikipedia redirect', value: 'wikipedia.org' },
  { label: 'GitHub short domain', value: 'git.io' },
];

const TRACE_EMPTY_STATE =
  'Your hop-by-hop redirect chain will appear here: status codes, cross-domain jumps, and the true final destination.';

function defang(value: string): string {
  try {
    const parsed = new URL(value);
    const proto = parsed.protocol === 'https:' ? 'hxxps://' : 'hxxp://';
    return `${proto}${parsed.host.replace(/\./g, '[.]')}${parsed.pathname}${parsed.search}`;
  } catch {
    return value.replace(/\./g, '[.]');
  }
}

interface RedirectTracerProps {
  onFocusChange?: (focused: boolean) => void;
  onDeepScanUrl?: (url: string) => void;
}

export function RedirectTracer({ onFocusChange, onDeepScanUrl }: RedirectTracerProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const runTrace = async (target: string) => {
    const cleaned = target.trim();
    if (!cleaned) {
      setError('Enter a shortener or URL first so we can trace its hops.');
      return;
    }
    setInput(cleaned);
    setLoading(true);
    setError(null);
    setTrace(null);
    try {
      const res = await fetch('/api/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleaned }),
      });
      const data = (await res.json()) as TraceResponse | { error: string };
      if (!res.ok || 'error' in data) {
        setError('error' in data ? data.error : 'Could not trace that URL.');
        return;
      }
      setTrace(data);
      const firstHost = data.hops[0]?.host || cleaned;
      const lastHost = data.hops[data.hops.length - 1]?.host || firstHost;
      const hopText = `${data.totalHops} hop${data.totalHops === 1 ? '' : 's'}`;
      const routeSummary =
        firstHost === lastHost
          ? `${defangForHistory(firstHost, 72)} (${hopText})`
          : `${defangForHistory(firstHost, 38)} → ${defangForHistory(lastHost, 38)} (${hopText})`;
      const verdict =
        data.downgradedToHttp || data.loopDetected
          ? 'high-risk'
          : data.crossedDomains || data.startedWithShortener
            ? 'suspicious'
            : 'safe';
      const verdictLabel = data.downgradedToHttp
        ? 'HTTP downgrade'
        : data.loopDetected
          ? 'Redirect loop'
          : data.crossedDomains
            ? 'Cross-domain'
            : data.redirectCount > 0
              ? 'Same-domain redirect'
              : 'Direct';
      recordHistoryEntry({
        tool: 'redirect',
        summary: routeSummary,
        score: null,
        verdict,
        verdictLabel,
        timestamp: data.timestamp,
      });
    } catch {
      setError('Could not reach the server-side tracer. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyTrace = async () => {
    if (!trace) return;
    const lines = [
      'PhishLens Redirect Chain Report',
      `Total Hops: ${trace.totalHops} (${trace.redirectCount} redirect${trace.redirectCount === 1 ? '' : 's'})`,
      `Crossed Domains: ${trace.crossedDomains ? 'Yes' : 'No'}`,
      `HTTP Downgrade: ${trace.downgradedToHttp ? 'Yes' : 'No'}`,
      ...trace.hops.map(
        (h) =>
          `Hop ${String(h.step).padStart(2, '0')} [${h.status || h.statusText}]: ${defang(h.url)}`,
      ),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full text-left">
      <label
        htmlFor="redirect-trace-input"
        className="block text-sm font-medium text-[var(--pl-text-main)]"
      >
        Shortened URL or redirect link
      </label>
      <p id="redirect-trace-help" className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
        Paste a bit.ly, t.co, or any link to inspect every redirect hop safely without opening it.
      </p>

      <form
        noValidate
        className="mt-3 flex w-full flex-col gap-2.5 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          runTrace(input);
        }}
      >
        <Input
          id="redirect-trace-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          placeholder="bit.ly/example, t.co/..., or any shortened URL"
          aria-describedby="redirect-trace-help"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[var(--pl-panel-bg)] px-3.5 font-mono text-xs text-[var(--pl-text-main)] shadow-none placeholder:text-[#6E7B73] focus-visible:border-[var(--pl-accent)] focus-visible:ring-2 focus-visible:ring-[#4ADE80]/30 sm:text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--pl-accent)] px-5 text-sm font-semibold text-[#0A0E0C] transition-colors hover:bg-[#5ee590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pl-card-bg)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
          ) : (
            <Route className="h-4 w-4" strokeWidth={2} />
          )}
          {loading ? 'Tracing...' : 'Trace hops'}
        </button>
      </form>

      <ToolSampleChips samples={TRACE_EXAMPLES} onSelect={runTrace} disabled={loading} />

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-sm text-[#FF7E73]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{error}</span>
        </div>
      )}

      {!trace && !error && !loading && <ToolEmptyState text={TRACE_EMPTY_STATE} />}

      {trace && (
        <div className="animate-page-in mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)]">
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                    trace.downgradedToHttp || trace.loopDetected
                      ? 'border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]'
                      : trace.crossedDomains || trace.startedWithShortener
                        ? 'border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]'
                        : 'border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]'
                  }`}
                >
                  {trace.totalHops} hop{trace.totalHops === 1 ? '' : 's'} · {trace.redirectCount}{' '}
                  redirect{trace.redirectCount === 1 ? '' : 's'}
                </span>
                {trace.crossedDomains && (
                  <span className="rounded-md border border-[#F5B544]/35 bg-[#F5B544]/[0.12] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F5B544]">
                    Cross-domain jump
                  </span>
                )}
                {trace.downgradedToHttp && (
                  <span className="rounded-md border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FF7E73]">
                    HTTPS → HTTP downgrade
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-[var(--pl-text-body)]">
                Resolved server-side without loading scripts or exposing your IP.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {onDeepScanUrl && trace.finalUrl && (
                <button
                  type="button"
                  onClick={() => onDeepScanUrl(trace.finalUrl)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--pl-accent)] px-3 text-xs font-semibold text-[#0A0E0C] transition-colors hover:bg-[#5ee590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
                >
                  <ScanLine className="h-3.5 w-3.5" strokeWidth={2} />
                  Scan final URL
                </button>
              )}
              <button
                type="button"
                onClick={copyTrace}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[var(--pl-subpanel-bg)] px-3 text-xs font-medium text-[var(--pl-text-main)] transition-colors hover:border-[#4ADE80]/50 hover:text-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--pl-accent)]" strokeWidth={1.8} />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                )}
                {copied ? 'Copied' : 'Copy defanged trace'}
              </button>
            </div>
          </div>

          <ol className="space-y-2 p-4 sm:p-5">
            {trace.hops.map((hop, idx) => {
              const isFinal = idx === trace.hops.length - 1;
              const statusTone =
                hop.error || hop.downgradedToHttp
                  ? 'border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.12] text-[#FF7E73]'
                  : hop.isRedirect
                    ? 'border-[#F5B544]/35 bg-[#F5B544]/[0.12] text-[#F5B544]'
                    : 'border-[#43D17C]/35 bg-[#43D17C]/[0.12] text-[#4ADE80]';

              return (
                <li key={`${hop.step}-${hop.url}`}>
                  <div className="rounded-xl border border-white/[0.08] bg-[var(--pl-subpanel-bg)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--pl-accent)] tabular-nums">
                          Hop {String(hop.step).padStart(2, '0')}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${statusTone}`}
                        >
                          {hop.status ? `${hop.status} ${hop.statusText}` : hop.statusText}
                        </span>
                        {hop.isShortener && (
                          <span className="rounded-md border border-[#F5B544]/35 bg-[#F5B544]/[0.12] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F5B544]">
                            URL shortener
                          </span>
                        )}
                        {hop.crossDomain && (
                          <span className="rounded-md border border-white/[0.1] bg-[var(--pl-panel-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--pl-text-body)]">
                            New host
                          </span>
                        )}
                        {isFinal && !hop.error && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#43D17C]/35 bg-[#43D17C]/[0.12] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4ADE80]">
                            <ShieldCheck className="h-3 w-3" strokeWidth={1.8} />
                            Final destination
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--pl-text-body)] tabular-nums">
                        {hop.durationMs} ms
                      </span>
                    </div>
                    <p className="mt-2 break-all font-mono text-xs leading-5 text-[var(--pl-text-main)]">
                      {defang(hop.url)}
                    </p>
                    {hop.error && <p className="mt-1.5 text-xs text-[#FF7E73]">{hop.error}</p>}
                  </div>
                  {!isFinal && (
                    <div className="flex justify-center py-1 text-[var(--pl-text-body)]">
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
