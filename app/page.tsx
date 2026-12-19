'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  Copy,
  CheckCircle2,
  Loader2,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { RiskGauge } from '@/components/risk-gauge';
import { HeroSection } from '@/components/hero-section';
import { ScannerBento, type ScannerToolId } from '@/components/scanner-bento';
import { HowItWorks } from '@/components/how-it-works';
import { ThreatOrbit } from '@/components/threat-orbit';
import { ToolEmptyState, ToolModal, ToolSampleChips, ToolWhatToDo } from '@/components/tool-modal';
import { QRScanner } from '@/components/qr-scanner';
import { UPIChecker } from '@/components/upi-checker';
import { MessageScanner } from '@/components/message-scanner';
import { LookalikeChecker } from '@/components/lookalike-checker';
import { RedirectTracer } from '@/components/redirect-tracer';
import { URLAnatomy } from '@/components/url-anatomy';
import { useHistory } from '@/hooks/use-history';
import { VERDICT_LABEL, type CheckResult, type ScanResponse } from '@/lib/phishing/types';
import { STATUS_META, VERDICT_THEME } from '@/lib/phishing/theme';

const EXAMPLES = [
  { label: 'Safe', url: 'https://en.wikipedia.org/wiki/Phishing' },
  { label: 'Suspicious', url: 'http://wellsfargo.com.secure-login.xyz/verify/account?id=83291' },
  { label: 'High Risk', url: 'http://192.168.1.44@paypal.com.login-verify.secure-accounts.tk/webscr?cmd=update' },
];

const STATUS_STEPS = [
  'Analyzing URL structure...',
  'Checking heuristics & spoofing...',
  'Finalizing verdict...',
];

