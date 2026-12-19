# PhishLens

**Safe by default, verified before you click.**

PhishLens is a privacy-first phishing, QR (quishing), UPI, and WhatsApp/SMS scam inspector built for everyday users in India. It analyzes suspicious links, QR screenshots, UPI payment handles, and scam messages locally or via hardened server-side inspection without opening untrusted destination pages.

## Inspection Suite

| # | Tool | What it checks |
|---|---|---|
| 01 | **Scan a Link (URL X-Ray)** | Inspects the real domain, subdomains, SSL/HTTPS, raw IP hosts, `@` tricks, punycode, suspicious TLDs, and brand impersonation signals without visiting the site. |
| 02 | **Upload QR (Quishing Guard)** | Decodes QR screenshots locally in the browser using `jsQR` to reveal hidden URLs or UPI payment requests before scanning with a payment app. |
| 03 | **UPI Check** | Inspects UPI IDs and `upi://pay` strings for impersonation keywords, suspicious handles, and pre-filled collect/payment amounts. |
| 04 | **WhatsApp Fraud** | Flags common Indian scam patterns in SMS and WhatsApp texts — digital arrest threats, OTP/PIN requests, fake KYC urgency, and `.apk` malware lures. |
| 05 | **Lookalike Check** | Detects Unicode homographs, punycode spoofing, and typosquatted domains mimicking Indian banks and payment apps. |
| 06 | **Redirect Tracer** | Expands shortened links safely server-side (up to 10 hops) with SSRF protection, showing every redirect hop, domain change, and HTTPS-to-HTTP downgrade without loading page scripts. |

Also includes:
- **Interactive Threat Orbit & 3D Globe**: Draggable 3D threat globe with real-world scam examples.
- **Spot the Scam Quiz (`/quiz`)**: Practice identifying phishing links, fake UPI requests, and social engineering traps.
- **Local Scan History (`/history`)**: Stores your 5 most recent checks strictly in browser `localStorage` — nothing is synced to a database.
- **What to Do (`/what-to-do`) & Guide (`/guide`)**: Practical recovery steps, including India's 1930 Cyber Crime helpline guidance.

## Privacy & Security

- **No tracking or database**: Scan history stays on your device.
- **Hardened API routes**: `/api/scan` and `/api/trace` enforce Zod input validation, payload size limits, same-origin checks, sliding-window IP rate limiting, and SSRF protection (blocking private/loopback/CGNAT/IPv6 local ranges, non-standard ports, and embedded URL credentials).
- **Security headers**: Configured in `next.config.js` and `vercel.json` (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `COOP`).

## Tech Stack

- **Framework**: Next.js 13 (App Router) + React 18 + TypeScript
- **Styling**: Tailwind CSS + Radix UI primitives + Lucide icons
- **Fonts**: Space Grotesk, Manrope, JetBrains Mono (`next/font/google`)
- **Validation & Decoding**: Zod, `jsQR`

## Run Locally

```bash
git clone <your-repo-url>
cd PhishLens
npm install
npm run dev
```

Open `localhost:3000` in your browser.

### Optional: Threat Intelligence API

By default, PhishLens runs in heuristics-only mode with no API keys required. To enable optional VirusTotal v3 URL lookups on `/api/scan`, create a `.env.local` file in the project root:

```env
THREAT_API_KEY=your_virustotal_api_key
```

## License

MIT — see [LICENSE](./LICENSE).
