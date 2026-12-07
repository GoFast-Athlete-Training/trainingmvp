/** Date display helpers for coach plan hub (no timezone drift on YYYY-MM-DD). */

export function formatPlanDateDisplay(
  ymdOrIso: string,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
): string {
  const base = ymdOrIso.trim().slice(0, 10);
  const anchor = new Date(`${base}T12:00:00`);
  return anchor.toLocaleDateString(undefined, options);
}

export function localTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function weekRangeLabelFromDays(days: { dateKey: string }[]): string | undefined {
  if (days.length === 0) return undefined;
  const sorted = [...days].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const first = sorted[0]!.dateKey;
  const last = sorted[sorted.length - 1]!.dateKey;
  const left = formatPlanDateDisplay(first, { month: "short", day: "numeric" });
  const right = formatPlanDateDisplay(last, { month: "short", day: "numeric", year: "numeric" });
  return `${left} – ${right}`;
}