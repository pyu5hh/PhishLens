export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface CheckResult {
  id: string;
  label: string;
  status: CheckStatus;
  explanation: string;
}

export type Verdict = 'safe' | 'suspicious' | 'high-risk';

export interface ScanResponse {
  url: string;
  score: number;
  verdict: Verdict;
  checks: CheckResult[];
  timestamp: string;
  threatApi: {
    enabled: boolean;
    status: 'clean' | 'flagged' | 'skipped' | 'error';
    message: string;
  };
}

export function getVerdict(score: number): Verdict {
  if (score <= 25) return 'safe';
  if (score <= 60) return 'suspicious';
  return 'high-risk';
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  safe: 'Safe',
  suspicious: 'Suspicious',
  'high-risk': 'High Risk',
};
