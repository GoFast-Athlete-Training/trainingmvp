/** Warmup + work + cooldown for a catalogue row. Reads workoutBody. */

type BookendInput = {
  workoutBody?: unknown;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function segmentMiles(seg: Record<string, unknown>): number {
  if (seg.durationType === "TIME") return 0;
  const value = Number(seg.durationValue);
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (seg.distanceUnit === "meters") return value / 1609.34;
  return value;
}

export function catalogueWarmupWorkCooldownMiles(row: BookendInput | null | undefined): number | null {
  if (!row || !isRecord(row.workoutBody) || !Array.isArray(row.workoutBody.workBlocks)) {
    return null;
  }
  let total = 0;
  for (const block of row.workoutBody.workBlocks) {
    if (!isRecord(block) || !Array.isArray(block.segments)) continue;
    const cycle = block.segments.reduce(
      (sum, seg) => sum + (isRecord(seg) ? segmentMiles(seg) : 0),
      0
    );
    const rc = Number(block.repeatCount);
    const repeat = Number.isFinite(rc) && rc >= 1 ? rc : 1;
    total += cycle * repeat;
  }
  if (total <= 0) return null;
  return Math.round(total * 10) / 10;
}