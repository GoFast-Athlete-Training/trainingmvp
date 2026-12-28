import { NextRequest } from "next/server";
import { proxyProdTrainingRoute } from "@/lib/training/proxy-prod-training-route";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return proxyProdTrainingRoute(
    request,
    `/api/training/phase-preset/${encodeURIComponent(id)}/workout-csv`,
  );
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return proxyProdTrainingRoute(
    request,
    `/api/training/phase-preset/${encodeURIComponent(id)}/workout-csv`,
  );
}