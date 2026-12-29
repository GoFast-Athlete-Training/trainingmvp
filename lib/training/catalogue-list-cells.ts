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
  if (isRecord(body) && Array.isArray(body.workBlocks)) {
    const repeating = body.workBlocks.find((block) => {
      if (!isRecord(block)) return false;
      const rc = Number(block.repeatCount);
      return Number.isFinite(rc) && rc > 1;
    });
    if (isRecord(repeating)) {
      const segs = Array.isArray(repeating.segments) ? repeating.segments.length : 0;
      const rc = Number(repeating.repeatCount);
      return `repeat ×${Number.isFinite(rc) && rc >= 1 ? rc : "?"} · ${segs} seg${segs === 1 ? "" : "s"}`;
    }
    const segCount = body.workBlocks.reduce((sum, block) => {
      if (!isRecord(block) || !Array.isArray(block.segments)) return sum;
      return sum + block.segments.length;
    }, 0);
    if (segCount > 1) return `${segCount} segs`;
  }
  return "body";
}

export function repsCell(it: CatalogueListRow): string {
  const body = it.workoutBody;
  if (!isRecord(body) || !Array.isArray(body.workBlocks)) return "—";
  const repeating = body.workBlocks.find((block) => {
    if (!isRecord(block)) return false;
    return Number(block.repeatCount) > 1;
  });
  if (!isRecord(repeating) || !Array.isArray(repeating.segments) || repeating.segments.length === 0) {
    return "—";
  }
  const work = repeating.segments[0];
  if (!isRecord(work) || work.distanceUnit !== "meters") return "—";
  const reps = Number(repeating.repeatCount);
  const meters = Number(work.durationValue);
  return Number.isFinite(reps) && Number.isFinite(meters) ? `${reps}×${meters}m` : "—";
}