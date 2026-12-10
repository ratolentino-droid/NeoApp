// Only suggest an unambiguous whole-number line. The user must verify it.
export function parseMeterOcrText(text: string): number | null {
  const candidates = new Set<number>();
  for (const line of text.split(/\r?\n/)) {
    const match = line.trim().match(/^(\d{1,16})(?:\s*kwh)?$/i);
    if (!match) continue;
    const value = Number(match[1]);
    if (Number.isSafeInteger(value)) candidates.add(value);
  }
  return candidates.size === 1 ? [...candidates][0] : null;
}

// The meters in this trial have a small two-digit display code and a larger
// 3–6 digit whole-number reading. Reject ambiguous candidates and decimals.
export function parseMeterDisplayText(text: string): string | null {
  const candidates = new Set<string>();
  // OCR.space can mistake a narrow seven-segment 1 for a slash.
  // Only consider it inside a 5–6 digit reading; users must verify it.
  const normalizedText = text.replace(/\b(\d{2,3})\/(\d{2,3})\b/g, (match, left: string, right: string) =>
    left.length + right.length <= 5 ? `${left}1${right}` : match,
  );
  for (const match of normalizedText.matchAll(/\b\d[\d,]*\b/g)) {
    const start = match.index ?? 0;
    const before = normalizedText[start - 1];
    const after = normalizedText[start + match[0].length];
    if (before === '.' || before === ',' || after === '.' || after === ',') continue;
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(match[0])) continue;
    const digits = match[0].replace(/,/g, '');
    if (digits.length >= 3 && digits.length <= 6) candidates.add(digits);
  }
  return candidates.size === 1 ? [...candidates][0] : null;
}

// Conflicting passes are unsafe to suggest; a single successful pass still
// needs the user's visual verification.
export function reconcileMeterCandidates(values: string[]): string | null {
  const unique = new Set(values);
  return unique.size === 1 ? [...unique][0] : null;
}
