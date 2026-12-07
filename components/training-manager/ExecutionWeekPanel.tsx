"use client";

import { authFetch } from "@/components/AppProviders";
import ExecutionPaceSplits, {
  type StaffPerformanceAnalysis,
} from "@/components/training-manager/ExecutionPaceSplits";
import { useCallback, useEffect, useState, type ReactNode } from "react";

const MI_PER_M = 1609.34;

type WeekPerformance = {
  sessionsPlanned: number;
  sessionsCompleted: number;
  sessionsSkipped: number;
  sessionsMissed: number;
  plannedMetersTotal: number;
  actualMetersMatched: number;
  weeklyMileageCompletionPct: number | null;
  longRunCompleted: boolean;
  longRunCompletionRatio: number | null;
  structuredPaceAvgDeltaSecPerMile: number | null;
};

type WeekDay = {
  workoutId: string | null;
  plannedWorkoutId: string | null;
  dateKey: string;
  title: string;
  workoutType: string;
  status: string;
  statusLabel: string;
  paceDeltaSecPerMile: number | null;
  garminDetailActivityId: string | null;
  workoutCompleted: boolean;
  actualDistanceMeters: number | null;
  actualAvgPaceSecPerMile: number | null;
};

type WeekPayload = {
  weekNumber: number;
  currentWeekNumber: number;
  effectiveWeeks: number;
  weekPerformance: WeekPerformance;
  weekDays: WeekDay[];
};

