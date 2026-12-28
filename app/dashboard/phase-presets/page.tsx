"use client";

import Link from "next/link";
import { authFetch } from "@/components/AppProviders";
import { PhasePresetCatalogCsvOps } from "@/components/training-manager/PhasePresetCatalogCsvOps";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type PhaseRow = {
  id: string;
  slug?: string;
  name: string;
  description: string | null;
};

export default function PhasePresetsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<PhaseRow[]>([]);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch("/api/training/phase-preset");
    const data = (await res.json()) as { phasePresets?: PhaseRow[] };
    setRows(data.phasePresets ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(row: PhaseRow) {
    if (!window.confirm(`Delete “${row.name}”? Training presets that point at it will unlink.`)) return;
    setDeletingId(row.id);
    try {
      const res = await authFetch(`/api/training/phase-preset/${row.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        window.alert(data.error || "Could not delete that phase preset");
        return;
      }
      setRows((current) => current.filter((item) => item.id !== row.id));
    } finally {
      setDeletingId(null);
    }
  }

  async function create() {
    setCreating(true);
    try {
      const res = await authFetch("/api/training/phase-preset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "New phase preset" }),
      });
      const data = (await res.json()) as { phasePreset?: { id: string }; error?: string };
      if (data.phasePreset?.id) router.push(`/dashboard/phase-presets/${data.phasePreset.id}`);
      else window.alert(data.error || "Could not create phase preset");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Phase presets</h1>
          <p className="mt-1 max-w-xl text-sm text-gray-600">
            Each phase preset is a durable slug, name, description, and ordered catalogue workouts. Plan
            presets link four phase slugs (base, build, taper, race week). Use Catalogue CSV on a phase to
            bulk-map workout titles, or plan{" "}
            <Link href="/dashboard/presets/ingest" className="font-medium text-sky-700 hover:underline">
              Import presets
            </Link>{" "}
            for plan meta.
          </p>
        </div>
        <button
          type="button"
          disabled={creating}
          onClick={() => void create()}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {creating ? "Creating…" : "New phase preset"}
        </button>
      </div>
      <PhasePresetCatalogCsvOps onChanged={() => void load()} />
      <ul className="divide-y rounded-xl border border-gray-200 bg-white">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900">{row.name}</p>
              {row.slug ? <p className="mt-0.5 font-mono text-xs text-gray-500">{row.slug}</p> : null}
              {row.description ? (
                <p className="mt-0.5 text-sm text-gray-600">{row.description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link
                href={`/dashboard/phase-presets/${row.id}`}
                className="text-sm font-medium text-sky-700 hover:underline"
              >
                Edit
              </Link>
              <button
                type="button"
                disabled={deletingId === row.id}
                onClick={() => void remove(row)}
                className="text-sm font-medium text-red-700 hover:underline disabled:opacity-50"
              >
                {deletingId === row.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </li>
        ))}
        {rows.length === 0 ? <li className="px-4 py-6 text-sm text-gray-500">No phase presets yet.</li> : null}
      </ul>
    </div>
  );
}
