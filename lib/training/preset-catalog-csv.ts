import { formatRaceWeekDayMiles, PHASE_ROLES } from "@/lib/training/preset-shape-columns";
import {
  PRESET_INGEST_CSV_COLUMNS,
  type PresetIngestCsvColumn,
} from "@/lib/training/preset-ingest-canon";
import type { PresetValidateRow } from "@/lib/training/preset-validate-load";

function csvEscape(cell: string): string {
  if (/[",\n\r]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
  return cell;
}

function str(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

function num(v: unknown): string {
  return typeof v === "number" && Number.isFinite(v) ? String(v) : "";
}

function phaseSlug(row: PresetValidateRow, pointer: (typeof PHASE_ROLES)[number]["pointer"]): string {
  if (pointer === "baseBuildPhasePresetId") return str(row.baseBuildPhasePreset?.slug);
  if (pointer === "buildToPeakPhasePresetId") return str(row.buildToPeakPhasePreset?.slug);
  if (pointer === "taperPhasePresetId") return str(row.taperPhasePreset?.slug);
  return str(row.raceWeekPhasePreset?.slug);
}

function cell(row: PresetValidateRow, column: PresetIngestCsvColumn): string {
  const role = PHASE_ROLES.find((item) => item.slugField === column);
  if (role) return phaseSlug(row, role.pointer);
  switch (column) {
    case "slug":
      return str(row.slug);
    case "title":
      return str(row.title);
    case "description":
      return str(row.description);
    case "publicDescription":
      return str(row.publicDescription);
    case "targetDistanceLabel":
      return str(row.targetDistanceLabel);
    case "raceWeekDayMiles":
      return formatRaceWeekDayMiles(row.raceWeekDayMiles);
    case "personaSlug":
      return typeof row.persona?.slug === "string" ? row.persona.slug : "";
    case "goalSlug":
      return typeof row.goal?.slug === "string" ? row.goal.slug : "";
    case "coachIntent":
      return str(row.coachIntent);
    case "objectiveOfPlan":
      return str(row.objectiveOfPlan);
    default:
      return num(row[column]);
  }
}

export function planPresetRowsToCsv(rows: PresetValidateRow[]): string {
  const lines = [PRESET_INGEST_CSV_COLUMNS.join(",")];
  for (const row of rows) {
    lines.push(PRESET_INGEST_CSV_COLUMNS.map((column) => csvEscape(cell(row, column))).join(","));
  }
  return `${lines.join("\n")}\n`;
}
