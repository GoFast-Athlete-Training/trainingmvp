import { TARGET_DISTANCE_OPTIONS } from "@/lib/training/race-distance-presets";
import {
  parseRaceWeekDayMilesCell,
  PHASE_SLUG_FIELDS,
  PRESET_MILE_FIELDS,
} from "@/lib/training/preset-shape-columns";

export const PRESET_DOW_FIELDS = [
  "tempoIdealDow",
  "intervalIdealDow",
  "longRunDefaultDow",
] as const;

/** Written onto the training preset. Phase slugs resolve to existing phase presets. */
export const PRESET_INGEST_STORED_COLUMNS = [
  "slug",
  "title",
  "description",
  "publicDescription",
  "targetDistanceLabel",
  ...PRESET_MILE_FIELDS,
  ...PRESET_DOW_FIELDS,
  ...PHASE_SLUG_FIELDS,
  "personaSlug",
  "goalSlug",
  "coachIntent",
  "objectiveOfPlan",
] as const;

export const PRESET_INGEST_REQUIRED_COLUMNS = [
  "title",
  "minWeeklyMiles",
  "maxWeeklyMiles",
  "entryLongRunMiles",
  "peakLongRunMiles",
] as const;

export const PRESET_INGEST_PREVIEW_ONLY_COLUMNS = [] as const;

export const PRESET_INGEST_CSV_COLUMNS = [...PRESET_INGEST_STORED_COLUMNS] as const;

export type PresetIngestCsvColumn = (typeof PRESET_INGEST_CSV_COLUMNS)[number];

export type PresetIngestRowInput = {
  slug: string;
  title: string;
  description: string;
  publicDescription: string;
  targetDistanceLabel: string;
  minWeeklyMiles: number | null;
  maxWeeklyMiles: number | null;
  entryLongRunMiles: number | null;
  peakLongRunMiles: number | null;
  baseStartLongRunMiles: number | null;
  baseEndLongRunMiles: number | null;
  baseWeeklyMinMiles: number | null;
  baseWeeklyMaxMiles: number | null;
  peakWeeklyVolumeMiles: number | null;
  baseEndWeeklyMiles: number | null;
  longRunCutback: number | null;
  taperWeek1TotalMiles: number | null;
  taperWeek1LongRunMiles: number | null;
  taperWeek2TotalMiles: number | null;
  taperWeek2LongRunMiles: number | null;
  raceWeekMiles: number | null;
  raceWeekDayMiles: string;
  paceNudgeSecPerMile: number | null;
  tempoIdealDow: number | null;
  intervalIdealDow: number | null;
  longRunDefaultDow: number | null;
  baseBuildPhaseSlug: string;
  buildToPeakPhaseSlug: string;
  taperPhaseSlug: string;
  raceWeekPhaseSlug: string;
  personaSlug: string;
  goalSlug: string;
  coachIntent: string;
  objectiveOfPlan: string;
};

export type PresetIngestPreviewRow = {
  rowIndex: number;
  row: PresetIngestRowInput;
  errors: string[];
  notStoredYet: { field: PresetIngestCsvColumn; label: string; value: string }[];
  valid: boolean;
};

const DISTANCE_CANON = new Map(
  TARGET_DISTANCE_OPTIONS.filter(Boolean).map((d) => [d.toLowerCase(), d]),
);

const COLUMN_ALIASES: Record<string, PresetIngestCsvColumn> = {
  targetdistancelabel: "targetDistanceLabel",
  target_distance: "targetDistanceLabel",
  targetdistance: "targetDistanceLabel",
  minweeklymiles: "minWeeklyMiles",
  maxweeklymiles: "maxWeeklyMiles",
  startlongrunmiles: "entryLongRunMiles",
  entrylongrunmiles: "entryLongRunMiles",
  peaklongrunmiles: "peakLongRunMiles",
  personaslug: "personaSlug",
  goalslug: "goalSlug",
  basebuildphaseslug: "baseBuildPhaseSlug",
  buildtopeakphaseslug: "buildToPeakPhaseSlug",
  taperphaseslug: "taperPhaseSlug",
  raceweekphaseslug: "raceWeekPhaseSlug",
};

