export function calculateConsistency(jitter: number | null, threshold: number): number {
  if (jitter === null) return 100;
  return Math.round(Math.max(0, 100 - (jitter / threshold) * 100) * 100) / 100;
}
