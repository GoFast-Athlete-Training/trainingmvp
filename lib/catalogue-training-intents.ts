/** Align with product API: `trainingIntent` is one optional string (why). */

export function normalizeTrainingIntentString(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t) return null;
    if (t.startsWith("[")) {
      try {
        return normalizeTrainingIntentString(JSON.parse(t) as unknown);
      } catch {
        return t;
      }
    }
    const lines = t
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length > 1) return lines.join(". ");
    return t;
  }
  if (Array.isArray(raw)) {
    const parts = raw
      .filter((v): v is string => typeof v === "string")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return null;
    return [...new Set(parts)].join(". ");
  }
  return null;
}

export function parseTrainingIntentFromCell(raw: string): string | null {
  return normalizeTrainingIntentString(raw);
}

/** @deprecated */
export function normalizeTrainingIntentArray(values: string[]): string[] {
  return values.map((s) => s.trim()).filter(Boolean);
}