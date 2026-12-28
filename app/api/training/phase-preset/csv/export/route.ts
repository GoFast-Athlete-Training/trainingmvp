export const dynamic = "force-dynamic";

import { proxyProdCsvExport } from "@/lib/training/proxy-prod-csv-export";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return proxyProdCsvExport(request, "/api/training/phase-preset/csv/export");
}
