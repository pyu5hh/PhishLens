'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const NAV_LINKS = [
  { href: '/#tools', label: 'Tools' },
  { href: '/#threats', label: 'Threats' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/quiz', label: 'Quiz' },
  { href: '/what-to-do', label: 'What to do' },
  { href: '/history', label: 'History' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock background scroll and listen for Escape while mobile menu is open
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#30363d]/80 bg-[#000000]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 sm:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a]"
            onClick={() => setOpen(false)}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363d] bg-[#161b22] text-[#6fd396]">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#f3f5f7]">
                Phish<span className="text-[#52b77a]">Lens</span>
              </span>
              <span className="hidden text-[11px] text-[#646d7a] sm:block">
                Safe by default, verified before you click
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 text-[13px] text-[#9ba3af] md:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-1 py-1 transition-colors hover:text-[#f3f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] ${
                  pathname === item.href ? 'font-medium text-[#f3f5f7]' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav-overlay"
            className="rounded-lg p-2 text-[#9ba3af] transition-colors hover:bg-white/[0.06] hover:text-[#f3f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] md:hidden"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
          </button>
        </div>
      </header>

      {open && (
        <div
          id="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-0 z-[60] flex flex-col bg-[#000000] md:hidden"
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#30363d]/80 px-6">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a]"
              onClick={() => setOpen(false)}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363d] bg-[#161b22] text-[#6fd396]">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              </span>
              <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#f3f5f7]">
                Phish<span className="text-[#52b77a]">Lens</span>
              </span>
            </Link>

            <button
              type="button"
              aria-label="Close menu"
              className="rounded-lg border border-[#30363d] bg-[#161b22] p-2 text-[#f3f5f7] transition-colors hover:bg-[#1f2630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a]"
              onClick={() => setOpen(false)}
            >
              <X className="h-5 w-5" strokeWidth={1.6} />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-1 flex-col gap-2 overflow-y-auto px-6 py-6">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52b77a] ${
                    active
                      ? 'border-[#224732] bg-[#102419] text-[#f3f5f7]'
                      : 'border-[#30363d]/70 bg-[#161b22]/80 text-[#d8dee6] hover:border-[#30363d] hover:bg-[#1c232d] hover:text-[#f3f5f7]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#6fd396]">
                      Current
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[#30363d]/70 px-6 py-4 text-xs text-[#646d7a]">
            Safe by default, verified before you click
          </div>
        </div>
      )}
    </>
  );
}
