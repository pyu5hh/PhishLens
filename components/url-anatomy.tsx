import type { CheckResult } from '@/lib/phishing/types';

interface URLAnatomyProps {
  url: string;
  checks: CheckResult[];
}

function statusFor(checks: CheckResult[], id: string): 'neutral' | 'warn' | 'fail' {
  const status = checks.find((check) => check.id === id)?.status;
  return status === 'fail' ? 'fail' : status === 'warn' ? 'warn' : 'neutral';
}

function tone(status: 'neutral' | 'warn' | 'fail'): string {
  if (status === 'fail') return 'border-[#4f2224] bg-[#261213] text-[#f07570]';
  if (status === 'warn') return 'border-[#4a3918] bg-[#241d0f] text-[#eab85c]';
  return 'border-white/[0.08] bg-[#161b24] text-[#f3f5f7]';
}

export function URLAnatomy({ url, checks }: URLAnatomyProps) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const labels = parsed.hostname.split('.').filter(Boolean);
  const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(parsed.hostname);
  const rootDomain = isIp || labels.length < 2 ? parsed.hostname : labels.slice(-2).join('.');
  const subdomain = isIp || labels.length < 3 ? '' : labels.slice(0, -2).join('.');
  const pathQuery = `${parsed.pathname}${parsed.search}${parsed.hash}` || '/';
  const protocolStatus = parsed.protocol === 'http:' ? 'fail' : 'neutral';
  const subdomainStatus = statusFor(checks, 'brand') !== 'neutral' ? statusFor(checks, 'brand') : statusFor(checks, 'subdomains');
  const rootStatus = isIp ? 'fail' : statusFor(checks, 'tld');
  const pathStatus = statusFor(checks, 'url-length');

  const parts = [
    { label: 'Protocol', value: parsed.protocol.replace(':', ''), status: protocolStatus },
    { label: 'Subdomain', value: subdomain || '—', status: subdomainStatus },
    { label: 'Root domain', value: rootDomain, status: rootStatus },
    { label: 'Path & query', value: pathQuery, status: pathStatus },
  ] as const;

  return (
    <div className="border-t border-white/[0.08] px-6 py-5 sm:px-8">
      <p className="font-mono text-xs font-medium text-[#6fd396]">URL X-Ray</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {parts.map((part) => (
          <div key={part.label} className={`max-w-full rounded-lg border px-3 py-2 ${tone(part.status)}`}>
            <p className="font-mono text-[10px] opacity-65">{part.label}</p>
            <p className="mt-1 max-w-[260px] break-all font-mono text-xs">{part.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-[#9ba3af]">
        True root domain: <span className="font-mono font-medium text-[#f3f5f7]">{rootDomain}</span>. This is the domain that actually controls the destination.
      </p>
    </div>
  );
}
