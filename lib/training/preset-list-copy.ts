/** User-facing copy for plan preset list and wizard — not DB field names. */

export function formatPeakMileageSummary(
  peakLongRunMiles: number | null,
  peakWeeklyMiles: number | null,
): string | null {
  const lr = peakLongRunMiles != null ? `${peakLongRunMiles} mi long run` : null;
  const wk = peakWeeklyMiles != null ? `${peakWeeklyMiles} mi/week at peak` : null;
  if (lr && wk) return `Up to ${lr} · ${wk}`;
  if (lr) return `Up to ${lr}`;
  if (wk) return wk;
  return null;
}

export function peakMileagePendingHint(hasBuildLinked: boolean): string | null {
  if (!hasBuildLinked) return null;
  return "Peak mileage appears after you save the build step";
}

function isGenericPhaseName(name: string, generic: string): boolean {
  return name.trim().toLowerCase() === generic.toLowerCase();
}

/** Short meta line for preset cards — distance, peaks, named phases only when not factory defaults. */
export function presetListMetaParts(input: {
  targetDistanceLabel: string | null;
  snapPeakLongRunMiles: number | null;
  snapPeakWeeklyMiles: number | null;
  baseBuildPhasePreset?: { name: string } | null;
  buildToPeakPhasePreset?: { name: string } | null;
  taperPhasePreset?: { name: string } | null;
  raceWeekPhasePreset?: { name: string } | null;
  buildPreset: { name: string } | null;
  taperPreset: { name: string } | null;
  raceWeekPreset: { title: string } | null;
}): string[] {
  const parts: string[] = [];
  if (input.targetDistanceLabel?.trim()) {
    parts.push(input.targetDistanceLabel.trim());
  }
  const peaks = formatPeakMileageSummary(
    input.snapPeakLongRunMiles,
    input.snapPeakWeeklyMiles,
  );
  if (peaks) parts.push(peaks);
  else {
    const pending = peakMileagePendingHint(
      Boolean(input.buildToPeakPhasePreset || input.buildPreset),
    );
    if (pending) parts.push(pending);
  }

  const buildName =
    input.buildToPeakPhasePreset?.name?.trim() || input.buildPreset?.name?.trim() || "";
  if (buildName && !isGenericPhaseName(buildName, "Build")) {
    parts.push(`Build: ${buildName}`);
  }
  const baseName = input.baseBuildPhasePreset?.name?.trim() || "";
  if (baseName && !isGenericPhaseName(baseName, "Base build")) {
    parts.push(`Base: ${baseName}`);
  }
  const taperName = input.taperPhasePreset?.name?.trim() || input.taperPreset?.name?.trim() || "";
  if (taperName && !isGenericPhaseName(taperName, "Taper")) {
    parts.push(`Taper: ${taperName}`);
  }
  const raceName =
    input.raceWeekPhasePreset?.name?.trim() || input.raceWeekPreset?.title?.trim() || "";
  if (raceName && !isGenericPhaseName(raceName, "Race week")) {
    parts.push(`Race week: ${raceName}`);
  }
  return parts;
}
