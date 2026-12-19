export type LookalikeStatus = 'pass' | 'warn' | 'fail';

export interface ConfusableChar {
  char: string;
  codePoint: string;
  script: string;
  looksLike: string;
  index: number;
}

export interface BrandMatch {
  brand: string;
  officialDomain: string;
  distance: number;
  similarity: number;
  reason: string;
}

export interface LookalikeCheck {
  id: string;
  label: string;
  status: LookalikeStatus;
  explanation: string;
}

export interface LookalikeAnalysis {
  rawInput: string;
  rawHost: string;
  punycodeHost: string;
  asciiSkeleton: string;
  hasPunycode: boolean;
  isOfficialMatch: boolean;
  officialBrand: string | null;
  score: number;
  verdict: 'safe' | 'suspicious' | 'high-risk';
  confusables: ConfusableChar[];
  closestMatches: BrandMatch[];
  checks: LookalikeCheck[];
}

interface BrandEntry {
  brand: string;
  core: string;
  officialDomains: string[];
}

const INDIAN_BRANDS: BrandEntry[] = [
  { brand: 'HDFC Bank', core: 'hdfcbank', officialDomains: ['hdfcbank.com', 'hdfc.com'] },
  { brand: 'SBI (State Bank of India)', core: 'onlinesbi', officialDomains: ['onlinesbi.sbi', 'sbi.co.in', 'sbiyono.sbi'] },
  { brand: 'ICICI Bank', core: 'icicibank', officialDomains: ['icicibank.com'] },
  { brand: 'Axis Bank', core: 'axisbank', officialDomains: ['axisbank.com'] },
  { brand: 'Kotak Mahindra Bank', core: 'kotak', officialDomains: ['kotak.com'] },
  { brand: 'Paytm', core: 'paytm', officialDomains: ['paytm.com'] },
  { brand: 'PhonePe', core: 'phonepe', officialDomains: ['phonepe.com'] },
  { brand: 'IRCTC', core: 'irctc', officialDomains: ['irctc.co.in'] },
  { brand: 'NPCI / BHIM', core: 'npci', officialDomains: ['npci.org.in', 'bhimupi.org.in'] },
  { brand: 'UIDAI (Aadhaar)', core: 'uidai', officialDomains: ['uidai.gov.in'] },
  { brand: 'EPFO India', core: 'epfindia', officialDomains: ['epfindia.gov.in'] },
  { brand: 'Flipkart', core: 'flipkart', officialDomains: ['flipkart.com'] },
  { brand: 'Amazon India', core: 'amazon', officialDomains: ['amazon.in', 'amazon.com'] },
  { brand: 'Reliance Jio', core: 'jio', officialDomains: ['jio.com'] },
  { brand: 'Airtel', core: 'airtel', officialDomains: ['airtel.in'] },
  { brand: 'Income Tax India', core: 'incometax', officialDomains: ['incometax.gov.in'] },
];

const CONFUSABLE_MAP: Record<string, { looksLike: string; script: string }> = {
  '\u0430': { looksLike: 'a', script: 'Cyrillic' }, // а
  '\u0435': { looksLike: 'e', script: 'Cyrillic' }, // е
  '\u043E': { looksLike: 'o', script: 'Cyrillic' }, // о
  '\u0440': { looksLike: 'p', script: 'Cyrillic' }, // р
  '\u0441': { looksLike: 'c', script: 'Cyrillic' }, // с
  '\u0443': { looksLike: 'y', script: 'Cyrillic' }, // у
  '\u0445': { looksLike: 'x', script: 'Cyrillic' }, // х
  '\u0456': { looksLike: 'i', script: 'Cyrillic' }, // і
  '\u0455': { looksLike: 's', script: 'Cyrillic' }, // ѕ
  '\u0458': { looksLike: 'j', script: 'Cyrillic' }, // ј
  '\u043D': { looksLike: 'h', script: 'Cyrillic' }, // н
  '\u043A': { looksLike: 'k', script: 'Cyrillic' }, // к
  '\u043C': { looksLike: 'm', script: 'Cyrillic' }, // м
  '\u0442': { looksLike: 't', script: 'Cyrillic' }, // т
  '\u0432': { looksLike: 'b', script: 'Cyrillic' }, // в
  '\u03B1': { looksLike: 'a', script: 'Greek' }, // α
  '\u03BF': { looksLike: 'o', script: 'Greek' }, // ο
  '\u03C1': { looksLike: 'p', script: 'Greek' }, // ρ
  '\u03BD': { looksLike: 'v', script: 'Greek' }, // ν
  '\u03B5': { looksLike: 'e', script: 'Greek' }, // ε
  '\u03B9': { looksLike: 'i', script: 'Greek' }, // ι
  '\u03BA': { looksLike: 'k', script: 'Greek' }, // κ
  '\u0131': { looksLike: 'i', script: 'Latin-Ext' }, // ı
  '\u0261': { looksLike: 'g', script: 'Latin-Ext' }, // ɡ
};

