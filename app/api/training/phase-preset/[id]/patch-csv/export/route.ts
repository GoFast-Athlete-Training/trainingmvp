export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import {
  buildPhasePresetPatchExportCsv,
  type PhasePresetPatchRow,
} from "@/lib/training/phase-preset-patch-csv";
import { resolvePlanPresetProdStaff } from "@/lib/training/plan-preset-prod-forward";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const ctx = await resolvePlanPresetProdStaff(request);
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const prodRes = await forwardProdPresetStaffRequest({
    authorization: ctx.authorization,
    staffId: ctx.staffId,
    path: `/api/training/phase-preset/${encodeURIComponent(id)}`,
    method: "GET",
  });
  const json = (await prodRes.json().catch(() => ({}))) as { phasePreset?: PhasePresetPatchRow };
  if (!prodRes.ok || !json.phasePreset) {
    return NextResponse.json(
      { success: false, error: "Phase preset not found on prod." },
      { status: 404 },
    );
  }

  const csv = buildPhasePresetPatchExportCsv(json.phasePreset);
  const safeName = json.phasePreset.name.replace(/[^a-z0-9]+/gi, "-").slice(0, 40) || id;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="phase-${safeName}-patch.csv"`,
    },
  });
}