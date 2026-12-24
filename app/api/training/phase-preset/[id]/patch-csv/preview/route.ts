export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import {
  previewPhasePresetPatch,
  type PhasePresetPatchRow,
} from "@/lib/training/phase-preset-patch-csv";
import { resolvePlanPresetProdStaff } from "@/lib/training/plan-preset-prod-forward";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const ctx = await resolvePlanPresetProdStaff(request);
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { csvText?: string };
  const csvText = typeof body.csvText === "string" ? body.csvText : "";
  if (!csvText.trim()) {
    return NextResponse.json({ success: false, error: "csvText is required" }, { status: 400 });
  }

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

  const preview = await previewPhasePresetPatch(json.phasePreset, csvText, {
    authorization: ctx.authorization,
    staffId: ctx.staffId,
  });

  return NextResponse.json({ success: true, preview });
}