import { NextRequest, NextResponse } from 'next/server';
import { isIP } from 'node:net';
import { z } from 'zod';
import { runHeuristics } from '@/lib/phishing/heuristics';
import { queryThreatApi } from '@/lib/phishing/threat-api';
import { getVerdict, type ScanResponse } from '@/lib/phishing/types';
import {
  NO_STORE_HEADERS,
  checkRateLimit,
  checkSameOrigin,
  isBodyTooLarge,
} from '@/lib/security/api-guard';

const ScanRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Please enter a URL to scan.')
    .max(2048, 'URL is too long (max 2,048 characters).')
    .refine((val) => !/[\u0000-\u001F\u007F]/.test(val), 'URL contains invalid control characters.'),
});

function isPrivateHost(rawHost: string): boolean {
  const h = rawHost.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) {
    return true;
  }

  const ipVersion = isIP(h);
  if (ipVersion === 4) {
    const parts = h.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n > 255)) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (ipVersion === 6) {
    if (h === '::1' || h === '::') return true;
    if (h.startsWith('fc') || h.startsWith('fd')) return true;
    if (h.startsWith('fe8') || h.startsWith('fe9') || h.startsWith('fea') || h.startsWith('feb')) return true;
    if (h.startsWith('::ffff:')) {
      return isPrivateHost(h.slice(7));
    }
    return false;
  }

  return false;
}

export async function POST(req: NextRequest) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const rate = checkRateLimit(req, 'api-scan', 30, 60_000);
  const responseHeaders = { ...NO_STORE_HEADERS, ...rate.headers };
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many scan requests. Please wait ${rate.retryAfterSec}s and try again.` },
      { status: 429, headers: responseHeaders },
    );
  }

  if (isBodyTooLarge(req, 16_384)) {
    return NextResponse.json(
      { error: 'Request payload is too large.' },
      { status: 413, headers: responseHeaders },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body. Expected JSON with a "url" field.' },
      { status: 400, headers: responseHeaders },
    );
  }

  const parsed = ScanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please enter a valid URL to scan.' },
      { status: 400, headers: responseHeaders },
    );
  }

  let url: URL;
  try {
    url = new URL(parsed.data.url);
  } catch {
    return NextResponse.json(
      { error: 'That is not a valid URL. Include the full address, e.g. https://example.com' },
      { status: 400, headers: responseHeaders },
    );
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return NextResponse.json(
      { error: 'Only http:// or https:// URLs can be scanned.' },
      { status: 400, headers: responseHeaders },
    );
  }

  if (isPrivateHost(url.hostname)) {
    return NextResponse.json(
      { error: 'Private, local, and internal network addresses cannot be scanned.' },
      { status: 400, headers: responseHeaders },
    );
  }

  const checks = runHeuristics(url);

  let score = checks.reduce((sum, check) => {
    if (check.status === 'fail') return sum + 22;
    if (check.status === 'warn') return sum + 10;
    return sum;
  }, 0);

  const threatApi = await queryThreatApi(url);
  if (threatApi.status === 'flagged') {
    score = Math.max(score, threatApi.score);
  }

  score = Math.min(100, score);

  const response: ScanResponse = {
    url: url.href,
    score,
    verdict: getVerdict(score),
    checks,
    timestamp: new Date().toISOString(),
    threatApi: {
      enabled: threatApi.status !== 'skipped',
      status: threatApi.status,
      message: threatApi.message,
    },
  };

  return NextResponse.json(response, { headers: responseHeaders });
}
