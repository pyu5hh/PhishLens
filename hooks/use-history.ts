'use client';

import { useEffect, useState } from 'react';

export type HistoryToolId = 'url' | 'qr' | 'upi' | 'message' | 'lookalike' | 'redirect';

export const HISTORY_TOOL_LABEL: Record<HistoryToolId, string> = {
  url: 'Scan a Link',
  qr: 'Upload QR',
  upi: 'UPI Check',
  message: 'WhatsApp Fraud',
  lookalike: 'Lookalike Check',
  redirect: 'Redirect Tracer',
};

export interface HistoryEntry {
  id: string;
  tool: HistoryToolId;
  summary: string;
  score: number | null;
  verdict: 'safe' | 'suspicious' | 'high-risk';
  verdictLabel?: string;
  timestamp: string;
}

const KEY = 'phishguard-history';
const MAX_ENTRIES = 20;
const HISTORY_EVENT = 'phishlens-history-updated';

const VALID_TOOLS = new Set<HistoryToolId>([
  'url',
  'qr',
  'upi',
  'message',
  'lookalike',
  'redirect',
]);

export function formatInrAmount(raw: string | null | undefined): string {
  if (!raw) return '';
  const cleaned = raw.replace(/,/g, '').trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num) || cleaned === '') return raw;
  return num.toLocaleString('en-IN');
}

export function defangForHistory(value: string, maxLen = 96): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Checked item';
  const defanged = trimmed
    .replace(/^https:\/\//i, 'hxxps://')
    .replace(/^http:\/\//i, 'hxxp://')
    .replace(/^upi:\/\//i, 'upi[:]//')
    .replace(/\./g, '[.]')
    .replace(/@/g, '[@]');
  if (defanged.length <= maxLen) return defanged;
  return `${defanged.slice(0, maxLen - 1)}…`;
}

function normalizeEntry(raw: unknown): HistoryEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;

  const verdict = o.verdict;
  if (verdict !== 'safe' && verdict !== 'suspicious' && verdict !== 'high-risk') {
    return null;
  }

  const timestamp = typeof o.timestamp === 'string' && o.timestamp ? o.timestamp : null;
  if (!timestamp) return null;

  const scoreVal = o.score;
  const score =
    scoreVal === null || scoreVal === undefined
      ? null
      : typeof scoreVal === 'number' && Number.isFinite(scoreVal) && scoreVal >= 0 && scoreVal <= 100
        ? Math.round(scoreVal)
        : null;

  // Migrate legacy URL-only entries safely
  if (typeof o.url === 'string' && !o.tool) {
    return {
      id: `url-${timestamp}`,
      tool: 'url',
      summary: defangForHistory(o.url),
      score,
      verdict,
      timestamp,
    };
  }

  if (typeof o.tool !== 'string' || !VALID_TOOLS.has(o.tool as HistoryToolId)) {
    return null;
  }
  if (typeof o.summary !== 'string' || o.summary.trim().length === 0) {
    return null;
  }

  return {
    id: typeof o.id === 'string' && o.id ? o.id : `${o.tool}-${timestamp}`,
    tool: o.tool as HistoryToolId,
    summary: o.summary.slice(0, 140),
    score,
    verdict,
    verdictLabel: typeof o.verdictLabel === 'string' ? o.verdictLabel.slice(0, 40) : undefined,
    timestamp,
  };
}

function readStoredEntries(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const normalized: HistoryEntry[] = [];
    for (const item of parsed) {
      const entry = normalizeEntry(item);
      if (entry) normalized.push(entry);
      if (normalized.length >= MAX_ENTRIES) break;
    }
    return normalized;
  } catch {
    return [];
  }
}

export function recordHistoryEntry(input: Omit<HistoryEntry, 'id' | 'timestamp'> & { timestamp?: string }): void {
  if (typeof window === 'undefined') return;
  const timestamp = input.timestamp ?? new Date().toISOString();
  const entry: HistoryEntry = {
    id: `${input.tool}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tool: input.tool,
    summary: input.summary.trim().slice(0, 140) || `${HISTORY_TOOL_LABEL[input.tool]} check`,
    score:
      input.score === null
        ? null
        : Math.max(0, Math.min(100, Math.round(input.score))),
    verdict: input.verdict,
    verdictLabel: input.verdictLabel,
    timestamp,
  };

  try {
    const prev = readStoredEntries();
    const deduped = prev.filter(
      (item) => !(item.tool === entry.tool && item.summary === entry.summary),
    );
    const next = [entry, ...deduped].slice(0, MAX_ENTRIES);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {
    // storage full or unavailable
  }
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setEntries(readStoredEntries());
    };
    sync();
    setHydrated(true);

    window.addEventListener(HISTORY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HISTORY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const add = (input: Omit<HistoryEntry, 'id' | 'timestamp'> & { timestamp?: string }) => {
    recordHistoryEntry(input);
  };

  const clear = () => {
    setEntries([]);
    try {
      localStorage.removeItem(KEY);
      window.dispatchEvent(new Event(HISTORY_EVENT));
    } catch {
      // ignore
    }
  };

  return { entries, add, clear, hydrated };
}