const TEMPLATE_EXAMPLE: Partial<Record<PresetIngestCsvColumn, string>> = {
  title: "Marathon base 55-70",
  targetDistanceLabel: "Marathon",
  minWeeklyMiles: "55",
  maxWeeklyMiles: "70",
  entryLongRunMiles: "12",
  peakLongRunMiles: "20",
  baseStartLongRunMiles: "8",
  baseEndLongRunMiles: "12",
  raceWeekDayMiles: "-6:4;-5:5;-1:3;0:26.2",
  paceNudgeSecPerMile: "0",
  tempoIdealDow: "2",
  intervalIdealDow: "4",
  longRunDefaultDow: "6",
  personaSlug: "advanced-runner",
};

export function presetIngestTemplateCsv(): string {
  const header = PRESET_INGEST_CSV_COLUMNS.join(",");
  const example = PRESET_INGEST_CSV_COLUMNS.map((column) => TEMPLATE_EXAMPLE[column] ?? "").join(",");
  return `${header}\n${example}\n`;
}

export function normalizeHeaderKey(raw: string): PresetIngestCsvColumn | null {
  const key = raw.trim().replace(/^\uFEFF/, "");
  if (!key) return null;
  if ((PRESET_INGEST_CSV_COLUMNS as readonly string[]).includes(key)) {
    return key as PresetIngestCsvColumn;
  }
  const alias = COLUMN_ALIASES[key.toLowerCase().replace(/[\s_-]+/g, "")];
  return alias ?? null;
}

