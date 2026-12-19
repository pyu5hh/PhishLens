import { analyzeUpi, type UpiAnalysis } from './upi';

export type MessageStatus = 'pass' | 'warn' | 'fail';
export type MessageVerdict = 'safe' | 'suspicious' | 'high-risk';

export interface MessageCheck {
  id: string;
  label: string;
  status: MessageStatus;
  explanation: string;
}

export interface MessageAnalysis {
  rawMessage: string;
  score: number;
  verdict: MessageVerdict;
  extractedUrls: string[];
  extractedUpis: UpiAnalysis[];
  matchedPhrases: string[];
  hasApkMention: boolean;
  checks: MessageCheck[];
}

const URGENCY_PATTERNS = [
  'within 2 hours', 'within 24 hours', 'immediately', 'urgent', 'last warning',
  'final notice', 'expire today', 'expiring today', 'will be blocked', 'has been blocked',
  'account blocked', 'account suspended', 'will be suspended', 'deactivated',
  'disconnected tonight', 'legal action', 'arrest warrant', 'digital arrest', 'act now',
];

const BANKING_IMPERSONATION = [
  'sbi', 'yono', 'hdfc', 'icici', 'axis bank', 'pnb', 'kotak', 'rbi', 'reserve bank',
  'kyc', 'pan card', 'pan update', 'aadhaar', 'aadhar', 'netbanking', 'credit card',
  'debit card', 'reward points', 'redeem points', 'cashback', 'electricity bill',
  'challan', 'rto', 'trai', 'customs', 'fedex', 'dhl', 'income tax', 'refund',
];

const HARVESTING_PATTERNS = [
  'otp', 'upi pin', 'mpin', 'cvv', 'atm pin', 'password', 'share screen',
  'anydesk', 'teamviewer', 'quicksupport', 'rustdesk', 'install apk', '.apk',
  'download app', 'enter pin', 'verify card', 'card number',
];

const SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rb.gy', 'is.gd', 'ow.ly', 'shorturl.at', 'wa.me',
]);

const URL_RE = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const BARE_URL_RE = /\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:xyz|top|tk|ml|ga|cf|gq|click|link|icu|buzz|info|online|site|in|com|co\.in)(?:\/[^\s<>"'`]*)?/gi;
const UPI_RE = /\b[a-zA-Z0-9._-]{2,64}@(?:oksbi|okicici|okhdfcbank|okaxis|ybl|ibl|axl|paytm|ptyes|ptaxis|ptsbi|pthdfc|upi|apl|sbi|icici|hdfcbank|axisbank|kotak|barodampay)\b/gi;

function findMatches(lowerText: string, list: string[]): string[] {
  return list.filter((phrase) => lowerText.includes(phrase));
}

function extractUrls(text: string): string[] {
  const found = new Set<string>();
  const explicit = text.match(URL_RE) ?? [];
  for (const raw of explicit) {
    found.add(raw.replace(/[),.;!?]+$/, ''));
  }
  const bare = text.match(BARE_URL_RE) ?? [];
  for (const raw of bare) {
    const cleaned = raw.replace(/[),.;!?]+$/, '');
    if (cleaned.includes('@')) continue;
    const alreadyCovered = Array.from(found).some((u) => u.toLowerCase().includes(cleaned.toLowerCase()));
    if (!alreadyCovered) {
      found.add(`http://${cleaned}`);
    }
  }
  return Array.from(found).slice(0, 6);
}