const MULTI_PART_TLDS = new Set(['co.in', 'gov.in', 'org.in', 'net.in', 'ac.in', 'co.uk', 'com.au']);

function extractHost(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let cleaned = trimmed.replace(/\[\.\]/g, '.');
  cleaned = cleaned.replace(/^hxxps?:\/\//i, '');
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  const slashIdx = cleaned.indexOf('/');
  if (slashIdx !== -1) cleaned = cleaned.slice(0, slashIdx);
  const queryIdx = cleaned.indexOf('?');
  if (queryIdx !== -1) cleaned = cleaned.slice(0, queryIdx);
  const atIdx = cleaned.lastIndexOf('@');
  if (atIdx !== -1) cleaned = cleaned.slice(atIdx + 1);
  const portIdx = cleaned.indexOf(':');
  if (portIdx !== -1) cleaned = cleaned.slice(0, portIdx);
  cleaned = cleaned.trim().toLowerCase();
  if (!cleaned || !cleaned.includes('.')) return null;
  return cleaned;
}

function toPunycodeHost(rawHost: string): string {
  try {
    const parsed = new URL(`https://${rawHost}`);
    return parsed.hostname.toLowerCase();
  } catch {
    return rawHost;
  }
}

function getRegistrableDomain(host: string): { rootDomain: string; coreLabel: string } {
  const parts = host.split('.').filter(Boolean);
  if (parts.length <= 2) {
    return { rootDomain: parts.join('.'), coreLabel: parts[0] ?? host };
  }
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return {
      rootDomain: `${parts[parts.length - 3]}.${lastTwo}`,
      coreLabel: parts[parts.length - 3],
    };
  }
  return {
    rootDomain: lastTwo,
    coreLabel: parts[parts.length - 2],
  };
}

