export const dynamic = "force-dynamic";

import { proxyProdTrainingRoute } from "@/lib/training/proxy-prod-training-route";
import { NextRequest } from "next/server";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: RouteCtx) {
  const { id } = await ctx.params;
  return proxyProdTrainingRoute(
    request,
    `/api/training/catalogue/${encodeURIComponent(id)}/promote-from-athlete`
  );
}