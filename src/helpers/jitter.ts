export function calculateJitter(times: number[]): number | null {
  if (times.length < 2) return null;
  let sum = 0;
  for (let i = 1; i < times.length; i++) {
    sum += Math.abs(times[i] - times[i - 1]);
  }
  return sum / (times.length - 1);
}
