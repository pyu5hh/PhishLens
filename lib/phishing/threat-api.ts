import { createHash } from 'node:crypto';
import type { CheckResult } from './types';

export interface ThreatApiResult {
  status: 'clean' | 'flagged' | 'skipped' | 'error';
  message: string;
  score: number;
}

// Placeholder integration for a real threat intelligence API
// (VirusTotal or Google Safe Browsing). Set THREAT_API_KEY to enable it.
// Currently stubbed: replace the body with a real fetch call when ready.
export async function queryThreatApi(url: URL): Promise<ThreatApiResult> {
  const apiKey = process.env.THREAT_API_KEY;
  if (!apiKey) {
    return {
      status: 'skipped',
      message: 'No threat API key configured — heuristics-only mode.',
      score: 0,
    };
  }

  const urlId = createHash('sha256').update(url.href).digest('hex');

  try {
    // Example: VirusTotal v3 URL report endpoint.
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { 'x-apikey': apiKey },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        status: 'error',
        message: 'Threat API returned an error — falling back to heuristics only.',
        score: 0,
      };
    }

    const data = (await res.json()) as {
      data?: { attributes?: { last_analysis_stats?: Record<string, number> } };
    };
    const stats = data?.data?.attributes?.last_analysis_stats;
    const malicious = (stats?.malicious ?? 0) + (stats?.suspicious ?? 0);

    if (malicious > 0) {
      return {
        status: 'flagged',
        message: `Flagged by ${malicious} security vendor(s) on VirusTotal.`,
        score: Math.min(100, 60 + malicious * 8),
      };
    }
    return {
      status: 'clean',
      message: 'No security vendors flagged this URL on VirusTotal.',
      score: 0,
    };
  } catch {
    return {
      status: 'error',
      message: 'Threat API could not be reached — falling back to heuristics only.',
      score: 0,
    };
  }
}
