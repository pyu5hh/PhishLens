export type UpiStatus = 'pass' | 'warn' | 'fail';
export type UpiVerdict = 'safe' | 'suspicious' | 'high-risk';

export interface UpiCheck {
  id: string;
  label: string;
  status: UpiStatus;
  explanation: string;
}

export interface UpiAnalysis {
  rawInput: string;
  isUri: boolean;
  vpa: string;
  handle: string;
  payeeName: string;
  amount: string;
  note: string;
  merchantCode: string;
  score: number;
  verdict: UpiVerdict;
  checks: UpiCheck[];
}

const KNOWN_PSP_HANDLES = new Set([
  'oksbi', 'okhdfcbank', 'okicici', 'okaxis',
  'ybl', 'ibl', 'axl',
  'paytm', 'ptyes', 'ptaxis', 'ptsbi', 'pthdfc',
  'upi', 'apl', 'rapl', 'yapl',
  'sbi', 'icici', 'hdfcbank', 'axisbank', 'kotak', 'indus', 'barodampay',
  'federal', 'idbi', 'pnb', 'cnrb', 'indianbank', 'unionbank', 'bob',
  'naviaxis', 'superyes', 'fam', 'sliceaxis', 'jupiteraxis', 'waaxis', 'wahdfcbank', 'waicici', 'wasbi',
  'freecharge', 'ikwik', 'airtel', 'airtelpaymentsbank', 'jio', 'postbank',
]);

const SCAM_KEYWORDS = [
  'kyc', 'refund', 'cashback', 'reward', 'lottery', 'prize', 'claim',
  'customercare', 'customer-care', 'helpline', 'support', 'helpdesk',
  'verify', 'verification', 'update', 'blocked', 'unblock', 'suspend',
  'rbi', 'aadhaar', 'aadhar', 'pancard', 'panverify', 'pmkisan', 'govt',
  'sbi-kyc', 'hdfc-kyc', 'icici-kyc', 'paytm-kyc', 'phonepe-kyc',
  'olx', 'army', 'courier', 'customs', 'fedex', 'dhl',
];

const BANK_BRANDS = ['sbi', 'hdfc', 'icici', 'axis', 'rbi', 'paytm', 'phonepe', 'gpay', 'irctc', 'npci'];

const VPA_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/;

export function analyzeUpi(raw: string): UpiAnalysis | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  let isUri = false;
  let vpa = '';
  let payeeName = '';
  let amount = '';
  let note = '';
  let merchantCode = '';

  if (/^upi:\/\//i.test(cleaned)) {
    isUri = true;
    try {
      const parsed = new URL(cleaned);
      vpa = (parsed.searchParams.get('pa') ?? '').trim();
      payeeName = (parsed.searchParams.get('pn') ?? '').trim();
      amount = (parsed.searchParams.get('am') ?? '').trim();
      note = (parsed.searchParams.get('tn') ?? '').trim();
      merchantCode = (parsed.searchParams.get('mc') ?? '').trim();
    } catch {
      return null;
    }
  } else {
    vpa = cleaned;
  }

  const validFormat = VPA_RE.test(vpa);
  const [userPart = '', handleRaw = ''] = vpa.toLowerCase().split('@');
  const handle = handleRaw.trim();
  const knownHandle = Boolean(handle && KNOWN_PSP_HANDLES.has(handle));

  const combinedText = `${userPart} ${payeeName.toLowerCase()} ${note.toLowerCase()}`;
  const matchedScam = SCAM_KEYWORDS.find((kw) => combinedText.includes(kw));
  const matchedBankInPersonal = BANK_BRANDS.find(
    (brand) => userPart.includes(brand) && !merchantCode,
  );

  const numericAmount = amount ? Number.parseFloat(amount) : NaN;
  const hasPrefilledAmount = Number.isFinite(numericAmount) && numericAmount > 0;

  const checks: UpiCheck[] = [
    {
      id: 'vpa-format',
      label: 'UPI ID (VPA) structure',
      status: validFormat ? 'pass' : 'fail',
      explanation: validFormat
        ? `Valid UPI ID format (${vpa}).`
        : 'This does not look like a standard UPI ID (expected format: name@bankhandle).',
    },
    {
      id: 'psp-handle',
      label: 'Bank / PSP handle',
      status: !validFormat ? 'fail' : knownHandle ? 'pass' : 'warn',
      explanation: !validFormat
        ? 'Could not verify a bank handle from this input.'
        : knownHandle
          ? `'@${handle}' matches a widely used Indian UPI bank or app handle.`
          : `'@${handle}' is not in the common Indian PSP handle list. Double-check the spelling before paying.`,
    },
    {
      id: 'scam-lure',
      label: 'Impersonation & scam keywords',
      status: matchedScam ? 'fail' : matchedBankInPersonal ? 'warn' : 'pass',
      explanation: matchedScam
        ? `Contains high-risk scam lure keyword "${matchedScam}". Legitimate banks and refunds never ask you to pay or scan a QR.`
        : matchedBankInPersonal
          ? `Includes brand keyword "${matchedBankInPersonal}" without a verified merchant code — verify it isn't impersonation.`
          : 'No common KYC, refund, or customer-care impersonation keywords detected.',
    },
    {
      id: 'prefilled-amount',
      label: 'Pre-filled payment amount',
      status: hasPrefilledAmount ? 'warn' : 'pass',
      explanation: hasPrefilledAmount
        ? `Pre-filled amount of ₹${numericAmount.toLocaleString('en-IN')} embedded. Never scan a QR or enter your UPI PIN to receive money.`
        : 'No pre-filled payment amount embedded in this request.',
    },
  ];

  let score = 0;
  for (const check of checks) {
    if (check.id === 'vpa-format' && check.status === 'fail') score += 40;
    if (check.id === 'psp-handle' && check.status === 'warn') score += 20;
    if (check.id === 'scam-lure' && check.status === 'fail') score += 50;
    if (check.id === 'scam-lure' && check.status === 'warn') score += 25;
    if (check.id === 'prefilled-amount' && check.status === 'warn') score += 20;
  }
  score = Math.min(100, score);

  const verdict: UpiVerdict = score >= 55 ? 'high-risk' : score >= 20 ? 'suspicious' : 'safe';

  return {
    rawInput: cleaned,
    isUri,
    vpa,
    handle,
    payeeName,
    amount,
    note,
    merchantCode,
    score,
    verdict,
    checks,
  };
}
