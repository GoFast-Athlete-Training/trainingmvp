export const BODY_INTENSITIES = [
  "WARMUP",
  "COOLDOWN",
  "ACTIVE",
  "RECOVERY",
  "INTERVAL",
] as const;

export type BodyIntensity = (typeof BODY_INTENSITIES)[number];

export type SegmentDraft = {
  title: string;
  durationType: "DISTANCE" | "TIME";
  durationValue: string;
  distanceUnit: "miles" | "meters";
  paceOffset: string;
  goalRacePace: boolean;
  hrTargetBpm: string;
  intensity: BodyIntensity;
};

export type WorkBlockDraft = {
  title: string;
  repeatCount: string;
  segments: SegmentDraft[];
};

export type WorkoutBodyDraft = {
  workBlocks: WorkBlockDraft[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: unknown): string {
  if (v == null) return "";
  return String(v);
}

function intensityOf(raw: unknown, title: string): BodyIntensity {
  if (typeof raw === "string" && (BODY_INTENSITIES as readonly string[]).includes(raw)) {
    return raw as BodyIntensity;
  }
  const t = title.toLowerCase();
  if (t.includes("warmup") || t.includes("warm-up")) return "WARMUP";
  if (t.includes("cooldown") || t.includes("cool-down")) return "COOLDOWN";
  if (t.includes("recovery") || t.includes("jog") || t.includes("rest")) return "RECOVERY";
  return "ACTIVE";
}

export function emptySegment(partial?: Partial<SegmentDraft>): SegmentDraft {
  return {
    title: "",
    durationType: "DISTANCE",
    durationValue: "",
    distanceUnit: "miles",
    paceOffset: "",
    goalRacePace: false,
    hrTargetBpm: "",
    intensity: "ACTIVE",
    ...partial,
  };
}

export function emptyWorkBlock(partial?: Partial<WorkBlockDraft>): WorkBlockDraft {
  return {
    title: "Work",
    repeatCount: "1",
    segments: [emptySegment({ title: "Main set" })],
    ...partial,
  };
}

export function defaultWorkoutBodyDraft(): WorkoutBodyDraft {
  return {
    workBlocks: [
      emptyWorkBlock({
        title: "Warmup",
        repeatCount: "1",
        segments: [
          emptySegment({
            title: "Warmup",
            durationValue: "1.5",
            intensity: "WARMUP",
          }),
        ],
      }),
      emptyWorkBlock({
        title: "Main set",
        repeatCount: "1",
        segments: [
          emptySegment({
            title: "Main set",
            durationValue: "3",
            intensity: "ACTIVE",
          }),
        ],
      }),
      emptyWorkBlock({
        title: "Cooldown",
        repeatCount: "1",
        segments: [
          emptySegment({
            title: "Cooldown",
            durationValue: "1.5",
            intensity: "COOLDOWN",
          }),
        ],
      }),
    ],
  };
}

function segmentFromRaw(raw: unknown): SegmentDraft | null {
  if (!isRecord(raw)) return null;
  const title = str(raw.title).trim();
  if (!title) return null;
  const durationType = raw.durationType === "TIME" ? "TIME" : "DISTANCE";
  const goalRacePace = raw.goalRacePace === true;
  const paceOffset =
    goalRacePace ? "" : str(raw.paceOffset ?? raw.paceOffsetSecPerMile);
  const pk = str(raw.paceKey).toLowerCase();
  const isMp =
    goalRacePace ||
    pk === "marathonpace" ||
    pk === "goalracepace" ||
    pk === "mp";
  return emptySegment({
    title,
    durationType,
    durationValue: str(raw.durationValue),
    distanceUnit: raw.distanceUnit === "meters" ? "meters" : "miles",
    paceOffset: isMp ? "" : paceOffset,
    goalRacePace: isMp,
    hrTargetBpm: str(raw.hrTargetBpm ?? raw.intendedHRBpmLow),
    intensity: intensityOf(raw.intensity, title),
  });
}

function blockFromRaw(raw: unknown): WorkBlockDraft | null {
  if (!isRecord(raw)) return null;
  const segsRaw = raw.segments ?? raw.legs;
  if (!Array.isArray(segsRaw) || segsRaw.length === 0) return null;
  const segments = segsRaw
    .map(segmentFromRaw)
    .filter((s): s is SegmentDraft => Boolean(s));
  if (segments.length === 0) return null;
  const repeatCount = str(raw.repeatCount) || "1";
  const title = str(raw.title).trim() || segments[0]!.title;
  return { title, repeatCount, segments };
}

function legacyItemsToBlocks(items: unknown[]): WorkBlockDraft[] {
  const blocks: WorkBlockDraft[] = [];
  for (const row of items) {
    if (!isRecord(row)) continue;
    if (row.kind === "repeat") {
      const segs = Array.isArray(row.legs)
        ? row.legs.map(segmentFromRaw).filter((s): s is SegmentDraft => Boolean(s))
        : [];
      if (segs.length === 0) continue;
      blocks.push({
        title: segs.find((s) => s.intensity === "ACTIVE")?.title ?? "Repeat",
        repeatCount: str(row.repeatCount) || "2",
        segments: segs,
      });
      continue;
    }
    const seg = segmentFromRaw(row);
    if (seg) {
      blocks.push({ title: seg.title, repeatCount: "1", segments: [seg] });
    }
  }
  return blocks;
}

export function workoutBodyDraftFromUnknown(raw: unknown): WorkoutBodyDraft | null {
  let json = raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      json = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!isRecord(json)) return null;
  if (Array.isArray(json.workBlocks) && json.workBlocks.length > 0) {
    const workBlocks = json.workBlocks
      .map(blockFromRaw)
      .filter((b): b is WorkBlockDraft => Boolean(b));
    if (workBlocks.length === 0) return null;
    return { workBlocks };
  }
  if (Array.isArray(json.items) && json.items.length > 0) {
    const workBlocks = legacyItemsToBlocks(json.items);
    if (workBlocks.length === 0) return null;
    return { workBlocks };
  }
  return null;
}

