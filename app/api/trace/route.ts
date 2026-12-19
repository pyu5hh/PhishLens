import { NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { z } from 'zod';
import {
  NO_STORE_HEADERS,
  checkRateLimit,
  checkSameOrigin,
  isBodyTooLarge,
} from '@/lib/security/api-guard';

const TraceRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Enter a URL to trace.')
    .max(2048, 'URL is too long.')
    .refine((val) => !/[\u0000-\u001F\u007F]/.test(val), 'URL contains invalid control characters.'),
});

const MAX_HOPS = 10;
const HOP_TIMEOUT_MS = 5000;

const KNOWN_SHORTENERS = new Set([
  'bit.ly',
  't.co',
  'tinyurl.com',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'v.gd',
  'ow.ly',
  'goo.gl',
  'shorturl.at',
  'amzn.to',
  'lnkd.in',
  'buff.ly',
  'tiny.cc',
  'rebrand.ly',
  's.id',
  'wa.me',
]);

export interface TraceHop {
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

const MULTI_PART_TLDS = new Set([
  'co.in',
  'org.in',
  'gov.in',
  'ac.in',
  'net.in',
  'nic.in',
  'res.in',
  'edu.in',
  'co.uk',
  'org.uk',
  'gov.uk',
  'ac.uk',
  'com.au',
  'org.au',
  'gov.au',
  'co.jp',
  'com.sg',
  'com.br',
]);

function getRegistrableDomain(host: string): string {
  const clean = host.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!clean || isIP(clean)) return clean;
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return `${parts[parts.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

function isCrossDomainHop(prevHost: string | null, nextHost: string): boolean {
  if (!prevHost) return false;
  return getRegistrableDomain(prevHost) !== getRegistrableDomain(nextHost);
}

function isPrivateIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertSafeTarget(parsed: URL): Promise<void> {
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs can be traced.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials cannot be traced.');
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only standard web ports (80 and 443) can be traced.');
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Local or internal addresses cannot be traced.');
  }
  if (isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Private or reserved IP addresses are blocked for safety.');
    }
    return;
  }
  const records = await lookup(host, { all: true });
  if (records.length === 0) {
    throw new Error(`Could not resolve DNS for ${host}.`);
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error(`Blocked redirect to private network address (${host}).`);
    }
  }
}

export async function POST(request: Request) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const rate = checkRateLimit(request, 'api-trace', 15, 60_000);
  const responseHeaders = { ...NO_STORE_HEADERS, ...rate.headers };
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many trace requests. Please wait ${rate.retryAfterSec}s and try again.` },
      { status: 429, headers: responseHeaders },
    );
  }

  if (isBodyTooLarge(request, 16_384)) {
    return NextResponse.json(
      { error: 'Request payload is too large.' },
      { status: 413, headers: responseHeaders },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: responseHeaders },
    );
  }

  const parsedBody = TraceRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: parsedBody.error.issues[0]?.message ?? 'Invalid URL.' },
      { status: 400, headers: responseHeaders },
    );
  }

  let raw = parsedBody.data.url.replace(/\[\.\]/g, '.').replace(/^hxxp(s?):\/\//i, 'http$1://');
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }

  let currentUrl: URL;
  try {
    currentUrl = new URL(raw);
  } catch {
    return NextResponse.json(
      { error: 'Could not parse that URL. Check the format and try again.' },
      { status: 400, headers: responseHeaders },
    );
  }

  const hops: TraceHop[] = [];
  const visited = new Set<string>();
  let loopDetected = false;
  let truncated = false;
  let previousHost: string | null = null;
  let previousProtocol: string | null = null;

  for (let step = 1; step <= MAX_HOPS; step++) {
    const href = currentUrl.toString();
    if (visited.has(href)) {
      loopDetected = true;
      break;
    }
    visited.add(href);

    try {
      await assertSafeTarget(currentUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Target blocked for safety.';
      if (hops.length === 0) {
        return NextResponse.json({ error: message }, { status: 400, headers: responseHeaders });
      }
      hops.push({
        step,
        url: href,
        host: currentUrl.hostname.toLowerCase(),
        protocol: currentUrl.protocol.replace(':', ''),
        status: 0,
        statusText: 'Blocked',
        durationMs: 0,
        isRedirect: false,
        isShortener: KNOWN_SHORTENERS.has(currentUrl.hostname.toLowerCase()),
        crossDomain: isCrossDomainHop(previousHost, currentUrl.hostname.toLowerCase()),
        downgradedToHttp: previousProtocol === 'https:' && currentUrl.protocol === 'http:',
        error: message,
      });
      break;
    }

    const host = currentUrl.hostname.toLowerCase();
    const isShortener = KNOWN_SHORTENERS.has(host);
    const crossDomain = isCrossDomainHop(previousHost, host);
    const downgradedToHttp = previousProtocol === 'https:' && currentUrl.protocol === 'http:';
    const startedAt = Date.now();

    try {
      const res = await fetch(href, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(HOP_TIMEOUT_MS),
        headers: {
          'User-Agent': 'PhishLens-RedirectTracer/1.0',
          Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        },
      });
      const durationMs = Date.now() - startedAt;
      // Discard body immediately — never buffer or execute untrusted payloads
      await res.body?.cancel().catch(() => undefined);

      const location = res.headers.get('location');
      const isRedirect = res.status >= 300 && res.status < 400 && Boolean(location);

      hops.push({
        step,
        url: href,
        host,
        protocol: currentUrl.protocol.replace(':', ''),
        status: res.status,
        statusText: res.statusText || (isRedirect ? 'Redirect' : 'OK'),
        durationMs,
        isRedirect,
        isShortener,
        crossDomain,
        downgradedToHttp,
      });

      if (!isRedirect || !location) {
        break;
      }

      previousHost = host;
      previousProtocol = currentUrl.protocol;

      try {
        currentUrl = new URL(location, currentUrl);
      } catch {
        break;
      }

      if (step === MAX_HOPS) {
        truncated = true;
      }
    } catch (err) {
      const durationMs = Date.now() - startedAt;
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      hops.push({
        step,
        url: href,
        host,
        protocol: currentUrl.protocol.replace(':', ''),
        status: 0,
        statusText: isTimeout ? 'Timeout' : 'Unreachable',
        durationMs,
        isRedirect: false,
        isShortener,
        crossDomain,
        downgradedToHttp,
        error: isTimeout
          ? 'Host did not respond within 5 seconds.'
          : 'Could not connect to this host from the server.',
      });
      break;
    }
  }

  const finalHop = hops[hops.length - 1];
  const uniqueHosts = new Set(hops.map((h) => h.host));

  return NextResponse.json(
    {
      hops,
      finalUrl: finalHop?.url ?? raw,
      totalHops: hops.length,
      redirectCount: hops.filter((h) => h.isRedirect).length,
      crossedDomains: uniqueHosts.size > 1,
      downgradedToHttp: hops.some((h) => h.downgradedToHttp),
      startedWithShortener: hops[0]?.isShortener ?? false,
      loopDetected,
      truncated,
      timestamp: new Date().toISOString(),
    },
    { headers: responseHeaders },
  );
}
