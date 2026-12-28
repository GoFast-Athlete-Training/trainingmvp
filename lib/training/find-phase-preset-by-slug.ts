import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import { normalizeSlug } from "@/lib/training/plan-entity-slugs";
import type { ProdStaffCredentials } from "@/lib/training/apply-phase-shape";

export async function findPhasePresetBySlug(
  slug: string,
  auth: ProdStaffCredentials,
): Promise<{ id: string; slug: string; name: string } | null> {
  const normalized = normalizeSlug(slug);
  if (!normalized) return null;
  const res = await forwardProdPresetStaffRequest({
    authorization: auth.authorization,
    staffId: auth.staffId,
    path: "/api/training/phase-preset",
    method: "GET",
  });
  const json = (await res.json().catch(() => ({}))) as {
    phasePresets?: { id: string; slug?: string; name: string }[];
  };
  if (!res.ok) return null;
  const match = (json.phasePresets ?? []).find(
    (row) => (row.slug ?? "").toLowerCase() === normalized,
  );
  if (!match?.slug) return null;
  return { id: match.id, slug: match.slug, name: match.name };
}