function parseNum(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function str(raw: string | undefined): string {
  return (raw ?? "").trim();
}

export function normalizeTargetDistance(raw: string): { value: string; error?: string } {
  const t = raw.trim();
  if (!t) return { value: "" };
  const canon = DISTANCE_CANON.get(t.toLowerCase());
  if (!canon) {
    return {
      value: t,
      error: `Unknown target distance “${t}”. Use labels such as Marathon, 5K, Half Marathon.`,
    };
  }
  return { value: canon };
}

export function rowFromRecord(record: Record<string, string>): PresetIngestRowInput {
  return {
    ...EMPTY_PRESET_INGEST_ROW,
    slug: str(record.slug),
    title: str(record.title),
    description: str(record.description),
    publicDescription: str(record.publicDescription),
    targetDistanceLabel: str(record.targetDistanceLabel ?? record.targetDistance),
    minWeeklyMiles: parseNum(record.minWeeklyMiles ?? ""),
    maxWeeklyMiles: parseNum(record.maxWeeklyMiles ?? ""),
    entryLongRunMiles: parseNum(record.entryLongRunMiles ?? record.startLongRunMiles ?? ""),
    peakLongRunMiles: parseNum(record.peakLongRunMiles ?? ""),
    baseStartLongRunMiles: parseNum(record.baseStartLongRunMiles ?? ""),
    baseEndLongRunMiles: parseNum(record.baseEndLongRunMiles ?? ""),
    baseWeeklyMinMiles: parseNum(record.baseWeeklyMinMiles ?? ""),
    baseWeeklyMaxMiles: parseNum(record.baseWeeklyMaxMiles ?? ""),
    peakWeeklyVolumeMiles: parseNum(record.peakWeeklyVolumeMiles ?? ""),
    baseEndWeeklyMiles: parseNum(record.baseEndWeeklyMiles ?? ""),
    longRunCutback: parseNum(record.longRunCutback ?? ""),
    taperWeek1TotalMiles: parseNum(record.taperWeek1TotalMiles ?? ""),
    taperWeek1LongRunMiles: parseNum(record.taperWeek1LongRunMiles ?? ""),
    taperWeek2TotalMiles: parseNum(record.taperWeek2TotalMiles ?? ""),
    taperWeek2LongRunMiles: parseNum(record.taperWeek2LongRunMiles ?? ""),
    raceWeekMiles: parseNum(record.raceWeekMiles ?? ""),
    raceWeekDayMiles: str(record.raceWeekDayMiles),
    paceNudgeSecPerMile: parseNum(record.paceNudgeSecPerMile ?? ""),
    tempoIdealDow: parseNum(record.tempoIdealDow ?? ""),
    intervalIdealDow: parseNum(record.intervalIdealDow ?? ""),
    longRunDefaultDow: parseNum(record.longRunDefaultDow ?? ""),
    baseBuildPhaseSlug: str(record.baseBuildPhaseSlug),
    buildToPeakPhaseSlug: str(record.buildToPeakPhaseSlug),
    taperPhaseSlug: str(record.taperPhaseSlug),
    raceWeekPhaseSlug: str(record.raceWeekPhaseSlug),
    personaSlug: str(record.personaSlug),
    goalSlug: str(record.goalSlug),
    coachIntent: str(record.coachIntent),
    objectiveOfPlan: str(record.objectiveOfPlan),
  };
}

export function validatePresetIngestRow(
  row: PresetIngestRowInput,
  rowIndex: number,
): PresetIngestPreviewRow {
  const errors: string[] = [];

  if (!row.title) errors.push("title is required");

  const dist = normalizeTargetDistance(row.targetDistanceLabel);
  if (dist.error) errors.push(dist.error);

  for (const [label, val] of [
    ["minWeeklyMiles", row.minWeeklyMiles],
    ["maxWeeklyMiles", row.maxWeeklyMiles],
    ["entryLongRunMiles", row.entryLongRunMiles],
    ["peakLongRunMiles", row.peakLongRunMiles],
  ] as const) {
    if (val == null) errors.push(`${label} is required`);
    else if (val <= 0) errors.push(`${label} must be greater than 0`);
  }

  if (
    row.minWeeklyMiles != null &&
    row.maxWeeklyMiles != null &&
    row.maxWeeklyMiles < row.minWeeklyMiles
  ) {
    errors.push("maxWeeklyMiles must be at least minWeeklyMiles");
  }

  if (
    row.entryLongRunMiles != null &&
    row.peakLongRunMiles != null &&
    row.peakLongRunMiles < row.entryLongRunMiles
  ) {
    errors.push("peakLongRunMiles must be at least entryLongRunMiles");
  }

  for (const [label, val] of [
    ["baseStartLongRunMiles", row.baseStartLongRunMiles],
    ["baseEndLongRunMiles", row.baseEndLongRunMiles],
    ["baseWeeklyMinMiles", row.baseWeeklyMinMiles],
    ["baseWeeklyMaxMiles", row.baseWeeklyMaxMiles],
    ["peakWeeklyVolumeMiles", row.peakWeeklyVolumeMiles],
    ["baseEndWeeklyMiles", row.baseEndWeeklyMiles],
    ["taperWeek1TotalMiles", row.taperWeek1TotalMiles],
    ["taperWeek1LongRunMiles", row.taperWeek1LongRunMiles],
    ["taperWeek2TotalMiles", row.taperWeek2TotalMiles],
    ["taperWeek2LongRunMiles", row.taperWeek2LongRunMiles],
  ] as const) {
    if (val != null && val <= 0) errors.push(`${label} must be greater than 0`);
  }

  if (row.paceNudgeSecPerMile != null && (row.paceNudgeSecPerMile < -180 || row.paceNudgeSecPerMile > 180)) {
    errors.push("paceNudgeSecPerMile must be between -180 and 180");
  }
  if (row.longRunCutback != null && (row.longRunCutback < 0 || row.longRunCutback > 1)) {
    errors.push("longRunCutback must be between 0 and 1");
  }
  for (const [label, val] of [
    ["tempoIdealDow", row.tempoIdealDow],
    ["intervalIdealDow", row.intervalIdealDow],
    ["longRunDefaultDow", row.longRunDefaultDow],
  ] as const) {
    if (val != null && (val < 1 || val > 7)) errors.push(`${label} must be between 1 and 7`);
  }
  const dayMiles = row.raceWeekDayMiles.trim();
  if (dayMiles) {
    const parsed = parseRaceWeekDayMilesCell(dayMiles);
    if ("error" in parsed) errors.push(parsed.error);
  }

  return {
    rowIndex,
    row: {
      ...row,
      targetDistanceLabel: dist.value,
    },
    errors,
    notStoredYet: [],
    valid: errors.length === 0,
  };
}

export type ParsedPresetCsv = {
  headers: string[];
  rows: PresetIngestPreviewRow[];
  fileErrors: string[];
};

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parsePresetIngestCsv(csvText: string): ParsedPresetCsv {
  const fileErrors: string[] = [];
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { headers: [], rows: [], fileErrors: ["CSV file is empty"] };
  }

  const rawHeaders = parseCsvRow(lines[0]);
  const headers: string[] = [];
  const columnKeys: (PresetIngestCsvColumn | null)[] = [];

  for (const h of rawHeaders) {
    const key = normalizeHeaderKey(h);
    columnKeys.push(key);
    headers.push(key ?? h);
  }

  const present = new Set(columnKeys.filter(Boolean) as PresetIngestCsvColumn[]);
  for (const col of PRESET_INGEST_REQUIRED_COLUMNS) {
    if (!present.has(col)) {
      fileErrors.push(`Missing column: ${col}`);
    }
  }

  const rows: PresetIngestPreviewRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvRow(lines[i]);
    if (values.every((v) => !v.trim())) continue;

    if (values.length !== rawHeaders.length) {
      rows.push(validatePresetIngestRow(EMPTY_PRESET_INGEST_ROW, i + 1));
      rows[rows.length - 1].errors.push(
        `Expected ${rawHeaders.length} columns, got ${values.length}`,
      );
      rows[rows.length - 1].valid = false;
      continue;
    }

    const record: Record<string, string> = {};
    values.forEach((val, idx) => {
      const key = columnKeys[idx];
      if (key) record[key] = val;
    });

    const input = rowFromRecord(record);
    const preview = validatePresetIngestRow(input, i + 1);
    rows.push(preview);
  }

  return { headers, rows, fileErrors };
}

