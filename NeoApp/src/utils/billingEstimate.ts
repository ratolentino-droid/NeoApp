// An estimate using the current configured rate, not a final bill or historical tariff.
export function estimateCurrentCharge(previous: number | null, current: number | null, rate: number | null): number | null {
  if (previous === null || current === null || rate === null || !Number.isFinite(previous) || !Number.isFinite(current) || !Number.isFinite(rate) || previous < 0 || current < previous || rate < 0) return null;
  const amount = (current - previous) * rate;
  return Number.isFinite(amount) ? amount : null;
}
