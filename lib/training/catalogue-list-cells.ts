/** List/table display helpers — Training Manage catalogue desk. */

import { bodyListCell } from "@/lib/training/catalogue-body-summary";

export type CatalogueListRow = {
  workoutBody?: unknown;
  trainingIntent?: string | null;
  runSubType?: string | null;
  description?: string | null;
};

export function trainingIntentListCell(it: CatalogueListRow): string {
  const ti = it.trainingIntent?.trim();
  return ti ? ti : "—";
}

export function descriptionListCell(it: CatalogueListRow, maxLen = 72): string {
  const d = it.description?.trim();
  if (!d) return "—";
  if (d.length <= maxLen) return d;
  return `${d.slice(0, maxLen - 1)}…`;
}

export function workoutBodyListCell(it: CatalogueListRow): string {
  return bodyListCell(it.workoutBody);
}