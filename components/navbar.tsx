'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#threats', label: 'Threats' },
  { href: '/quiz', label: 'Quiz' },
  { href: '/what-to-do', label: 'What to do' },
  { href: '/history', label: 'History' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#30363d]/70 bg-[#000000]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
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

        <nav className="hidden items-center gap-6 text-[13px] text-[#9ba3af] md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`transition-colors hover:text-[#f3f5f7] ${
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
          className="rounded-lg p-2 text-[#9ba3af] transition-colors hover:bg-white/[0.06] hover:text-[#f3f5f7] md:hidden"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-[#30363d]/70 bg-[#000000] px-6 py-3 md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2 text-sm text-[#9ba3af] transition-colors hover:bg-white/[0.06] hover:text-[#f3f5f7]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
