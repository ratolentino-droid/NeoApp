export const ELECTRIC_RATE_PER_KWH = 10.25; // DEMO RATE ONLY: original HTML constant; not a production tariff.

export function formatKwh(value: number): string {
  return `${value.toLocaleString('en-US')} kWh`;
}

export function formatPhp(value: number): string {
  return `₱${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function estimatedBill(current: number, previous: number): number {
  return (current - previous) * ELECTRIC_RATE_PER_KWH;
}

export function shortDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function dateTime(date = new Date()): string {
  return `${shortDate(date)}, ${date.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`;
}

export function isValidMeterReading(input: string, previous: number): boolean {
  const cleaned = input.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(cleaned)) return false;
  const value = Number(cleaned.replace(/,/g, ''));
  return Number.isSafeInteger(value) && value > 0 && value >= previous;
}
