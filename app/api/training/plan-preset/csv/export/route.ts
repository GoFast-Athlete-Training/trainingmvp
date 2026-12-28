export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { resolvePlanPresetProdStaff } from "@/lib/training/plan-preset-prod-forward";
import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import { loadPresetValidateRow } from "@/lib/training/preset-validate-load";
import { planPresetRowsToCsv } from "@/lib/training/preset-catalog-csv";

export async function GET(request: NextRequest) {
  const ctx = await resolvePlanPresetProdStaff(request);
  if (ctx instanceof NextResponse) return ctx;

  const listRes = await forwardProdPresetStaffRequest({
    authorization: ctx.authorization,
    staffId: ctx.staffId,
    path: "/api/training/plan-preset",
    method: "GET",
  });
  const listJson = (await listRes.json().catch(() => ({}))) as {
    presets?: { id: string }[];
    error?: string;
  };
  if (!listRes.ok) {
    return NextResponse.json(
      { success: false, error: listJson.error || "Could not list plan presets" },
      { status: listRes.status },
    );
  }

  const rows = [];
  for (const preset of listJson.presets ?? []) {
    const row = await loadPresetValidateRow(preset.id, {
      authorization: ctx.authorization,
      staffId: ctx.staffId,
    });
    if (row) rows.push(row);
  }

  const csv = planPresetRowsToCsv(rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="plan-presets.csv"',
    },
  });
}