export const EMPTY_PRESET_INGEST_ROW: PresetIngestRowInput = {
  slug: "",
  title: "",
  description: "",
  publicDescription: "",
  targetDistanceLabel: "",
  minWeeklyMiles: null,
  maxWeeklyMiles: null,
  entryLongRunMiles: null,
  peakLongRunMiles: null,
  baseStartLongRunMiles: null,
  baseEndLongRunMiles: null,
  baseWeeklyMinMiles: null,
  baseWeeklyMaxMiles: null,
  peakWeeklyVolumeMiles: null,
  baseEndWeeklyMiles: null,
  longRunCutback: null,
  taperWeek1TotalMiles: null,
  taperWeek1LongRunMiles: null,
  taperWeek2TotalMiles: null,
  taperWeek2LongRunMiles: null,
  raceWeekMiles: null,
  raceWeekDayMiles: "",
  paceNudgeSecPerMile: null,
  tempoIdealDow: null,
  intervalIdealDow: null,
  longRunDefaultDow: null,
  baseBuildPhaseSlug: "",
  buildToPeakPhaseSlug: "",
  taperPhaseSlug: "",
  raceWeekPhaseSlug: "",
  personaSlug: "",
  goalSlug: "",
  coachIntent: "",
  objectiveOfPlan: "",
};
