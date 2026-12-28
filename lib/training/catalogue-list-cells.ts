/** List/table display helpers — aligned with Company training-engine catalogue page. */

export type CatalogueListRow = {
  workoutBody?: unknown;
  trainingIntent?: string[] | null;
  runSubType?: string | null;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function trainingIntentListCell(it: CatalogueListRow): string {
  const ti = it.trainingIntent;
  if (!Array.isArray(ti) || ti.length === 0) return "—";
  return ti.filter(Boolean).join(", ");
}

export function paceCell(it: CatalogueListRow): string {
  const body = it.workoutBody;
  if (isRecord(body) && Array.isArray(body.items)) {
    const repeat = body.items.find((item) => isRecord(item) && item.kind === "repeat");
    if (isRecord(repeat)) {
      const segs = Array.isArray(repeat.legs) ? repeat.legs.length : 0;
      const rc = Number(repeat.repeatCount);
      return `repeat ×${Number.isFinite(rc) && rc >= 1 ? rc : "?"} · ${segs} seg${segs === 1 ? "" : "s"}`;
    }
    const work = body.items.filter(
      (item) => isRecord(item) && item.kind !== "repeat" && item.intensity !== "WARMUP" && item.intensity !== "COOLDOWN"
    );
    if (work.length > 1) return `${work.length} segs`;
  }
  return "body";
}

export function repsCell(it: CatalogueListRow): string {
  const body = it.workoutBody;
  if (!isRecord(body) || !Array.isArray(body.items)) return "—";
  const repeat = body.items.find((item) => isRecord(item) && item.kind === "repeat");
  if (!isRecord(repeat) || !Array.isArray(repeat.legs) || repeat.legs.length === 0) return "—";
  const work = repeat.legs[0];
  if (!isRecord(work) || work.distanceUnit !== "meters") return "—";
  const reps = Number(repeat.repeatCount);
  const meters = Number(work.durationValue);
  return Number.isFinite(reps) && Number.isFinite(meters) ? `${reps}×${meters}m` : "—";
}
