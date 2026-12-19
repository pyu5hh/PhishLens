'use client';

import { useEffect, useState } from 'react';

export interface HistoryEntry {
  url: string;
  score: number;
  verdict: 'safe' | 'suspicious' | 'high-risk';
  timestamp: string;
}

const KEY = 'phishguard-history';

function isValidHttpUrl(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidEntry(e: unknown): e is HistoryEntry {
  if (typeof e !== 'object' || e === null) return false;
  const o = e as Record<string, unknown>;
  return (
    typeof o.url === 'string' &&
    isValidHttpUrl(o.url) &&
    typeof o.score === 'number' &&
    Number.isFinite(o.score) &&
    o.score >= 0 &&
    o.score <= 100 &&
    typeof o.timestamp === 'string' &&
    (o.verdict === 'safe' || o.verdict === 'suspicious' || o.verdict === 'high-risk')
  );
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setEntries(parsed.filter(isValidEntry).slice(0, 5));
        }
      }
    } catch {
      // corrupted or unavailable storage: start empty
    }
    setHydrated(true);
  }, []);

  const add = (entry: HistoryEntry) => {
    setEntries((prev) => {
      const next = [entry, ...prev.filter((e) => e.url !== entry.url)].slice(0, 5);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // storage full or unavailable: keep in-memory only
      }
      return next;
    });
  };

  const clear = () => {
    setEntries([]);
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  };

  return { entries, add, clear, hydrated };
}
