import type { Metadata } from 'next';
import Link from 'next/link';
import { AtSign, Ban, ChevronRight, Globe, Languages, Lock, Ruler, ShieldAlert, Siren, Network, Globe2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Phishing Guide — PhishGuard',
  description: 'How PhishGuard scores links, and how to spot a phishing site yourself.',
};

const SIGNALS = [
  { icon: Lock, title: 'HTTPS encryption', what: 'Checks whether the link uses https://. Unencrypted links can expose anything you submit.', note: 'HTTPS alone does not mean a site is safe — phishing sites get certificates too.' },
  { icon: Network, title: 'Raw IP address', what: 'Flags links pointing at a bare IP address instead of a named domain.', note: 'Attackers use IP links because they skip registration and DNS entirely.' },
  { icon: Ruler, title: 'URL length', what: 'Warns over 75 characters and fails past 120. Long URLs can bury the real destination.', note: 'Paste long links into a scanner before opening them.' },
  { icon: Globe2, title: 'Excessive subdomains', what: 'Warns past 3 subdomains and fails past 6.', note: 'The real owner is usually the last two parts before the first slash.' },
  { icon: AtSign, title: "The '@' trick", what: 'Fails any URL with a username before the @. Everything before it is ignored by browsers.', note: 'google.com@evil.com actually takes you to evil.com.' },
  { icon: Languages, title: 'Punycode look-alikes', what: "Fails domains containing 'xn--', which can imitate familiar letters.", note: 'Look-alike characters can make a fake domain appear genuine.' },
  { icon: Globe, title: 'Suspicious TLDs', what: 'Warns on cheap, heavily abused endings like .tk, .xyz, .top, .zip, and .click.', note: 'A strange ending on a familiar name deserves extra caution.' },
  { icon: Ban, title: 'Brand impersonation', what: 'Fails when a well-known brand appears in the subdomain but not in the real domain.', note: 'The final domain owner matters more than the words at the front.' },
];

const HABITS = [
  'Type the address yourself for anything involving money or logins.',
  'Read the domain right to left to see who you are really visiting.',
  'Hover or long-press a link to preview the real destination.',
  'Be suspicious of urgency and threats about an account closing.',
  'Never enter sensitive information based on a scan result alone.',
];

export default function GuidePage() {
  return (
    <main className="sy-grid min-h-[calc(100vh-72px)] px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#467a50]">03 — Threat intelligence</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[0.98] tracking-[-0.07em] text-[#111815] sm:text-5xl">Understand what the scanner sees.</h1>
          <p className="mt-5 text-base leading-7 text-black/50">Eight small signals add up to a clearer decision. Here is what each one means in plain English.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {SIGNALS.map((signal, index) => {
            const Icon = signal.icon;
            return (
              <article key={signal.title} className="card-glow animate-page-in rounded-xl border border-black/10 bg-white p-5 shadow-[0_8px_25px_rgba(41,70,44,0.04)]" style={{ animationDelay: `${index * 45}ms` }}>
                <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4ed] text-[#467a50]"><Icon className="h-4 w-4" /></span><h2 className="text-base font-medium tracking-[-0.03em] text-[#111815]">{signal.title}</h2></div>
                <p className="mt-4 text-sm leading-6 text-black/55">{signal.what}</p>
                <p className="mt-3 text-xs leading-5 text-[#467a50]">{signal.note}</p>
              </article>
            );
          })}
        </div>
        <section className="mt-16 grid gap-8 border-t border-black/10 pt-12 lg:grid-cols-[0.7fr_1.3fr]">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-black/40">Safer by default</p><h2 className="mt-4 text-3xl font-semibold tracking-[-0.06em] text-[#111815]">Habits that beat any scanner.</h2></div>
          <ul className="space-y-2">{HABITS.map((habit, index) => <li key={habit} className="flex gap-4 border-b border-black/10 py-4 text-sm leading-6 text-black/65"><span className="font-mono text-xs text-[#467a50]">0{index + 1}</span>{habit}</li>)}</ul>
        </section>
        <div className="mt-12 rounded-xl border border-[#e2c790] bg-[#fffaf0] p-5 text-sm leading-6 text-[#805f24]"><p className="mb-1 flex items-center gap-2 font-medium text-[#805f24]"><Siren className="h-4 w-4" /> If you already clicked</p>If you entered a password on a suspicious page, change it on the real site immediately. If you entered card details, contact your bank.</div>
        <Link href="/#scanner" className="mt-8 inline-flex items-center gap-1 text-sm font-medium text-[#467a50] transition hover:text-[#315d3a]">Back to the scanner <ChevronRight className="h-4 w-4" /></Link>
        <p className="mt-10 flex items-start gap-2 text-xs leading-5 text-black/40"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> PhishGuard is an educational tool. Verdicts are heuristic estimates, not guarantees.</p>
      </div>
    </main>
  );
}
