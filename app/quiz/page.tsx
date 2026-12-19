import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import SpotThePhish from '@/components/spot-the-phish';

export default function QuizPage() {
  return (
    <main className="sy-grid min-h-[calc(100vh-64px)] bg-[#000000] px-6 pb-20 pt-12 text-[#f3f5f7] sm:px-8 sm:pt-16">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-[#30363d]/70 pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#224732] bg-[#102419] px-2.5 py-1 font-mono text-xs font-medium text-[#6fd396]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6fd396]" />
              Phishing awareness drill
            </div>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-[-0.04em] text-[#f3f5f7] sm:text-5xl">
              Spot the Phish
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#9ba3af] sm:text-base">
              Ten realistic SMS, WhatsApp, email, UPI, and link scenarios. Call each one before the red flags are revealed.
            </p>
          </div>
          <Link
            href="/#tools"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-lg bg-[#f3f5f7] px-4 text-xs font-medium text-[#000000] transition-colors hover:bg-white sm:self-auto"
          >
            Open scanners
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <SpotThePhish />
      </div>
    </main>
  );
}
