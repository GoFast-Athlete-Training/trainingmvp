"use client";

import { authFetch } from "@/components/AppProviders";
import ExecutionPaceSplits, {
  type StaffPerformanceAnalysis,
} from "@/components/training-manager/ExecutionPaceSplits";
import { useEffect, useState } from "react";

type WorkoutDetail = {
  workoutId: string;
  plannedWorkoutId: string | null;
  title: string;
  workoutType: string;
  planDay: string | null;
  plannedMiles: number | null;
  actualMiles: number | null;
  actualAvgPaceSecPerMile: number | null;
  paceDeltaSecPerMile: number | null;
  garminDetailActivityId: string | null;
  activityName: string | null;
  executionHeadline: string | null;
  executionVerdict: { verdict?: string; category?: string; plannedSummary?: string | null } | null;
  performanceAnalysis?: StaffPerformanceAnalysis | null;
};

function formatPaceSecPerMile(sec: number | null): string {
  if (sec == null || !Number.isFinite(sec) || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}/mi`;
}

function paceDeltaChip(delta: number | null): string | null {
  if (delta == null || !Number.isFinite(delta)) return null;
  if (delta > 0) return `${delta}s fast`;
  if (delta < 0) return `${Math.abs(delta)}s slow`;
  return "on plan";
}

export function CoachWorkoutDetail({
  planId,
  workoutId,
  onClose,
}: {
  planId: string;
  workoutId: string;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<WorkoutDetail | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const res = await authFetch(
          `/api/training/company-plans/${encodeURIComponent(planId)}/workouts/${encodeURIComponent(workoutId)}`,
        );
        const data = (await res.json()) as {
          success?: boolean;
          error?: string;
          workout?: WorkoutDetail;
        };
        if (cancelled) return;
        if (!res.ok || data.success === false || !data.workout) {
          throw new Error(data.error || "Could not load workout");
        }
        setDetail(data.workout);
      } catch (e) {
        if (cancelled) return;
        setDetail(null);
        setError(e instanceof Error ? e.message : "Could not load workout");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [planId, workoutId]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-gray-900">What they ran</p>
        <button type="button" onClick={onClose} className="text-xs text-gray-600 hover:text-gray-900">
          Close
        </button>
      </div>
      {loading ? <p className="mt-2 text-gray-500">Loading…</p> : null}
      {error ? <p className="mt-2 text-red-700">{error}</p> : null}
      {detail ? (
        <div className="mt-2 space-y-1 text-gray-700">
          <p className="font-semibold text-gray-900">{detail.title}</p>
          {detail.plannedWorkoutId ? (
            <p>
              <span className="text-gray-500">plannedWorkoutId:</span>{" "}
              <span className="font-mono text-xs">{detail.plannedWorkoutId}</span>
            </p>
          ) : null}
          <p>
            <span className="text-gray-500">workoutId:</span>{" "}
            <span className="font-mono text-xs">{detail.workoutId}</span>
          </p>
          {detail.garminDetailActivityId ? (
            <p>
              <span className="text-gray-500">Activity:</span>{" "}
              {detail.activityName ?? detail.garminDetailActivityId}
            </p>
          ) : null}
          {detail.executionHeadline ? (
            <p className="font-medium text-gray-900">{detail.executionHeadline}</p>
          ) : null}
          {detail.executionVerdict?.plannedSummary ? (
            <p className="text-gray-600">{detail.executionVerdict.plannedSummary}</p>
          ) : null}
          <p className="tabular-nums">
            {[
              detail.plannedMiles != null ? `Planned ${detail.plannedMiles} mi` : null,
              detail.actualMiles != null ? `Actual ${detail.actualMiles} mi` : null,
              detail.actualAvgPaceSecPerMile != null
                ? formatPaceSecPerMile(detail.actualAvgPaceSecPerMile)
                : null,
              paceDeltaChip(detail.paceDeltaSecPerMile),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <ExecutionPaceSplits
            workoutType={detail.workoutType}
            garminDetailActivityId={detail.garminDetailActivityId}
            performanceAnalysis={detail.performanceAnalysis ?? null}
          />
        </div>
      ) : null}
    </div>
  );
}