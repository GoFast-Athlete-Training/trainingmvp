export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error:
        "Removed. Use GET /api/training/company-plans/{planId}/week and GET .../workouts/{workoutId}.",
    },
    { status: 410 },
  );
}