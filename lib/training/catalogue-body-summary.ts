/** List/table body lines from imprint `workoutBody` (aligned with prod summarizeWorkoutBody). */

type SegmentLike = {
  title?: string;
  intensity?: string;
  durationType?: string;
  durationValue?: number;
  distanceUnit?: string;
  goalRacePace?: boolean;
  paceSecPerMileLow?: number;
  paceSecPerMileHigh?: number;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseBody(json: unknown): { workBlocks: Array<{ title: string; repeatCount: number; segments: SegmentLike[] }> } | null {
  if (!isRecord(json) || !Array.isArray(json.workBlocks)) return null;
  const workBlocks = json.workBlocks
    .filter(isRecord)
    .map((block) => ({
      title: typeof block.title === "string" ? block.title : "Work",
      repeatCount: Math.max(1, Number(block.repeatCount) || 1),
      segments: (Array.isArray(block.segments) ? block.segments : []).filter(isRecord) as SegmentLike[],
    }));
  return workBlocks.length ? { workBlocks } : null;
}

function formatPaceBand(seg: SegmentLike): string | null {
  const low = seg.paceSecPerMileLow;
  const high = seg.paceSecPerMileHigh;
  if (low == null || high == null) return null;
  const fmt = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };
  return `${fmt(Math.min(low, high))}–${fmt(Math.max(low, high))}`;
}

function formatSegment(seg: SegmentLike): string {
  const title = seg.title?.trim() || "Segment";
  const band = formatPaceBand(seg);
  let base: string;
  if (seg.goalRacePace) base = `${title}: goal race pace`;
  else if (seg.durationType === "TIME")
    base = `${title}: ${seg.durationValue ?? "?"} min`;
  else if (seg.distanceUnit === "meters")
    base = `${title}: ${Math.round(seg.durationValue ?? 0)} m`;
  else base = `${title}: ${Math.round((seg.durationValue ?? 0) * 100) / 100} mi`;
  return band ? `${base} @ ${band}` : base;
}

export function summarizeWorkoutBody(json: unknown): string[] {
  const body = parseBody(json);
  if (!body) return [];
  const lines: string[] = [];
  for (const block of body.workBlocks) {
    const bits = block.segments.map((seg) => formatSegment(seg));
    if (block.repeatCount > 1) {
      lines.push(`${block.title} ×${block.repeatCount}: ${bits.join(" + ")}`);
    } else if (block.segments.length > 1) {
      lines.push(`${block.title}: ${bits.join(" + ")}`);
    } else {
      lines.push(bits[0] ?? block.title);
    }
  }
  return lines;
}

export function bodyListCell(json: unknown, maxLines = 3): string {
  const lines = summarizeWorkoutBody(json);
  if (!lines.length) return "—";
  const shown = lines.slice(0, maxLines);
  const extra = lines.length > maxLines ? ` (+${lines.length - maxLines})` : "";
  return shown.join(" · ") + extra;
}