export function defangTextUrl(value: string): string {
  try {
    const parsed = new URL(value);
    const proto = parsed.protocol === 'https:' ? 'hxxps://' : 'hxxp://';
    const host = parsed.host.replace(/\./g, '[.]');
    return `${proto}${host}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return value.replace(/\./g, '[.]');
  }
}

export function analyzeMessage(raw: string): MessageAnalysis | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  const urgencyHits = findMatches(lower, URGENCY_PATTERNS);
  const bankingHits = findMatches(lower, BANKING_IMPERSONATION);
  const harvestingHits = findMatches(lower, HARVESTING_PATTERNS);
  const extractedUrls = extractUrls(cleaned);

  const upiRawMatches = Array.from(new Set(cleaned.match(UPI_RE) ?? []));
  const extractedUpis = upiRawMatches
    .map((u) => analyzeUpi(u))
    .filter((item): item is UpiAnalysis => item !== null);

  const hasApkMention = lower.includes('.apk') || lower.includes('install apk');
  const hasShortener = extractedUrls.some((u) => {
    try {
      const host = new URL(u).hostname.toLowerCase().replace(/^www\./, '');
      return SHORTENERS.has(host);
    } catch {
      return false;
    }
  });
  const hasSuspiciousUrl = extractedUrls.some((u) => {
    try {
      const parsed = new URL(u);
      return (
        parsed.protocol === 'http:' ||
        /\.(xyz|tk|ml|ga|cf|gq|top|click|icu|buzz)$/i.test(parsed.hostname) ||
        /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)
      );
    } catch {
      return true;
    }
  });

  const checks: MessageCheck[] = [
    {
      id: 'urgency',
      label: 'Urgency & fear pressure',
      status: urgencyHits.length >= 2 ? 'fail' : urgencyHits.length === 1 ? 'warn' : 'pass',
      explanation: urgencyHits.length
        ? `Uses pressure tactics (${urgencyHits.slice(0, 3).map((m) => `"${m}"`).join(', ')}) to rush you before you think.`
        : 'No classic deadline, suspension, or fear-based urgency phrases detected.',
    },
    {
      id: 'banking-lure',
      label: 'Banking / KYC / Govt lure',
      status: bankingHits.length > 0 && (extractedUrls.length > 0 || harvestingHits.length > 0 || urgencyHits.length > 0)
        ? 'fail'
        : bankingHits.length > 0
          ? 'warn'
          : 'pass',
      explanation: bankingHits.length
        ? `References financial or KYC terms (${bankingHits.slice(0, 3).map((m) => `"${m}"`).join(', ')}). Official banks never ask for KYC updates via WhatsApp links.`
        : 'No banking, KYC, or government impersonation keywords found.',
    },
    {
      id: 'harvesting',
      label: 'OTP / APK / Remote-access trap',
      status: harvestingHits.length > 0 ? 'fail' : 'pass',
      explanation: hasApkMention
        ? 'Mentions an Android .apk file — WhatsApp banking malware commonly spreads via fake KYC/Challan APKs.'
        : harvestingHits.length > 0
          ? `Asks for sensitive credentials or remote access (${harvestingHits.slice(0, 3).map((m) => `"${m}"`).join(', ')}). Never share OTP, PIN, or screen access.`
          : 'No OTP, PIN, CVV, .apk install, or screen-sharing app requests detected.',
    },
    {
      id: 'embedded-links',
      label: 'Embedded links',
      status: hasSuspiciousUrl || hasShortener ? 'fail' : extractedUrls.length > 0 ? 'warn' : 'pass',
      explanation: extractedUrls.length === 0
        ? 'No clickable web links detected in this message.'
        : hasShortener
          ? `Found ${extractedUrls.length} link(s), including a URL shortener hiding the true destination.`
          : hasSuspiciousUrl
            ? `Found ${extractedUrls.length} link(s) with unencrypted HTTP or high-risk domain patterns. Use Deep Scan below.`
            : `Found ${extractedUrls.length} link(s). Inspect with Deep Scan before opening.`,
    },
    {
      id: 'embedded-upi',
      label: 'Embedded UPI IDs',
      status: extractedUpis.some((u) => u.verdict === 'high-risk')
        ? 'fail'
        : extractedUpis.length > 0
          ? 'warn'
          : 'pass',
      explanation: extractedUpis.length === 0
        ? 'No UPI IDs found inside the message.'
        : `Extracted ${extractedUpis.length} UPI ID(s). Verify the recipient independently before transferring money.`,
    },
  ];

  let score = 0;
  if (urgencyHits.length >= 2) score += 25;
  else if (urgencyHits.length === 1) score += 15;

  if (bankingHits.length > 0 && (extractedUrls.length > 0 || harvestingHits.length > 0 || urgencyHits.length > 0)) {
    score += 25;
  } else if (bankingHits.length > 0) {
    score += 8;
  }

  if (harvestingHits.length > 0) score += 35;
  if (hasApkMention) score += 20;
  if (hasSuspiciousUrl || hasShortener) score += 25;
  else if (extractedUrls.length > 0) score += 10;
  if (extractedUpis.some((u) => u.verdict === 'high-risk')) score += 25;

  score = Math.min(100, score);
  const verdict: MessageVerdict = score >= 55 ? 'high-risk' : score >= 22 ? 'suspicious' : 'safe';

  const matchedPhrases = Array.from(new Set([...urgencyHits, ...harvestingHits, ...bankingHits]));

  return {
    rawMessage: cleaned,
    score,
    verdict,
    extractedUrls,
    extractedUpis,
    matchedPhrases,
    hasApkMention,
    checks,
  };
}
