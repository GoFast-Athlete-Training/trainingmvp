/** Plan week card shape from prod GET .../week `days` (mirrors athlete hub). */

export type PlanDayCard = {
  plannedWorkoutId: string | null;
  workoutId: string | null;
  workoutCompleted: boolean;
  dateKey: string;
  date: string;
  title: string;
  workoutType: string;
  phase: string;
  dayAssigned?: string | null;
  estimatedDistanceInMeters: number;
  garminDetailActivityId: string | null;
  skippedAt: string | null;
  skipReason: string | null;
  actualDistanceMeters: number | null;
  actualAvgPaceSecPerMile: number | null;
  actualAverageHeartRate: number | null;
  actualDurationSeconds: number | null;
};