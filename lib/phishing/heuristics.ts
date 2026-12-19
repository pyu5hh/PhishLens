import type { CheckResult, CheckStatus } from './types';

const SUSPICIOUS_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'club', 'zip', 'mov',
  'click', 'link', 'work', 'rest', 'icu', 'buzz', 'cam', 'sbs',
  'cyou', 'cfd', 'lol', 'monster', 'quest', 'fit', 'load',
]);

const PROTECTED_BRANDS = [
  'paypal', 'apple', 'icloud', 'google', 'amazon', 'microsoft',
  'office', 'outlook', 'netflix', 'facebook', 'instagram', 'whatsapp',
  'linkedin', 'coinbase', 'binance', 'metamask', 'chase', 'wellsfargo',
  'hsbc', 'barclays', 'dhl', 'fedex', 'ups', 'usps', 'steam', 'roblox',
  'sbi', 'hdfc', 'icici', 'irctc', 'paytm', 'phonepe', 'aadhaar', 'kyc-update', 'pan-verify',
];

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isRawIp(host: string): boolean {
  if (host.includes(':')) return true;
  return IPV4_RE.test(host);
}

export function runHeuristics(url: URL): CheckResult[] {
  const raw = url.href;
  const host = url.hostname.toLowerCase();
  const labels = host.split('.').filter(Boolean);
  const isIp = isRawIp(host);

  const https: CheckResult = {
    id: 'https',
    label: 'HTTPS encryption',
    status: url.protocol === 'https:' ? 'pass' : 'fail',
    explanation:
      url.protocol === 'https:'
        ? 'The connection is encrypted, so data sent to this site cannot be easily intercepted.'
        : 'This site does not use HTTPS. Any information you enter could be visible to attackers.',
  };

  const rawIp: CheckResult = {
    id: 'raw-ip',
    label: 'Raw IP address instead of a domain name',
    status: isIp ? 'fail' : 'pass',
    explanation: isIp
      ? 'The link points directly to a bare IP address instead of a named domain — a common phishing tactic.'
      : 'The link uses a proper domain name rather than a bare IP address.',
  };

  const tooLong = raw.length > 120;
  const longUrl: CheckResult = {
    id: 'url-length',
    label: `URL length (${raw.length} characters)`,
    status: tooLong ? 'fail' : raw.length > 75 ? 'warn' : 'pass',
    explanation: tooLong
      ? 'This URL is extremely long, which is often used to hide the real destination behind padding.'
      : raw.length > 75
        ? 'This URL is unusually long. Very long links can be used to bury the true destination.'
        : 'The URL is a reasonable length and easy to read.',
  };

  let subdomainStatus: CheckStatus = 'pass';
  let subdomainCount = 0;
  if (!isIp && labels.length > 2) {
    subdomainCount = labels.length - 2;
    if (subdomainCount > 6) subdomainStatus = 'fail';
    else if (subdomainCount > 3) subdomainStatus = 'warn';
  }
  const subdomains: CheckResult = {
    id: 'subdomains',
    label: 'Number of subdomains',
    status: subdomainStatus,
    explanation:
      subdomainStatus === 'fail'
        ? `This link stacks ${subdomainCount} subdomains deep. Attackers pile on subdomains to make a malicious host look trustworthy.`
        : subdomainStatus === 'warn'
          ? `This link has ${subdomainCount} subdomains, which is more than typical and worth a second look.`
          : 'The domain structure looks normal, without excessive subdomains.',
  };

  const hasUserInfo = url.username !== '' || url.password !== '';
  const atSymbol: CheckResult = {
    id: 'at-symbol',
    label: "Hidden '@' symbol trick",
    status: hasUserInfo ? 'fail' : 'pass',
    explanation: hasUserInfo
      ? "The link contains an '@' symbol, which browsers ignore — you would actually be sent to the address after the '@'."
      : "No '@' symbol trick detected in the address.",
  };

  const punycode: CheckResult = {
    id: 'punycode',
    label: 'Punycode / look-alike characters',
    status: host.includes('xn--') ? 'fail' : 'pass',
    explanation: host.includes('xn--')
      ? "The domain uses punycode ('xn--'), which can imitate real characters to spoof a site you know."
      : "The domain uses standard characters, with no punycode ('xn--') look-alike trick.",
  };

  const tld = labels.length > 1 ? labels[labels.length - 1] : '';
  const tldCheck: CheckResult = {
    id: 'tld',
    label: 'Top-level domain reputation',
    status: SUSPICIOUS_TLDS.has(tld) ? 'warn' : 'pass',
    explanation: SUSPICIOUS_TLDS.has(tld)
      ? `The '.${tld}' domain ending is cheap and frequently abused by phishing sites.`
      : `The '.${tld}' domain ending is not on the list of commonly abused endings.`,
  };

  const registrable = labels.slice(-2).join('.');
  const subdomainLabels = isIp || labels.length <= 2 ? [] : labels.slice(0, -2);
  const impersonatedBrand = PROTECTED_BRANDS.find(
    (brand) =>
      subdomainLabels.some((l) => l.includes(brand)) &&
      !registrable.includes(brand),
  );
  const brandCheck: CheckResult = {
    id: 'brand',
    label: 'Brand impersonation',
    status: impersonatedBrand ? 'fail' : 'pass',
    explanation: impersonatedBrand
      ? `The name "${impersonatedBrand}" appears in the subdomain but the real domain is '${registrable}' — a classic impersonation pattern.`
      : "No well-known brand names are being mimicked in the domain.",
  };

  return [https, rawIp, longUrl, subdomains, atSymbol, punycode, tldCheck, brandCheck];
}