function numOrNull(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function serializeSegment(seg: SegmentDraft): Record<string, unknown> | null {
  const title = seg.title.trim();
  if (!title || title === "Work") return null;
  const durationValue = Number(seg.durationValue);
  if (!Number.isFinite(durationValue) || durationValue < 0) return null;
  const out: Record<string, unknown> = {
    title,
    durationType: seg.durationType,
    durationValue,
    intensity: seg.intensity === "INTERVAL" ? "ACTIVE" : seg.intensity,
    hrTargetBpm: null,
  };
  if (seg.durationType === "DISTANCE") out.distanceUnit = seg.distanceUnit;
  if (seg.goalRacePace) {
    out.goalRacePace = true;
  } else {
    const offset = numOrNull(seg.paceOffset);
    if (offset != null) out.paceOffset = Math.round(offset);
  }
  const hr = numOrNull(seg.hrTargetBpm);
  if (hr != null) out.hrTargetBpm = Math.round(hr);
  return out;
}

export function serializeWorkoutBodyDraft(
  draft: WorkoutBodyDraft
): { ok: true; body: { workBlocks: Record<string, unknown>[] } } | { ok: false; error: string } {
  const workBlocks: Record<string, unknown>[] = [];
  for (const block of draft.workBlocks) {
    const segments: Record<string, unknown>[] = [];
    for (const seg of block.segments) {
      const serialized = serializeSegment(seg);
      if (!serialized) {
        return {
          ok: false,
          error: "each workoutBody segment needs a human title and duration",
        };
      }
      segments.push(serialized);
    }
    if (segments.length === 0) {
      return { ok: false, error: "each work block needs at least one segment" };
    }
    const repeatCount = Math.max(1, Math.floor(Number(block.repeatCount) || 1));
    const title = block.title.trim() || segments[0]!.title;
    workBlocks.push({ title, segments, repeatCount });
  }
  if (workBlocks.length === 0) {
    return { ok: false, error: "workoutBody needs at least one work block" };
  }
  return { ok: true, body: { workBlocks } };
}