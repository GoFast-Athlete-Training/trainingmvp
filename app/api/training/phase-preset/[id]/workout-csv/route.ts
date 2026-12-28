export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import { resolveProdStaffContext } from "@/lib/training/proxy-prod-training-route";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const ctx = await resolveProdStaffContext(request);
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const search = request.nextUrl.search;

  const prodRes = await forwardProdPresetStaffRequest({
    authorization: ctx.authorization,
    staffId: ctx.staffId,
    path: `/api/training/phase-preset/${encodeURIComponent(id)}/workout-csv${search}`,
    method: "GET",
  });

  const text = await prodRes.text();
  const contentType =
    prodRes.headers.get("Content-Type") ??
    (search.includes("format=packet") ? "text/plain; charset=utf-8" : "text/csv; charset=utf-8");

  return new NextResponse(text, {
    status: prodRes.status,
    headers: {
      "Content-Type": contentType,
      ...(prodRes.headers.get("Content-Disposition")
        ? { "Content-Disposition": prodRes.headers.get("Content-Disposition")! }
        : {}),
    },
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  const ctx = await resolveProdStaffContext(request);
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const prodRes = await forwardProdPresetStaffRequest({
    authorization: ctx.authorization,
    staffId: ctx.staffId,
    path: `/api/training/phase-preset/${encodeURIComponent(id)}/workout-csv`,
    method: "POST",
    body,
  });

  const text = await prodRes.text();
  return new NextResponse(text, {
    status: prodRes.status,
    headers: { "Content-Type": "application/json" },
  });
}