"use client";

import Link from "next/link";
import { authFetch } from "@/components/AppProviders";
import PhasePresetPatchCsvDialog from "@/components/training-manager/PhasePresetPatchCsvDialog";
import {
  PhasePresetCatalogueWorkouts,
  type PhaseWorkoutRow,
} from "@/components/training-manager/PhasePresetCatalogueWorkouts";
import PhasePresetWorkoutCsvDialog from "@/components/training-manager/PhasePresetWorkoutCsvDialog";
import { useCallback, useEffect, useRef, useState } from "react";

type PhasePreset = {
  id: string;
  slug?: string;
  name: string;
  description: string | null;
  workouts?: {
    runType: string;
    sortOrder: number;
    catalogueWorkoutId: string;
    slug: string | null;
    name: string;
  }[];
};

export default function PhasePresetEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [workouts, setWorkouts] = useState<PhaseWorkoutRow[]>([]);
  const workoutsRef = useRef<PhaseWorkoutRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [patchOpen, setPatchOpen] = useState(false);
  const [workoutCsvOpen, setWorkoutCsvOpen] = useState(false);

  useEffect(() => {
    void params.then((p) => setId(p.id));
  }, [params]);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await authFetch(`/api/training/phase-preset/${id}`);
    const data = (await res.json()) as { phasePreset?: PhasePreset };
    const row = data.phasePreset;
    if (!row) return;
    setName(row.name);
    setSlug(row.slug ?? "");
    setDescription(row.description ?? "");
    const mapped =
      row.workouts?.map((w) => ({
        runType: w.runType as PhaseWorkoutRow["runType"],
        sortOrder: w.sortOrder,
        catalogueWorkoutId: w.catalogueWorkoutId,
      })) ?? [];
    setWorkouts(mapped);
    workoutsRef.current = mapped;
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const onWorkoutsChange = useCallback((next: PhaseWorkoutRow[]) => {
    workoutsRef.current = next;
    setWorkouts(next);
  }, []);

  async function save() {
    if (!id) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await authFetch(`/api/training/phase-preset/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || "Phase",
          description: description.trim() || null,
          workouts: workoutsRef.current,
        }),
      });
      const data = (await res.json()) as { error?: string; errors?: string[] };
      if (!res.ok) {
        setMessage(data.error || data.errors?.join("; ") || `Save failed (${res.status})`);
        return;
      }
      setMessage("Saved");
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/dashboard/phase-presets" className="text-sm text-sky-700 hover:underline">
        ← Phase presets
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{name.trim() || "Phase preset"}</h1>
          {slug ? <p className="mt-1 font-mono text-xs text-gray-500">{slug}</p> : null}
          <p className="mt-1 text-sm text-gray-600">
            Name, description, and ordered catalogue workouts per run type. Plan CSV links this phase by slug.
          </p>
        </div>
        {id ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setWorkoutCsvOpen(true)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              Catalogue CSV
            </button>
            <button
              type="button"
              onClick={() => setPatchOpen(true)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              Patch metadata CSV
            </button>
          </div>
        ) : null}
      </div>
      {id ? (
        <>
          <PhasePresetWorkoutCsvDialog
            open={workoutCsvOpen}
            onClose={() => setWorkoutCsvOpen(false)}
            phaseId={id}
            onApplied={() => void load()}
          />
          <PhasePresetPatchCsvDialog
            open={patchOpen}
            onClose={() => setPatchOpen(false)}
            phaseId={id}
            onApplied={() => void load()}
          />
        </>
      ) : null}
      <label className="block text-sm">
        <span className="text-gray-600">Name</span>
        <input
          className="mt-1 w-full max-w-md rounded border px-3 py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Description</span>
        <textarea
          className="mt-1 w-full max-w-md rounded border px-3 py-2"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <PhasePresetCatalogueWorkouts initialWorkouts={workouts} onChange={onWorkoutsChange} />
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save()}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {message ? <p className="text-sm text-gray-600">{message}</p> : null}
      </div>
    </div>
  );
}