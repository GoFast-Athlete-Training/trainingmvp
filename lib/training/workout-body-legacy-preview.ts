/** Hydrate the current per-type catalogue form from workoutBody. */

type Leg = {
  title?: unknown;
  durationType?: unknown;
  durationValue?: unknown;
  distanceUnit?: unknown;
  paceOffsetSecPerMile?: unknown;
  paceKey?: unknown;
  intensity?: unknown;
  fractionOfSchedule?: unknown;
  useScheduleMiles?: unknown;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function parseBody(json: unknown): { items: unknown[] } | null {
  if (!isRecord(json) || !Array.isArray(json.items) || json.items.length === 0) return null;
  return { items: json.items };
}

function isBookend(leg: Leg, kind: "warmup" | "cooldown"): boolean {
  const intensity = typeof leg.intensity === "string" ? leg.intensity : "";
  const title = typeof leg.title === "string" ? leg.title : "";
  if (kind === "warmup") return intensity === "WARMUP" || /warmup/i.test(title);
  return intensity === "COOLDOWN" || /cooldown/i.test(title);
}

function milesOf(leg: Leg): number | null {
  if (leg.useScheduleMiles) return null;
  if (leg.durationType === "TIME") return null;
  if (leg.distanceUnit === "meters") return null;
  return num(leg.durationValue);
}

function metersOf(leg: Leg): number | null {
  if (leg.durationType === "TIME") return null;
  if (leg.distanceUnit !== "meters") return null;
  return num(leg.durationValue);
}

function asLeg(raw: unknown): Leg | null {
  return isRecord(raw) ? (raw as Leg) : null;
}

export function hydrateCatalogueFormItem<T extends Record<string, unknown>>(
  row: T | null | undefined
): T | null {
  if (!row) return null;
  const body = parseBody(row.workoutBody);
  if (!body) return row;

  let warmupMiles: number | null = null;
  let cooldownMiles: number | null = null;
  let warmupFraction: number | null = null;
  let workFraction: number | null = null;
  let cooldownFraction: number | null = null;
  let workBaseMiles: number | null = null;
  let workBaseReps: number | null = null;
  let workBaseRepMeters: number | null = null;
  let recoveryDistanceMeters: number | null = null;
  let recoveryDurationSeconds: number | null = null;
  let workPaceOffsetSecPerMile: number | null = null;
  let workBasePaceOffsetSecPerMile: number | null = null;
  let recoveryPaceOffsetSecPerMile: number | null = null;
  let segmentPaceDist: unknown = null;
  const workLegs: Leg[] = [];
  let repeat: Record<string, unknown> | null = null;

  for (const raw of body.items) {
    if (!isRecord(raw)) continue;
    if (raw.kind === "repeat") {
      if (!repeat) repeat = raw;
      continue;
    }
    const leg = asLeg(raw);
    if (!leg) continue;
    if (isBookend(leg, "warmup")) {
      warmupMiles = milesOf(leg);
      warmupFraction = num(leg.fractionOfSchedule);
      continue;
    }
    if (isBookend(leg, "cooldown")) {
      cooldownMiles = milesOf(leg);
      cooldownFraction = num(leg.fractionOfSchedule);
      continue;
    }
    workLegs.push(leg);
    if (num(leg.fractionOfSchedule) != null) workFraction = num(leg.fractionOfSchedule);
  }

  if (repeat && Array.isArray(repeat.legs)) {
    const legs = repeat.legs.map(asLeg).filter((l): l is Leg => l != null);
    const work = legs.find((l) => l.intensity !== "RECOVERY") ?? legs[0];
    const recovery = legs.find((l) => l.intensity === "RECOVERY") ?? legs[1];
    workBaseReps = num(repeat.repeatCount);
    if (work) {
      workBaseRepMeters = metersOf(work);
      workBaseMiles = milesOf(work);
      workBasePaceOffsetSecPerMile = num(work.paceOffsetSecPerMile);
      workPaceOffsetSecPerMile = num(work.paceOffsetSecPerMile);
    }
    if (recovery) {
      if (recovery.durationType === "TIME") {
        const mins = num(recovery.durationValue);
        recoveryDurationSeconds = mins != null ? Math.round(mins * 60) : null;
      } else {
        recoveryDistanceMeters = metersOf(recovery);
      }
      recoveryPaceOffsetSecPerMile = num(recovery.paceOffsetSecPerMile);
    }
    const recSec = num(repeat.recoveryDurationSeconds);
    if (recSec != null && recSec > 0) recoveryDurationSeconds = recSec;
    segmentPaceDist = {
      layout: "blockRepeat",
      segments: legs
        .filter((l) => l.intensity !== "RECOVERY" || metersOf(l) != null || milesOf(l) != null)
        .map((l) => ({
          ...(metersOf(l) != null ? { distanceMeters: metersOf(l) } : {}),
          ...(milesOf(l) != null ? { miles: milesOf(l) } : {}),
          ...(num(l.paceOffsetSecPerMile) != null
            ? { paceOffsetSecPerMile: num(l.paceOffsetSecPerMile) }
            : {}),
          ...(typeof l.paceKey === "string" ? { paceKey: l.paceKey } : {}),
        })),
      repeatCount: workBaseReps ?? 1,
      ...(recoveryDurationSeconds != null
        ? { recoveryBetweenCyclesSeconds: recoveryDurationSeconds }
        : {}),
    };
  } else if (workLegs.length === 1) {
    const work = workLegs[0]!;
    workBaseMiles = milesOf(work);
    workPaceOffsetSecPerMile = num(work.paceOffsetSecPerMile);
    workBasePaceOffsetSecPerMile = num(work.paceOffsetSecPerMile);
  } else if (workLegs.length > 1) {
    segmentPaceDist = workLegs.map((l) => ({
      ...(metersOf(l) != null ? { distanceMeters: metersOf(l) } : {}),
      ...(milesOf(l) != null ? { miles: milesOf(l) } : {}),
      ...(num(l.paceOffsetSecPerMile) != null
        ? { paceOffsetSecPerMile: num(l.paceOffsetSecPerMile) }
        : {}),
      ...(typeof l.paceKey === "string" ? { paceKey: l.paceKey } : {}),
    }));
    workPaceOffsetSecPerMile = num(workLegs[0]!.paceOffsetSecPerMile);
  }

  return {
    ...row,
    warmupMiles,
    cooldownMiles,
    warmupFraction,
    workFraction,
    cooldownFraction,
    workBaseMiles,
    workBaseReps,
    workBaseRepMeters,
    recoveryDistanceMeters,
    recoveryDurationSeconds,
    workPaceOffsetSecPerMile,
    workBasePaceOffsetSecPerMile,
    recoveryPaceOffsetSecPerMile,
    segmentPaceDist,
  };
}
