'use client';

import { useEffect, useRef, useState } from 'react';

type Channel = 'SMS' | 'Email' | 'WhatsApp' | 'UPI request' | 'Link';

interface RedFlag {
  phrase: string;
  reason: string;
  target?: 'sender' | 'subject' | 'body';
}

interface Scenario {
  id: string;
  channel: Channel;
  sender: string;
  subject?: string;
  body: string;
  isPhish: boolean;
  flags?: RedFlag[];
  safeNote?: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'sbi-kyc-sms',
    channel: 'SMS',
    sender: '+91 98204-71923',
    body: 'Dear SBI User, your YONO account will be blocked in 2 hours due to pending PAN KYC. Update immediately at sbi-kyc[.]verify-now[.]xyz/pan to avoid suspension.',
    isPhish: true,
    flags: [
      {
        phrase: '+91 98204-71923',
        reason: 'Official bank alerts come from registered 6-letter DLT sender IDs (like VM-SBIINB), never a personal 10-digit mobile number.',
        target: 'sender',
      },
      {
        phrase: 'blocked in 2 hours',
        reason: 'Artificial countdown urgency designed to make you tap without verifying.',
        target: 'body',
      },
      {
        phrase: 'sbi-kyc[.]verify-now[.]xyz/pan',
        reason: 'The real root domain is verify-now[.]xyz — "sbi-kyc" is just a spoofed subdomain.',
        target: 'body',
      },
    ],
  },
  {
    id: 'upi-cashback-trap',
    channel: 'UPI request',
    sender: 'phonepe-cashback-desk@okaxis',
    body: 'Congratulations! You won ₹2,499 Festive Cashback. Approve this collect request of ₹2,499 and enter your UPI PIN to credit the amount to your bank account.',
    isPhish: true,
    flags: [
      {
        phrase: 'phonepe-cashback-desk@okaxis',
        reason: 'Scammers register personal VPA handles with brand words like "cashback-desk" to look official.',
        target: 'sender',
      },
      {
        phrase: 'Approve this collect request of ₹2,499',
        reason: 'A collect request debits money from your account — it never credits cashback.',
        target: 'body',
      },
      {
        phrase: 'enter your UPI PIN to credit',
        reason: 'Receiving money on UPI never requires entering your UPI PIN.',
        target: 'body',
      },
    ],
  },
  {
    id: 'whatsapp-echallan-apk',
    channel: 'WhatsApp',
    sender: 'RTO Traffic Alert (+91 74182-00391)',
    body: 'Notice: Unpaid traffic challan ₹1,500 pending on your vehicle. Download and install RTO_eChallan_Receipt.apk to view the photo proof and avoid court notice today.',
    isPhish: true,
    flags: [
      {
        phrase: 'RTO Traffic Alert (+91 74182-00391)',
        reason: 'Traffic police and Parivahan never send official challan notices from unverified personal WhatsApp numbers.',
        target: 'sender',
      },
      {
        phrase: 'Download and install RTO_eChallan_Receipt.apk',
        reason: 'Sideloaded .apk files sent over chat are Android malware designed to steal SMS OTPs and banking logins.',
        target: 'body',
      },
      {
        phrase: 'avoid court notice today',
        reason: 'Fear of immediate legal action is a classic pressure tactic.',
        target: 'body',
      },
    ],
  },
  {
    id: 'hdfc-homograph-link',
    channel: 'Link',
    sender: 'Forwarded link in Telegram group',
    body: 'HDFC NetBanking Security Patch — log in here to claim 8,500 expiring reward points: hdfcb\u0430nk[.]com/netbanking/rewards',
    isPhish: true,
    flags: [
      {
        phrase: 'claim 8,500 expiring reward points',
        reason: 'Fake expiring reward-point lures are routinely used to harvest net banking credentials.',
        target: 'body',
      },
      {
        phrase: 'hdfcb\u0430nk[.]com/netbanking/rewards',
        reason: 'IDN homograph attack — the "а" is a Cyrillic character (U+0430), not the Latin letter "a".',
        target: 'body',
      },
    ],
  },
  {
    id: 'icici-email-spoof',
    channel: 'Email',
    sender: 'security-alerts@icici-support-verify[.]in',
    subject: 'Action Required: Unusual login detected — verify within 30 minutes',
    body: 'We noticed a login attempt on your account. Confirm your Customer ID, ATM PIN, and recent OTP using the form below or your net banking will be permanently locked.',
    isPhish: true,
    flags: [
      {
        phrase: 'security-alerts@icici-support-verify[.]in',
        reason: 'Lookalike sender domain (icici-support-verify[.]in) instead of the official icicibank[.]com.',
        target: 'sender',
      },
      {
        phrase: 'verify within 30 minutes',
        reason: 'Short 30-minute deadline creates panic so you skip checking the sender address.',
        target: 'subject',
      },
      {
        phrase: 'Confirm your Customer ID, ATM PIN, and recent OTP',
        reason: 'No legitimate bank ever asks for your ATM PIN or OTP over email.',
        target: 'body',
      },
    ],
  },
  {
    id: 'india-post-customs-sms',
    channel: 'SMS',
    sender: 'AD-PRCLUP',
    body: 'India Post: Your parcel could not be delivered due to incomplete address. Pay ₹25 redelivery fee within 12 hrs at indiapost-track[.]top/fee or package will be returned.',
    isPhish: true,
    flags: [
      {
        phrase: 'Pay ₹25 redelivery fee',
        reason: 'Tiny fee lures (₹10–₹50) trick victims into entering card numbers and OTPs on fake payment gateways.',
        target: 'body',
      },
      {
        phrase: 'within 12 hrs',
        reason: 'Urgency window pushes you to pay before checking your actual order status.',
        target: 'body',
      },
      {
        phrase: 'indiapost-track[.]top/fee',
        reason: 'Unofficial .top domain — genuine India Post services live on indiapost[.]gov[.]in.',
        target: 'body',
      },
    ],
  },
  {
    id: 'legit-hdfc-statement',
    channel: 'Email',
    sender: 'alerts@hdfcbank[.]net',
    subject: 'Your monthly HDFC Bank account statement is ready',
    body: 'Your e-statement for last month is now available. To view it, open the official HDFC Bank MobileBanking app or log in directly via hdfcbank[.]com. We never ask for your password, PIN, or OTP.',
    isPhish: false,
    safeNote:
      'Safe: No urgency or threats, no login form link or attachment to download, points you to open the official app yourself, and explicitly reminds you never to share PINs or OTPs.',
  },
  {
    id: 'legit-irctc-booking',
    channel: 'SMS',
    sender: 'AX-IRCTCi',
    body: 'PNR 4528193041: Train 12951 Rajdhani Exp, 24 Dec, 3A CNF/B4/32. Chart prepared. Check live running status anytime in the official IRCTC Rail Connect app.',
    isPhish: false,
    safeNote:
      'Safe: Sent from a standard registered DLT header, provides informational booking details only, contains zero links, and asks for no payment, OTP, or urgent action.',
  },
  {
    id: 'legit-upi-debit-alert',
    channel: 'SMS',
    sender: 'VM-ICICIB',
    body: 'Acct XX4821 debited for Rs 340.00 on 19-Dec-26; UPI Ref 635419028471 to Zomato. If not done by you, call 1800-1080 or block via the iMobile app.',
    isPhish: false,
    safeNote:
      'Safe: Standard post-transaction confirmation from a registered bank DLT header, masks your account number, includes no clickable URL, and directs disputes to the official app or toll-free number.',
  },
  {
    id: 'legit-whatsapp-delivery',
    channel: 'WhatsApp',
    sender: 'Blue Dart Official (Verified Business)',
    body: 'Hi! Your shipment AWB 7821904412 is out for delivery today between 2 PM and 6 PM. No payment is due (Prepaid). Share the 4-digit delivery code only with the courier at your doorstep.',
    isPhish: false,
    safeNote:
      'Safe: Verified business account, clearly states no payment is due, includes no external payment link or .apk file, and reminds you to share the delivery code only in person.',
  },
];

