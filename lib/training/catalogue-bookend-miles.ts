/** Warmup + work + cooldown for a catalogue row. Reads workoutBody. */

type BookendInput = {
  workoutBody?: unknown;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function legMiles(leg: Record<string, unknown>): number {
  if (leg.useScheduleMiles) return 0;
  if (leg.durationType === "TIME") return 0;
  const value = Number(leg.durationValue);
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (leg.distanceUnit === "meters") return value / 1609.34;
  return value;
}

export function catalogueWarmupWorkCooldownMiles(row: BookendInput | null | undefined): number | null {
  if (!row || !isRecord(row.workoutBody) || !Array.isArray(row.workoutBody.items)) return null;
  let total = 0;
  for (const item of row.workoutBody.items) {
    if (!isRecord(item)) continue;
    if (item.kind === "repeat") {
      const legs = Array.isArray(item.legs) ? item.legs : [];
      const cycle = legs.reduce((sum, leg) => sum + (isRecord(leg) ? legMiles(leg) : 0), 0);
      const rc = Number(item.repeatCount);
      const repeat = Number.isFinite(rc) && rc >= 1 ? rc : 1;
      total += cycle * repeat;
      continue;
    }
    total += legMiles(item);
  }
  if (total <= 0) return null;
  return Math.round(total * 10) / 10;
}
