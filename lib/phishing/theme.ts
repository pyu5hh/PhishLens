import type { Verdict } from './types';

export const VERDICT_THEME: Record<
  Verdict,
  { accent: string; text: string; badge: string; stroke: string }
> = {
  safe: {
    accent: 'text-[#6fd396]',
    text: 'text-[#6fd396]',
    badge: 'bg-[#102419] text-[#6fd396] ring-1 ring-[#224732]',
    stroke: '#52b77a',
  },
  suspicious: {
    accent: 'text-[#eab85c]',
    text: 'text-[#eab85c]',
    badge: 'bg-[#241d0f] text-[#eab85c] ring-1 ring-[#4a3918]',
    stroke: '#d9a441',
  },
  'high-risk': {
    accent: 'text-[#f07570]',
    text: 'text-[#f07570]',
    badge: 'bg-[#261213] text-[#f07570] ring-1 ring-[#4f2224]',
    stroke: '#e05a54',
  },
};

export const STATUS_META = {
  pass: {
    color: 'text-[#6fd396]',
    bg: 'bg-[#102419] border-[#224732]',
    label: 'Pass',
  },
  warn: {
    color: 'text-[#eab85c]',
    bg: 'bg-[#241d0f] border-[#4a3918]',
    label: 'Caution',
  },
  fail: {
    color: 'text-[#f07570]',
    bg: 'bg-[#261213] border-[#4f2224]',
    label: 'Failed',
  },
} as const;
