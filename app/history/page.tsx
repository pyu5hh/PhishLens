'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Clock, Eraser, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HISTORY_TOOL_LABEL, useHistory } from '@/hooks/use-history';
import { VERDICT_LABEL } from '@/lib/phishing/types';
import { VERDICT_THEME } from '@/lib/phishing/theme';

export default function HistoryPage() {
  const history = useHistory();
  const [confirming, setConfirming] = useState(false);

  return (
    <main className="sy-grid min-h-[calc(100vh-64px)] bg-[#000000] px-6 pb-20 pt-12 text-[#f3f5f7] sm:px-8 sm:pt-16">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col justify-between gap-6 border-b border-[#30363d]/70 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs font-medium text-[#6fd396]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} /> Saved in this browser only
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[#f3f5f7] sm:text-5xl">
              Scan history
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#9ba3af]">
              Recent checks from all 6 PhishLens tools, saved only in this browser. QR images, full
              messages and private inputs are never stored, and links are defanged so they cannot be
              clicked accidentally.
            </p>
          </div>
          {history.entries.length > 0 &&
            (confirming ? (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirming(false)}
                  className="text-xs text-[#9ba3af] hover:bg-white/[0.06] hover:text-[#f3f5f7]"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    history.clear();
                    setConfirming(false);
                  }}
                  className="gap-1 rounded-lg bg-[#e05a54] text-xs text-white hover:bg-[#c94a44]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} /> Delete all
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirming(true)}
                className="gap-1 self-start text-xs text-[#9ba3af] hover:bg-white/[0.06] hover:text-[#f3f5f7] sm:self-auto"
              >
                <Eraser className="h-3.5 w-3.5" strokeWidth={1.6} /> Clear history
              </Button>
            ))}
        </div>

        {!history.hydrated ? (
          <div className="mt-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 rounded-xl border border-[#30363d] bg-[#161b22]" />
            ))}
          </div>
        ) : history.entries.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#30363d] bg-[#161b22] p-10 text-center">
            <Clock className="mx-auto h-7 w-7 text-[#6fd396]" strokeWidth={1.6} />
            <p className="mt-4 text-base font-medium text-[#f3f5f7]">No checks yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#9ba3af]">
              Completed checks from Scan a Link, Upload QR, UPI Check, WhatsApp Fraud, Lookalike
              Check and Redirect Tracer will appear here.
            </p>
            <Button
              asChild
              size="sm"
              className="mt-6 rounded-lg bg-[#f3f5f7] text-[#000000] hover:bg-white"
            >
              <Link href="/#tools">
                Open inspection tools <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-8 space-y-3">
            {history.entries.map((entry, index) => {
              const theme = VERDICT_THEME[entry.verdict];
              const when = new Date(entry.timestamp);
              const verdictText = entry.verdictLabel ?? VERDICT_LABEL[entry.verdict];
              return (
                <li
                  key={entry.id}
                  className="animate-page-in"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <div className="flex items-start gap-4 rounded-2xl border border-[#30363d] bg-[#161b22] p-4 sm:items-center sm:p-5">
                    <span
                      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg font-mono text-sm font-semibold tabular-nums ${theme.badge}`}
                      aria-label={entry.score !== null ? `Risk score ${entry.score} out of 100` : verdictText}
                    >
                      {entry.score !== null ? entry.score : '—'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[#30363d] bg-[#0d1117] px-2 py-0.5 font-mono text-[11px] font-medium text-[#6fd396]">
                          {HISTORY_TOOL_LABEL[entry.tool]}
                        </span>
                        <span className="text-xs font-medium text-[#d8dee6]">{verdictText}</span>
                        <span className="text-xs text-[#646d7a] tabular-nums">
                          ·{' '}
                          {when.toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-2 break-all font-mono text-xs leading-5 text-[#f3f5f7] sm:text-sm">
                        {entry.summary}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