type ExecutionDetail = {
  workoutId: string;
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

function formatDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return dateKey;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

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

function MileageProgressBar({
  actualMiles,
  plannedMiles,
}: {
  actualMiles: number;
  plannedMiles: number;
}) {
  const pct = plannedMiles > 0 ? Math.min(100, (actualMiles / plannedMiles) * 100) : 0;
  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs text-gray-600 tabular-nums">
        <span>
          {Math.round(actualMiles * 10) / 10} / {Math.round(plannedMiles * 10) / 10} mi
        </span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full bg-sky-700 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function WeekSummary({ wp, weekNumber }: { wp: WeekPerformance; weekNumber: number }) {
  return (
    <section className="rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-3">
      <h2 className="text-sm font-semibold text-gray-900">Week {weekNumber} rollup</h2>
      <p className="mt-1 text-sm font-medium text-gray-900 tabular-nums">
        {wp.sessionsCompleted} of {wp.sessionsPlanned} sessions complete
        {wp.sessionsMissed > 0 ? ` · ${wp.sessionsMissed} missed` : ""}
        {wp.sessionsSkipped > 0 ? ` · ${wp.sessionsSkipped} skipped` : ""}
      </p>
      {wp.plannedMetersTotal > 0 ? (
        <MileageProgressBar
          actualMiles={wp.actualMetersMatched / MI_PER_M}
          plannedMiles={wp.plannedMetersTotal / MI_PER_M}
        />
      ) : null}
      {wp.longRunCompletionRatio != null ? (
        <p className="mt-2 text-sm text-gray-700">
          Long run:{" "}
          {wp.longRunCompleted
            ? `complete (${Math.round(wp.longRunCompletionRatio * 100)}% of planned)`
            : "not complete yet"}
        </p>
      ) : null}
      {wp.structuredPaceAvgDeltaSecPerMile != null ? (
        <p className="mt-1 text-sm text-gray-700">
          Structured pace avg:{" "}
          {wp.structuredPaceAvgDeltaSecPerMile <= 0 ? "on or ahead of plan" : "behind plan"} (
          {wp.structuredPaceAvgDeltaSecPerMile > 0 ? "+" : ""}
          {wp.structuredPaceAvgDeltaSecPerMile} sec/mi)
        </p>
      ) : null}
    </section>
  );
}

function ExecutionWorkoutDetail({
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
  const [detail, setDetail] = useState<ExecutionDetail | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const res = await authFetch(
          `/api/training/company-plans/${encodeURIComponent(planId)}/workouts/${encodeURIComponent(workoutId)}/execution`,
        );
        const data = (await res.json()) as {
          success?: boolean;
          error?: string;
          execution?: ExecutionDetail;
        };
        if (cancelled) return;
        if (!res.ok || data.success === false || !data.execution) {
          throw new Error(data.error || "Could not load execution detail");
        }
        setDetail(data.execution);
      } catch (e) {
        if (cancelled) return;
        setDetail(null);
        setError(e instanceof Error ? e.message : "Could not load execution detail");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [planId, workoutId]);

  return (
    <div className="mt-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-gray-900">Workout stamp detail</p>
        <button type="button" onClick={onClose} className="text-xs text-gray-600 hover:text-gray-900">
          Close
        </button>
      </div>
      {loading ? <p className="mt-2 text-gray-500">Loading…</p> : null}
      {error ? <p className="mt-2 text-red-700">{error}</p> : null}
      {detail ? (
        <div className="mt-2 space-y-1 text-gray-700">
          <p>
            <span className="text-gray-500">workoutId:</span>{" "}
            <span className="font-mono text-xs">{detail.workoutId}</span>
          </p>
          {detail.garminDetailActivityId ? (
            <p>
              <span className="text-gray-500">Activity:</span>{" "}
              {detail.activityName ?? detail.garminDetailActivityId}
            </p>
          ) : (
            <p className="text-amber-800">No Garmin activity linked on this stamp.</p>
          )}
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

function stampStatusLabel(day: GodDayStampFields): string | null {
  if (!day.scheduled) return null;
  if (day.workoutCompleted || day.garminDetailActivityId) return "Done";
  return "Not stamped yet";
}

type GodDayStampFields = {
  scheduled: boolean;
  workoutCompleted: boolean;
  garminDetailActivityId?: string | null;
};

export function executionStampLine(day: GodDayStampFields): ReactNode {
  const label = stampStatusLabel(day);
  if (!label) return null;
  const tone =
    label === "Done" ? "text-emerald-700" : "text-amber-700";
  return <p className={`mt-1 text-xs font-medium ${tone}`}>{label}</p>;
}

export function ExecutionWeekPanel({ planId }: { planId: string }) {
  const [weekNumber, setWeekNumber] = useState<number | null>(null);
  const [effectiveWeeks, setEffectiveWeeks] = useState(1);
  const [payload, setPayload] = useState<WeekPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailWorkoutId, setDetailWorkoutId] = useState<string | null>(null);

  const loadWeek = useCallback(
    async (wn: number | null) => {
      if (!planId) return;
      setLoading(true);
      setError(null);
      setDetailWorkoutId(null);
      try {
        const qs = wn != null ? `?weekNumber=${encodeURIComponent(String(wn))}` : "";
        const res = await authFetch(
          `/api/training/company-plans/${encodeURIComponent(planId)}/week${qs}`,
        );
        const data = (await res.json()) as WeekPayload & {
          success?: boolean;
          error?: string;
        };
        if (!res.ok || data.success === false) {
          throw new Error(data.error || "Could not load week");
        }
        setPayload(data);
        setWeekNumber(data.weekNumber);
        setEffectiveWeeks(data.effectiveWeeks ?? 1);
      } catch (e) {
        setPayload(null);
        setError(e instanceof Error ? e.message : "Could not load week");
      } finally {
        setLoading(false);
      }
    },
    [planId],
  );

  useEffect(() => {
    void loadWeek(null);
  }, [loadWeek]);

  const selectedWeek = weekNumber ?? payload?.currentWeekNumber ?? 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-gray-700">
          Week{" "}
          <select
            value={selectedWeek}
            disabled={loading && !payload}
            onChange={(e) => {
              const wn = parseInt(e.target.value, 10);
              if (!Number.isFinite(wn)) return;
              void loadWeek(wn);
            }}
            className="ml-1 rounded border border-gray-300 px-2 py-1 text-sm"
          >
            {Array.from({ length: Math.max(effectiveWeeks, 1) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
                {payload?.currentWeekNumber === n ? " (current)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? <p className="text-sm text-gray-500">Loading execution…</p> : null}
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {payload ? (
        <>
          <WeekSummary wp={payload.weekPerformance} weekNumber={payload.weekNumber} />
          <section className="rounded-lg border border-gray-200 bg-white">
            <h2 className="border-b border-gray-100 px-3 py-2 text-sm font-semibold text-gray-900">
              Plan days (workout stamps)
            </h2>
            {payload.weekDays.length === 0 ? (
              <p className="px-3 py-3 text-sm text-gray-500">No sessions this week.</p>
            ) : (
              <ul>
                {payload.weekDays.map((day) => {
                  const actualMi =
                    day.actualDistanceMeters != null && day.actualDistanceMeters > 0
                      ? Math.round((day.actualDistanceMeters / MI_PER_M) * 10) / 10
                      : null;
                  const paceChip = paceDeltaChip(day.paceDeltaSecPerMile);
                  const open = detailWorkoutId === day.workoutId;
                  return (
                    <li key={`${day.dateKey}-${day.title}`} className="border-t border-gray-100 px-3 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900">
                            {formatDateKey(day.dateKey)} — {day.title}
                          </p>
                          <p className="mt-0.5 text-xs capitalize text-gray-500">
                            {day.workoutType.toLowerCase()} · {day.statusLabel}
                          </p>
                          <p className="mt-1 font-mono text-xs text-gray-500">
                            {day.workoutId
                              ? `workoutId ${day.workoutId}`
                              : day.workoutCompleted
                                ? "Stamped (no workoutId on row)"
                                : "Not stamped"}
                            {day.garminDetailActivityId ? " · Garmin linked" : ""}
                          </p>
                          {actualMi != null || day.actualAvgPaceSecPerMile != null ? (
                            <p className="mt-1 text-sm text-gray-600 tabular-nums">
                              {[
                                actualMi != null ? `${actualMi} mi actual` : null,
                                day.actualAvgPaceSecPerMile != null
                                  ? formatPaceSecPerMile(day.actualAvgPaceSecPerMile)
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          {paceChip ? (
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-xs tabular-nums text-gray-800">
                              {paceChip}
                            </span>
                          ) : null}
                          {day.workoutId && day.status === "completed" ? (
                            <button
                              type="button"
                              onClick={() => setDetailWorkoutId(open ? null : day.workoutId)}
                              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-800 hover:bg-gray-50"
                            >
                              {open ? "Hide detail" : "See detail"}
                            </button>
                          ) : null}
                        </div>
                      </div>
                      {open && day.workoutId ? (
                        <ExecutionWorkoutDetail
                          planId={planId}
                          workoutId={day.workoutId}
                          onClose={() => setDetailWorkoutId(null)}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}