function defangUrl(value: string): string {
  const parsed = new URL(value);
  const protocol = parsed.protocol === 'https:' ? 'hxxps://' : 'hxxp://';
  const credentials = parsed.username
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@`
    : '';
  const host = parsed.host.replace(/\./g, '[.]');
  return `${protocol}${credentials}${host}${parsed.pathname}${parsed.search}${parsed.hash}`;
}

const CHECK_STATUS_ICON: Record<CheckResult['status'], typeof CheckCircle2> = {
  pass: CheckCircle2,
  warn: TriangleAlert,
  fail: XCircle,
};

const CHECK_LABEL: Record<string, string> = {
  https: 'SSL / HTTPS',
  'raw-ip': 'IP host',
  'url-length': 'URL length',
  subdomains: 'Subdomains',
  'at-symbol': "'@' symbol trick",
  punycode: 'Punycode',
  tld: 'Suspicious TLD',
  brand: 'Brand impersonation',
};





function Skeleton({ status }: { status: string }) {
  return (
    <div className="space-y-5" aria-label="Scanning" aria-live="polite">
      <div className="scan-shimmer rounded-2xl border border-[#30363d] bg-[#0d1117] p-7">
        <div className="flex flex-col items-center gap-4">
          <div className="h-[164px] w-[164px] rounded-full border-[10px] border-[#30363d]" />
          <div className="h-6 w-28 rounded-md bg-[#161b22]" />
          <p className="animate-page-in text-xs font-medium text-[#6fd396]">{status}</p>
          <div className="h-3 w-48 rounded bg-[#161b22]" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="rounded-xl border border-[#30363d] bg-[#0d1117] p-4">
            <div className="h-4 w-2/3 rounded bg-[#161b22]" />
            <div className="mt-3 h-3 w-full rounded bg-[#161b22]/70" />
            <div className="mt-2 h-3 w-4/5 rounded bg-[#161b22]/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ScannerView() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [scanStatusIndex, setScanStatusIndex] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [activeTool, setActiveTool] = useState<ScannerToolId | null>(null);
  const [copied, setCopied] = useState(false);
  const history = useHistory();
  const searchParams = useSearchParams();

  const openTool = (tool: ScannerToolId) => {
    setActiveTool(tool);
    setShieldActive(true);
  };

  const closeModal = () => {
    setActiveTool(null);
    if (!loading) setShieldActive(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  useEffect(() => {
    const target = searchParams.get('url');
    if (target && !result && !loading) {
      openTool('url');
      setUrl(target);
      scan(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const scan = async (target: string) => {
    const cleaned = target.trim();
    if (!cleaned) {
      setError('Enter a URL to scan first.');
      return;
    }
    setUrl(cleaned);
    setLoading(true);
    setError(null);
    setResult(null);
    setScanStatusIndex(0);
    setShieldActive(true);
    const startedAt = Date.now();
    const statusTimer = window.setInterval(() => {
      setScanStatusIndex((current) => Math.min(current + 1, STATUS_STEPS.length - 1));
    }, 650);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleaned }),
      });
      const data = (await res.json()) as ScanResponse | { error: string };
      if (!res.ok || 'error' in data) {
        setError('error' in data ? data.error : 'Something went wrong while scanning.');
        return;
      }
      const minimumScanTime = 1700;
      const remainingTime = Math.max(0, minimumScanTime - (Date.now() - startedAt));
      if (remainingTime > 0) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, remainingTime));
      }
      setResult(data);
      history.add({
        url: data.url,
        score: data.score,
        verdict: data.verdict,
        timestamp: data.timestamp,
      });
    } catch {
      setError('Could not reach the scanning service. Please try again.');
    } finally {
      window.clearInterval(statusTimer);
      setLoading(false);
    }
  };

  const copyReport = async () => {
    if (!result) return;
    const flaggedSignals = result.checks
      .filter((check) => check.status !== 'pass')
      .map((check) => CHECK_LABEL[check.id] ?? check.label)
      .join(', ') || 'None';
    const report = [
      'PhishLens Threat Report',
      `Verdict: ${VERDICT_LABEL[result.verdict]}`,
      `Risk Score: ${result.score}/100`,
      `Defanged URL: ${defangUrl(result.url)}`,
      `Flagged Signals: ${flaggedSignals}`,
      `Timestamp: ${result.timestamp}`,
    ].join('\n');
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const theme = result ? VERDICT_THEME[result.verdict] : null;
  const isShielded = Boolean(activeTool) || shieldActive || loading;
  const counts = result
    ? {
        pass: result.checks.filter((c) => c.status === 'pass').length,
        warn: result.checks.filter((c) => c.status === 'warn').length,
        fail: result.checks.filter((c) => c.status === 'fail').length,
      }
    : null;

  const TOOL_META: Record<
    ScannerToolId,
    { eyebrow: string; label: string; subtitle: string; privacyNote?: string }
  > = {
    url: {
      eyebrow: '01 · URL X-Ray',
      label: 'Scan a Link',
      subtitle: 'Inspect the real domain, subdomains, and 8 phishing signals without opening the page.',
    },
    qr: {
      eyebrow: '02 · Quishing Guard',
      label: 'Upload QR',
      subtitle: 'Decode QR screenshots locally to inspect hidden links or UPI payment requests.',
    },
    upi: {
      eyebrow: '03 · Payment Safety',
      label: 'UPI Check',
      subtitle: 'Verify the UPI handle, impersonation words and pre-filled amount before paying.',
    },
    message: {
      eyebrow: '04 · Banking Scam Shield',
      label: 'WhatsApp Fraud',
      subtitle: 'Check suspicious WhatsApp or SMS messages for urgency traps, OTP asks, and .apk files.',
    },
    lookalike: {
      eyebrow: '05 · IDN & Typosquat',
      label: 'Lookalike Check',
      subtitle: 'Spot disguised Unicode letters and lookalike domains mimicking Indian banks or UPI apps.',
    },
    redirect: {
      eyebrow: '06 · Hop Tracer',
      label: 'Redirect Tracer',
      subtitle: 'Expand short links and inspect every redirect hop safely without visiting the page.',
      privacyNote: 'Traced safely server-side without loading scripts or exposing your IP. Nothing is stored.',
    },
  };

  return (
    <main className="sy-grid min-h-screen overflow-x-clip bg-[#000000] text-[#f3f5f7]">
      <HeroSection protectedMode={isShielded} />

      {/* Second page: BlackPlus-inspired floating 6-card Bento Showcase */}
      <ScannerBento onSelectTool={openTool} />

      {/* Shared Evidence-Inspection Popup Shell for All 6 Tools */}
      {activeTool && (
        <ToolModal
          eyebrow={TOOL_META[activeTool].eyebrow}
          title={TOOL_META[activeTool].label}
          description={TOOL_META[activeTool].subtitle}
          privacyNote={TOOL_META[activeTool].privacyNote}
          onClose={closeModal}
        >
          {activeTool === 'url' && (
            <div className="w-full text-left">
              <label
                htmlFor="url-scan-input"
                className="block text-sm font-medium text-[var(--pl-text-main)]"
              >
                Website link to inspect
              </label>
              <p id="url-scan-help" className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
                Paste any link from SMS, WhatsApp, email, or social media. PhishLens will not open it.
              </p>
              <form
                noValidate
                className="mt-3 flex w-full flex-col gap-2.5 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  scan(url);
                }}
              >
                <Input
                  id="url-scan-input"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://paste-a-link-to-check.com"
                  aria-describedby="url-scan-help"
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
                    <ScanLine className="h-4 w-4" strokeWidth={2} />
                  )}
                  {loading ? 'Scanning...' : 'Scan link'}
                </button>
              </form>
              <ToolSampleChips
                samples={EXAMPLES.map((ex) => ({ label: ex.label, value: ex.url }))}
                onSelect={scan}
                disabled={loading}
              />
              {error && (
                <div
                  role="alert"
                  className="mt-4 flex w-full items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-left text-sm text-[#FF7E73]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>{error}</span>
                </div>
              )}
              {!result && !loading && !error && (
                <ToolEmptyState text="Your breakdown will appear here: protocol, spoofed subdomains, true root domain, and 8 phishing checks." />
              )}
            </div>
          )}

          {activeTool === 'qr' && (
            <QRScanner
              onUrlDetected={(payload) => {
                setUrl(payload);
                scan(payload);
              }}
            />
          )}

          {activeTool === 'upi' && <UPIChecker onFocusChange={setShieldActive} />}

          {activeTool === 'message' && (
            <MessageScanner
              onFocusChange={setShieldActive}
              onDeepScanUrl={(extractedUrl) => {
                openTool('url');
                setUrl(extractedUrl);
                scan(extractedUrl);
              }}
            />
          )}

          {activeTool === 'lookalike' && <LookalikeChecker onFocusChange={setShieldActive} />}

          {activeTool === 'redirect' && (
            <RedirectTracer
              onFocusChange={setShieldActive}
              onDeepScanUrl={(finalUrl) => {
                openTool('url');
                setUrl(finalUrl);
                scan(finalUrl);
              }}
            />
          )}

          {(activeTool === 'url' || activeTool === 'qr') && loading && (
            <div className="mt-5">
              <Skeleton status={STATUS_STEPS[scanStatusIndex]} />
            </div>
          )}

          {(activeTool === 'url' || activeTool === 'qr') && !loading && result && theme && (
            <div className="animate-page-in mt-5" id="verification-result">
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)]">
                <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:p-5">
                  <RiskGauge score={result.score} stroke={theme.stroke} />
                  <div className="flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${theme.badge}`}>
                        {VERDICT_LABEL[result.verdict]}
                      </span>
                      <span className="font-mono text-xs text-[var(--pl-text-body)] tabular-nums">
                        {counts?.pass} of {result.checks.length} signals passed
                      </span>
                    </div>
                    <p className="mt-2 break-all font-mono text-xs text-[var(--pl-text-main)]">
                      {defangUrl(result.url)}
                    </p>
                    <p className="mt-2 max-w-md text-xs leading-5 text-[var(--pl-text-body)] sm:text-sm">
                      {result.verdict === 'safe'
                        ? 'No meaningful phishing signals were found in this address.'
                        : result.verdict === 'suspicious'
                          ? 'A few details deserve caution before you continue.'
                          : 'Several signals match patterns commonly used by phishing pages.'}
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11px] text-[var(--pl-text-body)]">
                        {result.threatApi.message}
                      </p>
                      <button
                        type="button"
                        onClick={copyReport}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[var(--pl-subpanel-bg)] px-3 text-xs font-medium text-[var(--pl-text-main)] transition-colors hover:border-[#4ADE80]/50 hover:text-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[var(--pl-accent)]" strokeWidth={1.8} />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                        )}
                        {copied ? 'Copied' : 'Copy safe report'}
                      </button>
                    </div>
                  </div>
                </div>
                <URLAnatomy url={result.url} checks={result.checks} />
                <div className="grid border-t border-white/[0.08] text-left sm:grid-cols-2">
                  {result.checks.map((check, index) => {
                    const Icon = CHECK_STATUS_ICON[check.status];
                    const meta = STATUS_META[check.status];
                    return (
                      <div
                        key={check.id}
                        className={`animate-page-in border-b border-white/[0.08] p-4 ${index % 2 === 0 ? 'sm:border-r' : ''}`}
                        style={{ animationDelay: `${index * 40}ms` }}
                      >
                        <div className="flex items-start gap-2.5">
                          <Icon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${meta.color}`}
                            strokeWidth={1.75}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[var(--pl-text-main)]">
                                {CHECK_LABEL[check.id] ?? check.label}
                              </p>
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.bg} ${meta.color}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
                              {check.explanation}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <ToolWhatToDo verdict={result.verdict} />
              </div>
            </div>
          )}
        </ToolModal>
      )}

      <HowItWorks />

      <ThreatOrbit onSelectTool={openTool} />

      <footer className="mx-auto flex max-w-6xl flex-col gap-6 border-t border-[#30363d]/60 px-6 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold tracking-[-0.02em] text-[#f3f5f7]"><ShieldCheck className="h-4 w-4 text-[#6fd396]" strokeWidth={1.6} /> PhishLens</p>
          <p className="mt-2 max-w-md text-xs leading-5 text-[#9ba3af]">A lightweight link check for moments when something feels off. Never share sensitive information based on a scan alone.</p>
        </div>
        <p className="flex items-start gap-2 text-xs text-[#646d7a]"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} /> Heuristics are guidance, not a guarantee.</p>
      </footer>
    </main>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={null}>
      <ScannerView />
    </Suspense>
  );
}
