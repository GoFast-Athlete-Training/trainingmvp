"use client";

type PhaseAwareLapRow = {
  segmentId: string;
  lapIndex: number;
  phase: string;
  segmentTitle: string | null;
  paceSecPerMile: number | null;
  targetPaceSecPerMile: number | null;
  targetPaceSecPerMileHigh: number | null;
};

type ActivityDerivedLapRow = {
  lapIndex: number;
  avgPaceSecPerMile: number | null;
  distanceMiles: number | null;
  durationSeconds: number;
};

export type StaffPerformanceAnalysis = {
  phaseAwareLaps: PhaseAwareLapRow[];
  activityDerivedLaps: ActivityDerivedLapRow[];
  paceForPaceError: string | null;
  requiresSegmentLevelPaceForPace: boolean;
};

function formatSecPerMile(sec: number | null | undefined): string | null {
  if (sec == null || !Number.isFinite(sec) || sec <= 0) return null;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}/mi`;
}

function formatTargetRange(
  low: number | null,
  high: number | null,
): string {
  const a = formatSecPerMile(low);
  const b = formatSecPerMile(high);
  if (a && b && a !== b) return `${a} – ${b}`;
  return a ?? b ?? "OPEN";
}

function hasPrescription(lap: PhaseAwareLapRow): boolean {
  return lap.targetPaceSecPerMile != null && Number.isFinite(lap.targetPaceSecPerMile);
}

function scoredWorkLaps(analysis: StaffPerformanceAnalysis | null): PhaseAwareLapRow[] {
  if (!analysis) return [];
  return analysis.phaseAwareLaps.filter(
    (lap) => lap.phase === "work" && hasPrescription(lap),
  );
}

function rowTitle(lap: PhaseAwareLapRow, workoutType: string, workOrdinal: number): string {
  if (lap.phase === "warmup") return "Warm-up";
  if (lap.phase === "cooldown") return "Cool-down";
  if (lap.phase === "recovery") return "Recovery";
  if (lap.phase === "activity") return "Activity";
  const wt = workoutType.trim();
  if ((wt === "Easy" || wt === "LongRun") && lap.phase === "work") {
    return `Mile ${workOrdinal + 1}`;
  }
  const t = lap.segmentTitle?.trim() ?? "";
  if (t && t.toLowerCase() !== "work" && t.toLowerCase() !== "segment") return t;
  return `Rep ${workOrdinal + 1}`;
}

export default function ExecutionPaceSplits({
  workoutType,
  garminDetailActivityId,
  performanceAnalysis,
}: {
  workoutType: string;
  garminDetailActivityId: string | null;
  performanceAnalysis: StaffPerformanceAnalysis | null;
}) {
  if (!garminDetailActivityId) {
    return (
      <p className="mt-3 text-xs text-amber-800">
        No Garmin activity linked — planned vs actual splits need a matched activity.
      </p>
    );
  }

  if (!performanceAnalysis) {
    return <p className="mt-3 text-xs text-gray-500">No performance analysis on this stamp.</p>;
  }

  if (performanceAnalysis.paceForPaceError) {
    return (
      <p className="mt-3 text-xs text-amber-800">{performanceAnalysis.paceForPaceError}</p>
    );
  }

  const workLaps = scoredWorkLaps(performanceAnalysis);
  const garminLaps = performanceAnalysis.activityDerivedLaps ?? [];
  const showGarminLaps = garminLaps.length > 0 && workLaps.length === 0;

  if (workLaps.length === 0 && garminLaps.length === 0) {
    return (
      <p className="mt-3 text-xs text-gray-600">
        No lap-level splits stored for this run yet.
      </p>
    );
  }

  return (
    <div className="mt-4 border-t border-gray-200 pt-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-700">
        {showGarminLaps ? "Garmin laps (actual)" : "Planned vs actual (work reps)"}
      </p>
      <ul className="mt-2 space-y-2">
        {showGarminLaps
          ? garminLaps.map((lap) => (
              <li
                key={`g-${lap.lapIndex}`}
                className="rounded border border-gray-200 bg-white px-2 py-2 text-xs"
              >
                <span className="font-medium">Lap {lap.lapIndex + 1}</span>
                <span className="ml-2 tabular-nums text-gray-700">
                  {lap.distanceMiles != null && lap.distanceMiles > 0
                    ? `${lap.distanceMiles.toFixed(2)} mi`
                    : "—"}{" "}
                  · {formatSecPerMile(lap.avgPaceSecPerMile) ?? "—"}
                </span>
              </li>
            ))
          : (() => {
              let workOrdinal = 0;
              return workLaps.map((lap) => {
                const title = rowTitle(lap, workoutType, workOrdinal++);
                return (
                  <li
                    key={`${lap.segmentId}-${lap.lapIndex}`}
                    className="rounded border border-gray-200 bg-white px-2 py-2 text-xs"
                  >
                    <p className="font-medium text-gray-900">{title}</p>
                    <p className="mt-1 tabular-nums text-gray-700">
                      Plan {formatTargetRange(lap.targetPaceSecPerMile, lap.targetPaceSecPerMileHigh)}
                      {" · "}Actual {formatSecPerMile(lap.paceSecPerMile) ?? "—"}
                    </p>
                  </li>
                );
              });
            })()}
      </ul>
    </div>
  );
}