import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import { resolveProdStaffContext } from "@/lib/training/proxy-prod-training-route";
import { NextRequest, NextResponse } from "next/server";

export async function proxyProdCsvExport(
  request: NextRequest,
  prodPath: string,
): Promise<NextResponse> {
  const ctx = await resolveProdStaffContext(request);
  if (ctx instanceof NextResponse) return ctx;

  const prodRes = await forwardProdPresetStaffRequest({
    authorization: ctx.authorization,
    staffId: ctx.staffId,
    path: prodPath,
    method: "GET",
  });
  const text = await prodRes.text();
  return new NextResponse(text, {
    status: prodRes.status,
    headers: {
      "Content-Type": prodRes.headers.get("Content-Type") ?? "text/csv; charset=utf-8",
      ...(prodRes.headers.get("Content-Disposition")
        ? { "Content-Disposition": prodRes.headers.get("Content-Disposition")! }
        : {}),
    },
  });
}
