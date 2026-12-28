"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authFetch } from "@/components/AppProviders";
import {
  CatalogueSlotCombobox,
  type CataloguePickerItem,
} from "@/components/training-manager/CatalogueSlotCombobox";
import { useCallback, useEffect, useMemo, useState } from "react";

const RUN_TYPES = [
  { key: "LongRun" as const, label: "Long run" },
  { key: "Easy" as const, label: "Easy" },
  { key: "Tempo" as const, label: "Tempo" },
  { key: "Intervals" as const, label: "Intervals" },
];

export type PhaseWorkoutRow = {
  runType: (typeof RUN_TYPES)[number]["key"];
  sortOrder: number;
  catalogueWorkoutId: string;
};

type SlotRow = {
  key: string;
  catalogueWorkoutId: string;
};

function bucketFromApi(
  workouts: {
    runType: string;
    sortOrder: number;
    catalogueWorkoutId: string;
  }[],
): Record<(typeof RUN_TYPES)[number]["key"], SlotRow[]> {
  const out = {
    LongRun: [] as SlotRow[],
    Easy: [] as SlotRow[],
    Tempo: [] as SlotRow[],
    Intervals: [] as SlotRow[],
  };
  for (const rt of RUN_TYPES) {
    const rows = workouts
      .filter((w) => w.runType === rt.key)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    out[rt.key] = rows.map((w, i) => ({
      key: `${rt.key}-${w.sortOrder}-${i}`,
      catalogueWorkoutId: w.catalogueWorkoutId,
    }));
  }
  return out;
}

export function toWorkoutPayload(
  buckets: Record<(typeof RUN_TYPES)[number]["key"], SlotRow[]>,
): PhaseWorkoutRow[] {
  const out: PhaseWorkoutRow[] = [];
  for (const rt of RUN_TYPES) {
    buckets[rt.key].forEach((row, index) => {
      if (!row.catalogueWorkoutId) return;
      out.push({
        runType: rt.key,
        sortOrder: index + 1,
        catalogueWorkoutId: row.catalogueWorkoutId,
      });
    });
  }
  return out;
}

export function PhasePresetCatalogueWorkouts({
  initialWorkouts,
  onChange,
}: {
  initialWorkouts: PhaseWorkoutRow[];
  onChange: (workouts: PhaseWorkoutRow[]) => void;
}) {
  const pathname = usePathname();
  const [catalogueByType, setCatalogueByType] = useState<
    Record<string, CataloguePickerItem[]>
  >({});
  const [buckets, setBuckets] = useState(() => bucketFromApi(initialWorkouts));

  useEffect(() => {
    setBuckets(bucketFromApi(initialWorkouts));
  }, [initialWorkouts]);

  useEffect(() => {
    void Promise.all(
      RUN_TYPES.map((rt) =>
        authFetch(`/api/training/catalogue?workoutType=${rt.key}`).then((r) => r.json()),
      ),
    ).then((results) => {
      const next: Record<string, CataloguePickerItem[]> = {};
      RUN_TYPES.forEach((rt, i) => {
        const data = results[i] as { items?: CataloguePickerItem[] };
        next[rt.key] = data.items ?? [];
      });
      setCatalogueByType(next);
    });
  }, []);

  const emit = useCallback(
    (next: Record<(typeof RUN_TYPES)[number]["key"], SlotRow[]>) => {
      setBuckets(next);
      onChange(toWorkoutPayload(next));
    },
    [onChange],
  );

  const returnTo = useMemo(
    () => encodeURIComponent(pathname ?? "/dashboard/phase-presets"),
    [pathname],
  );

  return (
    <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-4">
      <div>
        <h2 className="font-semibold">Catalogue rotations</h2>
        <p className="mt-1 text-sm text-gray-600">
          Ordered workouts from the{" "}
          <Link href="/dashboard/catalogue" className="font-medium text-sky-700 hover:underline">
            published catalogue
          </Link>
          . Same order drives plan generation when imprint rows exist.
        </p>
      </div>
      {RUN_TYPES.map((rt) => {
        const rows = buckets[rt.key];
        const createHref = `/dashboard/catalogue?new=1&type=${rt.key}&returnTo=${returnTo}`;
        return (
          <div key={rt.key} className="space-y-2 border-t border-gray-100 pt-4 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-900">{rt.label}</h3>
              <button
                type="button"
                className="text-xs font-medium text-sky-700 hover:underline"
                onClick={() =>
                  emit({
                    ...buckets,
                    [rt.key]: [
                      ...rows,
                      { key: `${rt.key}-${Date.now()}`, catalogueWorkoutId: "" },
                    ],
                  })
                }
              >
                Add slot
              </button>
            </div>
            {rows.length === 0 ? (
              <p className="text-xs text-gray-500">No workouts in this rotation.</p>
            ) : (
              <ul className="space-y-2">
                {rows.map((row, index) => (
                  <li key={row.key} className="flex items-center gap-2">
                    <span className="w-6 shrink-0 text-xs font-mono text-gray-400">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <CatalogueSlotCombobox
                        options={catalogueByType[rt.key] ?? []}
                        value={row.catalogueWorkoutId}
                        onChange={(id) => {
                          const copy = rows.map((r) =>
                            r.key === row.key ? { ...r, catalogueWorkoutId: id } : r,
                          );
                          emit({ ...buckets, [rt.key]: copy });
                        }}
                        createHref={createHref}
                        workoutTypeLabel={rt.label}
                      />
                    </div>
                    <button
                      type="button"
                      className="shrink-0 text-xs text-red-700 hover:underline"
                      onClick={() => {
                        const copy = rows.filter((r) => r.key !== row.key);
                        emit({ ...buckets, [rt.key]: copy });
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}