function normalizeLeet(value: string): string {
  return value
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w');
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

export function analyzeLookalike(rawInput: string): LookalikeAnalysis | null {
  const rawHost = extractHost(rawInput);
  if (!rawHost) return null;

  const punycodeHost = toPunycodeHost(rawHost);
  const hasPunycode = punycodeHost.split('.').some((label) => label.startsWith('xn--'));

  const confusables: ConfusableChar[] = [];
  let skeletonChars = '';

  const chars = Array.from(rawHost);
  chars.forEach((char, index) => {
    const code = char.codePointAt(0) ?? 0;
    const mapped = CONFUSABLE_MAP[char];
    if (mapped) {
      confusables.push({
        char,
        codePoint: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
        script: mapped.script,
        looksLike: mapped.looksLike,
        index,
      });
      skeletonChars += mapped.looksLike;
    } else if (code > 127) {
      confusables.push({
        char,
        codePoint: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
        script: 'Non-ASCII',
        looksLike: '?',
        index,
      });
      skeletonChars += char;
    } else {
      skeletonChars += char;
    }
  });

  const asciiSkeleton = skeletonChars;
  const { rootDomain, coreLabel } = getRegistrableDomain(asciiSkeleton);
  const leetCore = normalizeLeet(coreLabel);

  // Check if exact official brand domain (with no confusables & no punycode)
  let officialBrand: string | null = null;
  if (confusables.length === 0 && !hasPunycode) {
    for (const entry of INDIAN_BRANDS) {
      if (entry.officialDomains.includes(rootDomain)) {
        officialBrand = entry.brand;
        break;
      }
    }
  }
  const isOfficialMatch = Boolean(officialBrand);

  // Compute Levenshtein matches against all Indian brands
  const matches: BrandMatch[] = [];
  for (const entry of INDIAN_BRANDS) {
    const primaryOfficial = entry.officialDomains[0];
    const primaryCore = entry.core;

    if (isOfficialMatch && officialBrand === entry.brand) {
      matches.push({
        brand: entry.brand,
        officialDomain: primaryOfficial,
        distance: 0,
        similarity: 100,
        reason: 'Matches verified official domain',
      });
      continue;
    }

    const domainDist = Math.min(...entry.officialDomains.map((d) => levenshteinDistance(rootDomain, d)));
    const coreDist = levenshteinDistance(coreLabel, primaryCore);
    const leetDist = levenshteinDistance(leetCore, primaryCore);
    const bestCoreDist = Math.min(coreDist, leetDist);

    const containsBrand =
      (coreLabel.includes(primaryCore) || leetCore.includes(primaryCore)) &&
      !entry.officialDomains.includes(rootDomain);

    let effectiveDist = Math.min(domainDist, bestCoreDist);
    let reason = `Edit distance ${effectiveDist} from ${primaryOfficial}`;

    if (confusables.length > 0 && entry.officialDomains.includes(rootDomain)) {
      effectiveDist = 0;
      reason = `IDN homograph — mimics ${primaryOfficial} using non-Latin characters`;
    } else if (leetDist === 0 && coreDist > 0) {
      effectiveDist = 1;
      reason = `Visual character substitution (0/1/rn) mimicking ${entry.brand}`;
    } else if (containsBrand) {
      effectiveDist = Math.min(effectiveDist, 1);
      reason = `Brand keyword "${primaryCore}" embedded inside unofficial domain`;
    } else if (bestCoreDist <= 2) {
      reason = `${bestCoreDist}-character typosquat of "${primaryCore}"`;
    }

    const maxLen = Math.max(coreLabel.length, primaryCore.length, 1);
    const similarity = Math.max(0, Math.round((1 - Math.min(bestCoreDist, maxLen) / maxLen) * 100));

    matches.push({
      brand: entry.brand,
      officialDomain: primaryOfficial,
      distance: effectiveDist,
      similarity,
      reason,
    });
  }

  matches.sort((a, b) => a.distance - b.distance || b.similarity - a.similarity);
  const closestMatches = matches.slice(0, 3);
  const topMatch = closestMatches[0];

  // Build checks and score
  let score = 0;
  const checks: LookalikeCheck[] = [];

  if (confusables.length > 0) {
    score += 65;
    const summary = confusables
      .slice(0, 3)
      .map((c) => `"${c.char}" (${c.codePoint} ${c.script} → "${c.looksLike}")`)
      .join(', ');
    checks.push({
      id: 'homograph',
      label: 'Homograph / mixed script',
      status: 'fail',
      explanation: `Found ${confusables.length} non-Latin confusable character${confusables.length > 1 ? 's' : ''}: ${summary}.`,
    });
  } else {
    checks.push({
      id: 'homograph',
      label: 'Homograph / mixed script',
      status: 'pass',
      explanation: 'All domain characters are standard ASCII Latin letters, digits, or hyphens.',
    });
  }

  if (hasPunycode) {
    score += 25;
    checks.push({
      id: 'punycode',
      label: 'Punycode (IDN) encoding',
      status: 'fail',
      explanation: `Domain resolves to Punycode "${punycodeHost}", a common technique to disguise lookalike URLs.`,
    });
  } else {
    checks.push({
      id: 'punycode',
      label: 'Punycode (IDN) encoding',
      status: 'pass',
      explanation: 'No xn-- internationalized Punycode labels detected in the host.',
    });
  }

  if (isOfficialMatch) {
    score = 0;
    checks.push({
      id: 'brand-distance',
      label: 'Indian brand Levenshtein check',
      status: 'pass',
      explanation: `Exact match for verified ${officialBrand} domain (${rootDomain}).`,
    });
  } else if (topMatch && topMatch.distance <= 1) {
    score += 50;
    checks.push({
      id: 'brand-distance',
      label: 'Indian brand Levenshtein check',
      status: 'fail',
      explanation: `Closely mimics ${topMatch.brand} (${topMatch.officialDomain}): ${topMatch.reason}.`,
    });
  } else if (topMatch && topMatch.distance === 2) {
    score += 30;
    checks.push({
      id: 'brand-distance',
      label: 'Indian brand Levenshtein check',
      status: 'warn',
      explanation: `Within 2 edits of ${topMatch.brand} (${topMatch.officialDomain}). Verify before trusting.`,
    });
  } else {
    checks.push({
      id: 'brand-distance',
      label: 'Indian brand Levenshtein check',
      status: 'pass',
      explanation: 'No close typosquatting match against monitored Indian banking, UPI, or portal brands.',
    });
  }

  const hasVisualLeet = leetCore !== coreLabel && !isOfficialMatch;
  if (hasVisualLeet) {
    score += 20;
    checks.push({
      id: 'leet',
      label: 'Visual glyph substitution',
      status: 'warn',
      explanation: `Contains digit/glyph substitutions (e.g., 0/o, 1/l, rn/m) that normalize to "${leetCore}".`,
    });
  } else {
    checks.push({
      id: 'leet',
      label: 'Visual glyph substitution',
      status: 'pass',
      explanation: 'No numeric or multi-letter glyph substitutions (like 0 for o or rn for m) detected.',
    });
  }

  score = Math.min(100, score);
  const verdict: LookalikeAnalysis['verdict'] =
    score >= 55 ? 'high-risk' : score >= 25 ? 'suspicious' : 'safe';

  return {
    rawInput,
    rawHost,
    punycodeHost,
    asciiSkeleton,
    hasPunycode,
    isOfficialMatch,
    officialBrand,
    score,
    verdict,
    confusables,
    closestMatches,
    checks,
  };
}
