import type { ProdStaffCredentials } from "@/lib/training/apply-phase-shape";
import { forwardProdPresetStaffRequest } from "@/lib/training/prod-preset-staff-proxy";
import { parsePresetPatchFieldRows } from "@/lib/training/preset-patch-csv";

export const PHASE_PRESET_PATCH_WRITABLE_FIELDS = [
  "name",
  "description",
  "longRun",
  "easy",
  "tempo",
  "intervals",
] as const;

export type PhasePresetPatchField = (typeof PHASE_PRESET_PATCH_WRITABLE_FIELDS)[number];

const WRITABLE_SET = new Set<string>(PHASE_PRESET_PATCH_WRITABLE_FIELDS);

const SLOT_FIELD_TO_CONFIG_KEY: Record<string, "longRunConfigId" | "easyConfigId" | "tempoConfigId" | "intervalsConfigId"> = {
  longRun: "longRunConfigId",
  easy: "easyConfigId",
  tempo: "tempoConfigId",
  intervals: "intervalsConfigId",
};

const ROTATION_LIST_PATH = {
  longRun: "/api/training/long-run-config",
  easy: "/api/training/easy-config",
  tempo: "/api/training/tempo-config",
  intervals: "/api/training/intervals-config",
} as const;

export type PhasePresetPatchRow = {
  id: string;
  name: string;
  description: string | null;
  longRunConfig: { id: string; name: string } | null;
  easyConfig: { id: string; name: string } | null;
  tempoConfig: { id: string; name: string } | null;
  intervalsConfig: { id: string; name: string } | null;
};

export type PhasePresetPatchChange = {
  field: PhasePresetPatchField;
  before: string;
  after: string;
};

export type PhasePresetPatchPreview = {
  changes: PhasePresetPatchChange[];
  unchanged: string[];
  errors: string[];
};

function fieldValue(row: PhasePresetPatchRow, field: PhasePresetPatchField): string {
  switch (field) {
    case "name":
      return row.name.trim();
    case "description":
      return row.description?.trim() ?? "";
    case "longRun":
      return row.longRunConfig?.name ?? "";
    case "easy":
      return row.easyConfig?.name ?? "";
    case "tempo":
      return row.tempoConfig?.name ?? "";
    case "intervals":
      return row.intervalsConfig?.name ?? "";
    default:
      return "";
  }
}

export function buildPhasePresetPatchExportCsv(row: PhasePresetPatchRow): string {
  const lines = ["field,value"];
  for (const field of PHASE_PRESET_PATCH_WRITABLE_FIELDS) {
    const value = fieldValue(row, field);
    lines.push(`${field},"${value.replace(/"/g, '""')}"`);
  }
  return lines.join("\n");
}

async function loadPhasePreset(
  phaseId: string,
  prodStaff: ProdStaffCredentials,
): Promise<PhasePresetPatchRow | null> {
  const res = await forwardProdPresetStaffRequest({
    authorization: prodStaff.authorization,
    staffId: prodStaff.staffId,
    path: `/api/training/phase-preset/${encodeURIComponent(phaseId)}`,
    method: "GET",
  });
  const json = (await res.json().catch(() => ({}))) as { phasePreset?: PhasePresetPatchRow };
  if (!res.ok || !json.phasePreset) return null;
  return json.phasePreset;
}

async function rotationIdByName(
  kind: keyof typeof ROTATION_LIST_PATH,
  name: string,
  prodStaff: ProdStaffCredentials,
): Promise<string | null> {
  const res = await forwardProdPresetStaffRequest({
    authorization: prodStaff.authorization,
    staffId: prodStaff.staffId,
    path: ROTATION_LIST_PATH[kind],
    method: "GET",
  });
  const json = (await res.json().catch(() => ({}))) as { items?: { id: string; name: string }[] };
  if (!res.ok) return null;
  const hit = (json.items ?? []).find((i) => i.name.toLowerCase() === name.toLowerCase());
  return hit?.id ?? null;
}

export async function previewPhasePresetPatch(
  row: PhasePresetPatchRow,
  csvText: string,
  prodStaff: ProdStaffCredentials,
): Promise<PhasePresetPatchPreview> {
  const { rows, parseErrors } = parsePresetPatchFieldRows(csvText);
  const errors = [...parseErrors];
  const changes: PhasePresetPatchChange[] = [];
  const unchanged: string[] = [];
  const pending = new Map<PhasePresetPatchField, string>();

  for (const { field, value } of rows) {
    if (!WRITABLE_SET.has(field)) {
      errors.push(`Unknown field: ${field}`);
      continue;
    }
    pending.set(field as PhasePresetPatchField, value);
  }

  for (const field of PHASE_PRESET_PATCH_WRITABLE_FIELDS) {
    if (!pending.has(field)) continue;
    const after = pending.get(field) ?? "";
    const before = fieldValue(row, field);
    if (after === before) unchanged.push(field);
    else changes.push({ field, before, after });
  }

  for (const change of changes) {
    if (!["longRun", "easy", "tempo", "intervals"].includes(change.field)) continue;
    if (!change.after.trim()) continue;
    const id = await rotationIdByName(
      change.field as keyof typeof ROTATION_LIST_PATH,
      change.after.trim(),
      prodStaff,
    );
    if (!id) errors.push(`No ${change.field} rotation named “${change.after.trim()}”`);
  }

  return { changes, unchanged, errors };
}

export async function applyPhasePresetPatch(opts: {
  phaseId: string;
  csvText: string;
  authorization: string;
  staffId: string;
}): Promise<
  | { ok: true; preview: PhasePresetPatchPreview }
  | { ok: false; error: string; preview?: PhasePresetPatchPreview }
> {
  const prodStaff = { authorization: opts.authorization, staffId: opts.staffId };
  const row = await loadPhasePreset(opts.phaseId, prodStaff);
  if (!row) {
    return { ok: false, error: "Phase preset not found on prod." };
  }

  const preview = await previewPhasePresetPatch(row, opts.csvText, prodStaff);
  if (preview.errors.length > 0) {
    return { ok: false, error: preview.errors.join("; "), preview };
  }
  if (preview.changes.length === 0) {
    return { ok: false, error: "No changes in CSV.", preview };
  }

  const patchBody: Record<string, string | null> = {};
  for (const change of preview.changes) {
    if (change.field === "name") {
      patchBody.name = change.after.trim() || row.name;
      continue;
    }
    if (change.field === "description") {
      patchBody.description = change.after.trim() || null;
      continue;
    }
    const configKey = SLOT_FIELD_TO_CONFIG_KEY[change.field];
    if (!configKey) continue;
    if (!change.after.trim()) {
      patchBody[configKey] = null;
      continue;
    }
    const id = await rotationIdByName(
      change.field as keyof typeof ROTATION_LIST_PATH,
      change.after.trim(),
      prodStaff,
    );
    if (!id) {
      return { ok: false, error: `Rotation not found for ${change.field}`, preview };
    }
    patchBody[configKey] = id;
  }

  const patchRes = await forwardProdPresetStaffRequest({
    authorization: opts.authorization,
    staffId: opts.staffId,
    path: `/api/training/phase-preset/${encodeURIComponent(opts.phaseId)}`,
    method: "PATCH",
    body: patchBody,
  });

  if (!patchRes.ok) {
    const errJson = (await patchRes.json().catch(() => ({}))) as { error?: string };
    return {
      ok: false,
      error: errJson.error || `PATCH failed (${patchRes.status})`,
      preview,
    };
  }

  return { ok: true, preview };
}