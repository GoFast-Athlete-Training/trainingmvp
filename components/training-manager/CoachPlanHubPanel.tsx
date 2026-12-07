"use client";

import { authFetch } from "@/components/AppProviders";
import PlanWeekViewer from "@/components/coach-hub/PlanWeekViewer";
import { CoachWorkoutDetail } from "@/components/training-manager/CoachWorkoutDetail";
import type { PlanDayCard } from "@/lib/coach-hub/plan-day-card";
import { localTodayKey, weekRangeLabelFromDays } from "@/lib/coach-hub/plan-hub-utils";
import { buildWeekSummary } from "@/lib/coach-hub/week-summary-service";
import { useCallback, useEffect, useMemo, useState } from "react";

type WeekApiResponse = {
  weekNumber: number;
  days: PlanDayCard[];
  success?: boolean;
  error?: string;
  currentWeekNumber?: number;
  effectiveWeeks?: number;
};

export function CoachPlanHubPanel({
  planId,
  planName,
  weeklyMileageTarget,
}: {
  planId: string;
  planName?: string | null;
  weeklyMileageTarget?: number | null;
}) {
  const todayKey = localTodayKey();
  const [weekNumber, setWeekNumber] = useState(1);
  const [totalWeeks, setTotalWeeks] = useState(1);
  const [days, setDays] = useState<PlanDayCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [detailWorkoutId, setDetailWorkoutId] = useState<string | null>(null);

  const loadWeek = useCallback(
    async (wn: number) => {
      if (!planId) return;
      setLoading(true);
      setError(null);
      setDetailWorkoutId(null);
      try {
        const res = await authFetch(
          `/api/training/company-plans/${encodeURIComponent(planId)}/week?weekNumber=${encodeURIComponent(String(wn))}`,
        );
        const data = (await res.json()) as WeekApiResponse;
        if (!res.ok || data.success === false || !Array.isArray(data.days)) {
          throw new Error(data.error || "Could not load week");
        }
        setDays(data.days);
        setWeekNumber(data.weekNumber);
        if (data.effectiveWeeks != null) setTotalWeeks(data.effectiveWeeks);
        const todayInWeek = data.days.find((d) => d.dateKey === todayKey);
        setSelectedDateKey(todayInWeek?.dateKey ?? data.days[0]?.dateKey ?? todayKey);
      } catch (e) {
        setDays([]);
        setError(e instanceof Error ? e.message : "Could not load week");
      } finally {
        setLoading(false);
      }
    },
    [planId, todayKey],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(
          `/api/training/company-plans/${encodeURIComponent(planId)}/week`,
        );
        const data = (await res.json()) as WeekApiResponse;
        if (cancelled) return;
        if (!res.ok || data.success === false || !Array.isArray(data.days)) {
          throw new Error(data.error || "Could not load week");
        }
        const wn = data.weekNumber;
        const tw = data.effectiveWeeks ?? 1;
        setTotalWeeks(tw);
        setWeekNumber(wn);
        setDays(data.days);
        const todayInWeek = data.days.find((d) => d.dateKey === todayKey);
        setSelectedDateKey(todayInWeek?.dateKey ?? data.days[0]?.dateKey ?? todayKey);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Could not load week");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [planId, todayKey]);

  const summary = useMemo(
    () =>
      days.length > 0
        ? buildWeekSummary({ weekNumber, totalWeeks, days })
        : null,
    [days, weekNumber, totalWeeks],
  );

  const calendarRangeLabel = useMemo(() => weekRangeLabelFromDays(days), [days]);

  const selectedDay = days.find((d) => d.dateKey === selectedDateKey) ?? null;

  function openDayDetails(day: PlanDayCard) {
    setSelectedDateKey(day.dateKey);
    if (day.workoutId) {
      setDetailWorkoutId(day.workoutId);
    } else {
      setDetailWorkoutId(null);
    }
  }

  const selectedDayDetail =
    selectedDay && detailWorkoutId && selectedDay.workoutId === detailWorkoutId ? (
      <CoachWorkoutDetail
        planId={planId}
        workoutId={detailWorkoutId}
        onClose={() => setDetailWorkoutId(null)}
      />
    ) : selectedDay && !selectedDay.workoutId && selectedDay.workoutType !== "Rest" ? (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
        No workout stamp on this day yet — athlete hub would show prescribe only.
      </div>
    ) : null;

  return (
    <div className="space-y-3">
      {planName ? (
        <p className="text-sm text-gray-600">
          <span className="font-medium text-gray-900">{planName}</span>
          <span className="text-gray-500"> · read-only hub view</span>
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <PlanWeekViewer
        weekNumber={weekNumber}
        totalWeeks={totalWeeks}
        days={days}
        loading={loading}
        todayKey={todayKey}
        selectedDateKey={selectedDateKey}
        calendarRangeLabel={calendarRangeLabel}
        summary={summary}
        weeklyMileageTarget={weeklyMileageTarget ?? null}
        sectionLabel={null}
        showCalendarRangeLabel
        onPrevWeek={() => {
          if (weekNumber > 1) void loadWeek(weekNumber - 1);
        }}
        onNextWeek={() => {
          if (weekNumber < totalWeeks) void loadWeek(weekNumber + 1);
        }}
        onSelectDay={(day) => {
          setSelectedDateKey(day.dateKey);
          setDetailWorkoutId(null);
        }}
        onOpenDayDetails={openDayDetails}
        selectedDayDetail={selectedDayDetail}
        collapseCardsOnMobile={Boolean(selectedDayDetail)}
      />
    </div>
  );
}