export const WORKOUT_BODY_VERSION = 1 as const;

export const BODY_INTENSITIES = [
  "WARMUP",
  "COOLDOWN",
  "ACTIVE",
  "RECOVERY",
  "INTERVAL",
] as const;

export type BodyIntensity = (typeof BODY_INTENSITIES)[number];

export type BodyLegDraft = {
  title: string;
  durationType: "DISTANCE" | "TIME";
  durationValue: string;
  distanceUnit: "miles" | "meters";
  paceOffsetSecPerMile: string;
  paceKey: string;
  intensity: BodyIntensity;
  intendedHeartRateZone: string;
  intendedHRBpmLow: string;
  intendedHRBpmHigh: string;
  useScheduleMiles: boolean;
  scaleToScheduleRemainder: boolean;
  fractionOfSchedule: string;
};

export type BodyItemDraft =
  | ({ kind: "leg" } & BodyLegDraft)
  | {
      kind: "repeat";
      repeatCount: string;
      recoveryDurationSeconds: string;
      legs: BodyLegDraft[];
    };

export type WorkoutBodyDraft = {
  version: typeof WORKOUT_BODY_VERSION;
  items: BodyItemDraft[];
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

export function emptyLeg(partial?: Partial<BodyLegDraft>): BodyLegDraft {
  return {
    title: "",
    durationType: "DISTANCE",
    durationValue: "",
    distanceUnit: "miles",
    paceOffsetSecPerMile: "",
    paceKey: "",
    intensity: "ACTIVE",
    intendedHeartRateZone: "",
    intendedHRBpmLow: "",
    intendedHRBpmHigh: "",
    useScheduleMiles: false,
    scaleToScheduleRemainder: false,
    fractionOfSchedule: "",
    ...partial,
  };
}

export function defaultWorkoutBodyDraft(): WorkoutBodyDraft {
  return {
    version: WORKOUT_BODY_VERSION,
    items: [
      {
        kind: "leg",
        ...emptyLeg({
          title: "Warmup",
          durationValue: "1.5",
          intensity: "WARMUP",
        }),
      },
      {
        kind: "leg",
        ...emptyLeg({
          title: "Main set",
          durationValue: "3",
          intensity: "ACTIVE",
        }),
      },
      {
        kind: "leg",
        ...emptyLeg({
          title: "Cooldown",
          durationValue: "1.5",
          intensity: "COOLDOWN",
        }),
      },
    ],
  };
}

function legFromRaw(raw: unknown): BodyLegDraft | null {
  if (!isRecord(raw)) return null;
  const title = str(raw.title).trim();
  if (!title) return null;
  const durationType = raw.durationType === "TIME" ? "TIME" : "DISTANCE";
  return emptyLeg({
    title,
    durationType,
    durationValue: str(raw.durationValue),
    distanceUnit: raw.distanceUnit === "meters" ? "meters" : "miles",
    paceOffsetSecPerMile: str(raw.paceOffsetSecPerMile),
    paceKey: str(raw.paceKey),
    intensity: intensityOf(raw.intensity, title),
    intendedHeartRateZone: str(raw.intendedHeartRateZone),
    intendedHRBpmLow: str(raw.intendedHRBpmLow),
    intendedHRBpmHigh: str(raw.intendedHRBpmHigh),
    useScheduleMiles: raw.useScheduleMiles === true,
    scaleToScheduleRemainder: raw.scaleToScheduleRemainder === true,
    fractionOfSchedule: str(raw.fractionOfSchedule),
  });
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
  if (!isRecord(json) || !Array.isArray(json.items) || json.items.length === 0) return null;
  const items: BodyItemDraft[] = [];
  for (const row of json.items) {
    if (!isRecord(row)) continue;
    if (row.kind === "repeat") {
      const legs = Array.isArray(row.legs)
        ? row.legs.map(legFromRaw).filter((leg): leg is BodyLegDraft => Boolean(leg))
        : [];
      if (legs.length === 0) continue;
      items.push({
        kind: "repeat",
        repeatCount: str(row.repeatCount) || "2",
        recoveryDurationSeconds: str(row.recoveryDurationSeconds),
        legs,
      });
      continue;
    }
    const leg = legFromRaw(row);
    if (leg) items.push({ kind: "leg", ...leg });
  }
  if (items.length === 0) return null;
  return { version: WORKOUT_BODY_VERSION, items };
}

function numOrNull(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function serializeLeg(leg: BodyLegDraft): Record<string, unknown> | null {
  const title = leg.title.trim();
  if (!title || title === "Work") return null;
  const durationValue = Number(leg.durationValue);
  if (!Number.isFinite(durationValue) || durationValue < 0) return null;
  const out: Record<string, unknown> = {
    title,
    durationType: leg.durationType,
    durationValue,
    intensity: leg.intensity,
  };
  if (leg.durationType === "DISTANCE") out.distanceUnit = leg.distanceUnit;
  const offset = numOrNull(leg.paceOffsetSecPerMile);
  if (offset != null) out.paceOffsetSecPerMile = Math.round(offset);
  if (leg.paceKey.trim()) out.paceKey = leg.paceKey.trim();
  if (leg.intendedHeartRateZone.trim()) {
    out.intendedHeartRateZone = leg.intendedHeartRateZone.trim();
  }
  const hrLow = numOrNull(leg.intendedHRBpmLow);
  const hrHigh = numOrNull(leg.intendedHRBpmHigh);
  if (hrLow != null) out.intendedHRBpmLow = Math.round(hrLow);
  if (hrHigh != null) out.intendedHRBpmHigh = Math.round(hrHigh);
  if (leg.useScheduleMiles) out.useScheduleMiles = true;
  if (leg.scaleToScheduleRemainder) out.scaleToScheduleRemainder = true;
  const frac = numOrNull(leg.fractionOfSchedule);
  if (frac != null) out.fractionOfSchedule = frac;
  return out;
}

export function serializeWorkoutBodyDraft(
  draft: WorkoutBodyDraft
): { ok: true; body: { version: 1; items: Record<string, unknown>[] } } | { ok: false; error: string } {
  const items: Record<string, unknown>[] = [];
  for (const item of draft.items) {
    if (item.kind === "repeat") {
      const repeatCount = Math.floor(Number(item.repeatCount));
      if (!Number.isFinite(repeatCount) || repeatCount < 2) {
        return { ok: false, error: "repeat blocks need a repeat count of 2 or more" };
      }
      const legs: Record<string, unknown>[] = [];
      for (const leg of item.legs) {
        const serialized = serializeLeg(leg);
        if (!serialized) {
          return { ok: false, error: "each workoutBody step needs a human segment title and duration" };
        }
        legs.push(serialized);
      }
      if (legs.length === 0) {
        return { ok: false, error: "each repeat needs at least one named step" };
      }
      const rec: Record<string, unknown> = { kind: "repeat", repeatCount, legs };
      const recSec = numOrNull(item.recoveryDurationSeconds);
      if (recSec != null && recSec > 0) rec.recoveryDurationSeconds = Math.round(recSec);
      items.push(rec);
      continue;
    }
    const serialized = serializeLeg(item);
    if (!serialized) {
      return { ok: false, error: "each workoutBody step needs a human segment title and duration" };
    }
    items.push({ kind: "leg", ...serialized });
  }
  if (items.length === 0) {
    return { ok: false, error: "workoutBody needs at least one named step" };
  }
  return { ok: true, body: { version: 1, items } };
}