const CHECKLIST = [
  'Urgency means pause — 2-hour deadlines and account-block threats are designed to stop you from thinking.',
  'Never share an OTP or UPI PIN — receiving money, cashback, or refunds never requires entering a PIN.',
  'Install apps only from official stores — banks, couriers, and traffic portals never send .apk files over chat.',
  'Read the real root domain — check the part right before the first single slash (/), not the decoy subdomain.',
  'Inspect senders and lookalike letters — watch for personal numbers, lookalike domains, and Cyrillic homographs.',
  'Verify inside the official app — open your bank or service app directly instead of tapping links in messages.',
];

function shuffleScenarios(items: Scenario[]): Scenario[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRank(pct: number): string {
  if (pct === 100) return 'Phish hunter';
  if (pct >= 80) return 'Sharp eye';
  if (pct >= 60) return 'Getting there';
  return 'Easy target. Replay and study the flags';
}

function renderHighlighted(text: string, phrases: string[]) {
  if (phrases.length === 0) return text;
  const escaped = phrases
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isMatch = phrases.some((p) => p.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark key={`${idx}-${part}`} className="stp-flag-mark">
          {part}
        </mark>
      );
    }
    return <span key={`${idx}-${part}`}>{part}</span>;
  });
}

export default function SpotThePhish() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [deck, setDeck] = useState<Scenario[]>(SCENARIOS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [choice, setChoice] = useState<'phish' | 'legit' | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setDeck(shuffleScenarios(SCENARIOS));
  }, []);

  const scrollToQuestionTop = () => {
    window.requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const current = deck[currentIndex];
  const answered = choice !== null;
  const isCorrect = answered && ((choice === 'phish') === current.isPhish);

  const handleAnswer = (picked: 'phish' | 'legit') => {
    if (answered) return;
    setChoice(picked);
    if ((picked === 'phish') === current.isPhish) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= deck.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setChoice(null);
    }
    scrollToQuestionTop();
  };

  const handleReplay = () => {
    setDeck(shuffleScenarios(SCENARIOS));
    setCurrentIndex(0);
    setScore(0);
    setChoice(null);
    setFinished(false);
    scrollToQuestionTop();
  };

  const progressPct = finished
    ? 100
    : Math.round(((currentIndex + (answered ? 1 : 0)) / deck.length) * 100);

  const senderFlags =
    answered && current.isPhish
      ? (current.flags ?? []).filter((f) => f.target === 'sender').map((f) => f.phrase)
      : [];
  const subjectFlags =
    answered && current.isPhish
      ? (current.flags ?? []).filter((f) => f.target === 'subject').map((f) => f.phrase)
      : [];
  const bodyFlags =
    answered && current.isPhish
      ? (current.flags ?? []).filter((f) => !f.target || f.target === 'body').map((f) => f.phrase)
      : [];

  const finalPct = Math.round((score / deck.length) * 100);

  return (
    <div className="stp-root">
      <style>{`
        .stp-root {
          --stp-bg: #161b22;
          --stp-well: #0d1117;
          --stp-border: #30363d;
          --stp-text: #f3f5f7;
          --stp-muted: #9ba3af;
          --stp-subtle: #646d7a;
          --stp-green: #6fd396;
          --stp-green-bg: #102419;
          --stp-green-border: #224732;
          --stp-red: #f07570;
          --stp-red-bg: #261213;
          --stp-red-border: #4f2224;
          --stp-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
          width: 100%;
          max-width: 720px;
          margin: 0 auto;
          color: var(--stp-text);
          font-family: inherit;
        }

        .stp-frame {
          background: var(--stp-border);
          padding: 1px;
          border-radius: 26px;
        }

        .stp-card {
          background: var(--stp-bg);
          border-radius: 25px;
          padding: 28px;
        }

        @media (max-width: 600px) {
          .stp-card {
            padding: 20px;
          }
        }

        .stp-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .stp-kicker {
          font-family: var(--stp-mono);
          font-size: 12px;
          color: var(--stp-green);
          margin: 0;
        }

        .stp-counter {
          font-family: var(--stp-mono);
          font-size: 12px;
          color: var(--stp-muted);
          font-variant-numeric: tabular-nums;
          margin: 0;
        }

        .stp-progress-track {
          margin-top: 14px;
          height: 5px;
          width: 100%;
          background: var(--stp-well);
          border: 1px solid var(--stp-border);
          border-radius: 999px;
          overflow: hidden;
        }

        .stp-progress-fill {
          height: 100%;
          background: var(--stp-green);
          border-radius: 999px;
          transition: width 260ms ease;
        }

        .stp-message {
          margin-top: 22px;
          background: var(--stp-well);
          border: 1px solid var(--stp-border);
          border-radius: 16px;
          overflow: hidden;
        }

        .stp-message-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 14px 18px;
          border-bottom: 1px solid var(--stp-border);
          background: rgba(22, 27, 34, 0.55);
        }

        .stp-channel {
          display: inline-flex;
          align-items: center;
          padding: 3px 9px;
          border-radius: 6px;
          border: 1px solid var(--stp-green-border);
          background: var(--stp-green-bg);
          color: var(--stp-green);
          font-family: var(--stp-mono);
          font-size: 11px;
          font-weight: 500;
        }

        .stp-sender {
          font-family: var(--stp-mono);
          font-size: 12px;
          color: var(--stp-text);
          word-break: break-all;
        }

        .stp-sender-label {
          color: var(--stp-subtle);
          margin-right: 6px;
        }

        .stp-subject {
          padding: 12px 18px 0;
          font-size: 14px;
          font-weight: 600;
          color: var(--stp-text);
          line-height: 1.45;
        }

        .stp-subject-label {
          font-family: var(--stp-mono);
          font-size: 11px;
          font-weight: 500;
          color: var(--stp-subtle);
          margin-right: 8px;
        }

        .stp-body {
          padding: 16px 18px 20px;
          font-size: 15px;
          line-height: 1.65;
          color: #d8dee6;
          word-break: break-word;
          margin: 0;
        }

        .stp-flag-mark {
          background: rgba(240, 117, 112, 0.16);
          color: #ffd7d5;
          border-bottom: 2px solid var(--stp-red);
          border-radius: 3px;
          padding: 1px 3px;
          box-decoration-break: clone;
          -webkit-box-decoration-break: clone;
        }

        .stp-actions {
          margin-top: 20px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        @media (max-width: 480px) {
          .stp-actions {
            grid-template-columns: 1fr;
          }
        }

        .stp-btn {
          appearance: none;
          cursor: pointer;
          border-radius: 12px;
          padding: 13px 18px;
          font-size: 14px;
          font-weight: 600;
          border: 1px solid var(--stp-border);
          background: var(--stp-well);
          color: var(--stp-text);
          transition: border-color 160ms ease, background 160ms ease, opacity 160ms ease;
        }

        .stp-btn:focus-visible,
        .stp-primary-btn:focus-visible {
          outline: 2px solid #52b77a;
          outline-offset: 2px;
        }

        .stp-btn:hover:not(:disabled) {
          border-color: rgba(255, 255, 255, 0.28);
          background: #1b222c;
        }

        .stp-btn:disabled {
          cursor: default;
        }

        .stp-btn-phish:hover:not(:disabled) {
          border-color: var(--stp-red-border);
          background: var(--stp-red-bg);
          color: var(--stp-red);
        }

        .stp-btn-legit:hover:not(:disabled) {
          border-color: var(--stp-green-border);
          background: var(--stp-green-bg);
          color: var(--stp-green);
        }

        .stp-btn-selected-phish {
          border-color: var(--stp-red-border);
          background: var(--stp-red-bg);
          color: var(--stp-red);
        }

        .stp-btn-selected-legit {
          border-color: var(--stp-green-border);
          background: var(--stp-green-bg);
          color: var(--stp-green);
        }

        .stp-btn-dimmed {
          opacity: 0.42;
        }

        @keyframes stp-fade-in {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .stp-feedback {
          margin-top: 20px;
          border-radius: 14px;
          border: 1px solid var(--stp-border);
          background: var(--stp-well);
          padding: 18px;
          animation: stp-fade-in 200ms cubic-bezier(.22, 1, .36, 1) both;
        }

        .stp-feedback-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .stp-result-pill {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          border-radius: 6px;
          font-family: var(--stp-mono);
          font-size: 12px;
          font-weight: 600;
        }

        .stp-result-correct {
          background: var(--stp-green-bg);
          border: 1px solid var(--stp-green-border);
          color: var(--stp-green);
        }

        .stp-result-wrong {
          background: var(--stp-red-bg);
          border: 1px solid var(--stp-red-border);
          color: var(--stp-red);
        }

        .stp-verdict-note {
          font-size: 13px;
          color: var(--stp-muted);
          margin: 0;
        }

        .stp-flag-list {
          list-style: none;
          padding: 0;
          margin: 14px 0 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .stp-flag-item {
          font-size: 13px;
          line-height: 1.55;
          color: var(--stp-muted);
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid var(--stp-red-border);
          background: rgba(38, 18, 19, 0.55);
        }

        .stp-flag-phrase {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: var(--stp-red);
          font-weight: 600;
        }

        .stp-safe-note {
          margin: 14px 0 0;
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid var(--stp-green-border);
          background: rgba(16, 36, 25, 0.55);
          font-size: 13px;
          line-height: 1.6;
          color: #cfead9;
        }

        .stp-next-row {
          margin-top: 18px;
          display: flex;
          justify-content: flex-end;
        }

        .stp-primary-btn {
          appearance: none;
          cursor: pointer;
          border: 0;
          border-radius: 10px;
          padding: 11px 20px;
          font-size: 13px;
          font-weight: 600;
          background: #f3f5f7;
          color: #000000;
          transition: background 150ms ease;
        }

        .stp-primary-btn:hover {
          background: #ffffff;
        }

        .stp-summary-score {
          margin: 18px 0 0;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 32px;
          font-weight: 600;
          letter-spacing: -0.03em;
          font-variant-numeric: tabular-nums;
          color: var(--stp-text);
        }

        .stp-rank {
          margin: 10px 0 0;
          display: inline-block;
          padding: 5px 12px;
          border-radius: 8px;
          border: 1px solid var(--stp-green-border);
          background: var(--stp-green-bg);
          color: var(--stp-green);
          font-size: 13px;
          font-weight: 600;
        }

        .stp-rank-low {
          border-color: var(--stp-red-border);
          background: var(--stp-red-bg);
          color: var(--stp-red);
        }

        .stp-checklist-title {
          margin: 26px 0 12px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: var(--stp-green);
        }

        .stp-checklist {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .stp-checklist-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 12px;
          border: 1px solid var(--stp-border);
          background: var(--stp-well);
          font-size: 13px;
          line-height: 1.55;
          color: var(--stp-muted);
        }

        .stp-checklist-num {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          color: var(--stp-green);
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
          margin-top: 2px;
        }
      `}</style>

      <div className="stp-frame">
        <div ref={cardRef} className="stp-card scroll-mt-24">
          {!finished ? (
            <>
              <div className="stp-topbar">
                <p className="stp-kicker">PhishLens · Spot the Phish</p>
                <p className="stp-counter">
                  {currentIndex + 1} / {deck.length} · score {score}
                </p>
              </div>

              <div className="stp-progress-track" aria-hidden="true">
                <div className="stp-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="stp-message">
                <div className="stp-message-head">
                  <span className="stp-channel">{current.channel}</span>
                  <span className="stp-sender">
                    <span className="stp-sender-label">From:</span>
                    {renderHighlighted(current.sender, senderFlags)}
                  </span>
                </div>

                {current.subject && (
                  <div className="stp-subject">
                    <span className="stp-subject-label">Subject:</span>
                    {renderHighlighted(current.subject, subjectFlags)}
                  </div>
                )}

                <p className="stp-body">{renderHighlighted(current.body, bodyFlags)}</p>
              </div>

              <div className="stp-actions">
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswer('phish')}
                  className={`stp-btn stp-btn-phish ${
                    choice === 'phish'
                      ? 'stp-btn-selected-phish'
                      : answered
                        ? 'stp-btn-dimmed'
                        : ''
                  }`}
                >
                  It&apos;s a phish
                </button>
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswer('legit')}
                  className={`stp-btn stp-btn-legit ${
                    choice === 'legit'
                      ? 'stp-btn-selected-legit'
                      : answered
                        ? 'stp-btn-dimmed'
                        : ''
                  }`}
                >
                  It&apos;s legit
                </button>
              </div>

              {answered && (
                <div className="stp-feedback" aria-live="polite">
                  <div className="stp-feedback-head">
                    <span
                      className={`stp-result-pill ${
                        isCorrect ? 'stp-result-correct' : 'stp-result-wrong'
                      }`}
                    >
                      {isCorrect ? 'Correct' : 'Not quite'}
                    </span>
                    <p className="stp-verdict-note">
                      This message is <strong>{current.isPhish ? 'a phish' : 'legitimate'}</strong>.
                    </p>
                  </div>

                  {current.isPhish && current.flags && (
                    <ul className="stp-flag-list">
                      {current.flags.map((flag) => (
                        <li key={flag.phrase} className="stp-flag-item">
                          <span className="stp-flag-phrase">{flag.phrase}</span>: {flag.reason}
                        </li>
                      ))}
                    </ul>
                  )}

                  {!current.isPhish && current.safeNote && (
                    <p className="stp-safe-note">{current.safeNote}</p>
                  )}

                  <div className="stp-next-row">
                    <button type="button" onClick={handleNext} className="stp-primary-btn">
                      {currentIndex + 1 === deck.length ? 'See my result' : 'Next message'}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div>
              <div className="stp-topbar">
                <p className="stp-kicker">PhishLens · Final score</p>
                <p className="stp-counter">{deck.length} / {deck.length} completed</p>
              </div>

              <div className="stp-progress-track" aria-hidden="true">
                <div className="stp-progress-fill" style={{ width: '100%' }} />
              </div>

              <p className="stp-summary-score">
                {score} / {deck.length} · {finalPct}%
              </p>
              <span className={`stp-rank ${finalPct < 60 ? 'stp-rank-low' : ''}`}>
                {getRank(finalPct)}
              </span>

              <p className="stp-checklist-title">Six-point phishing checklist</p>
              <ol className="stp-checklist">
                {CHECKLIST.map((point, idx) => (
                  <li key={point} className="stp-checklist-item">
                    <span className="stp-checklist-num">0{idx + 1}</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>

              <div className="stp-next-row">
                <button type="button" onClick={handleReplay} className="stp-primary-btn">
                  Play again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
