"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authFetch } from "@/components/AppProviders";
import { presetListMetaParts } from "@/lib/training/preset-list-copy";
import PresetValidateLlmDialog from "@/components/training-manager/PresetValidateLlmDialog";
import { useCallback, useEffect, useState } from "react";

type PresetRow = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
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
};

export default function PresetsListPage() {
  const router = useRouter();
  const [rows, setRows] = useState<PresetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogPrompt, setCatalogPrompt] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await authFetch("/api/training/plan-preset");
      const data = (await res.json().catch(() => ({}))) as {
        presets?: PresetRow[];
        error?: string;
        success?: boolean;
      };
      if (!res.ok || data.success === false) {
        setRows([]);
        setLoadError(data.error || `Could not load presets (${res.status})`);
        return;
      }
      setRows(data.presets ?? []);
    } catch (e) {
      setRows([]);
      setLoadError(e instanceof Error ? e.message : "Could not load presets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function buildPreset() {
    setCreating(true);
    router.push("/dashboard/presets/new");
    setCreating(false);
  }

  async function loadCatalogCheck() {
    setCatalogLoading(true);
    try {
      const res = await authFetch("/api/training/plan-preset/validate-catalog");
      const data = (await res.json()) as { promptText?: string; error?: string };
      if (!res.ok || !data.promptText) {
        setLoadError(data.error || `Catalog check failed (${res.status})`);
        return;
      }
      setCatalogPrompt(data.promptText);
      setCatalogOpen(true);
    } finally {
      setCatalogLoading(false);
    }
  }

  async function deletePreset(id: string, title: string) {
    if (!window.confirm(`Delete preset “${title}”? Build, taper, race week, and catalogue stay.`)) return;
    setDeletingId(id);
    try {
      const res = await authFetch(`/api/training/plan-preset/${id}`, { method: "DELETE" });
      if (res.ok) setRows((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PresetValidateLlmDialog
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        promptText={catalogPrompt}
        title="LLM catalog check"
      />
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Plan presets</h1>
          <p className="text-sm text-gray-600">
            Miles and phase pointers live here — each phase links a phase preset (rotations in
            Phase presets).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={catalogLoading}
            onClick={() => void loadCatalogCheck()}
            className="rounded-lg border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-100 disabled:opacity-50"
          >
            {catalogLoading ? "Loading…" : "Check catalog"}
          </button>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                const res = await authFetch("/api/training/plan-preset/csv/export");
                const text = await res.text();
                if (!res.ok) {
                  setLoadError("CSV export failed");
                  return;
                }
                const blob = new Blob([text], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "plan-presets.csv";
                a.click();
                URL.revokeObjectURL(url);
              })();
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Export CSV
          </button>
          <Link
            href="/dashboard/presets/ingest"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Import presets
          </Link>
          <button
            type="button"
            disabled={creating}
            onClick={() => void buildPreset()}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {creating ? "Opening…" : "New preset"}
          </button>
        </div>
      </div>
      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : loadError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-gray-500">No presets on prod yet. Use New preset or Import presets.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          {rows.map((row) => {
            const meta = presetListMetaParts(row);
            const staffDesc = row.description?.trim();
            return (
              <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{row.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                    {staffDesc || (
                      <span className="italic text-gray-400">No staff description yet</span>
                    )}
                  </p>
                  {meta.length > 0 ? (
                    <p className="mt-1 text-xs text-gray-500">{meta.join(" · ")}</p>
                  ) : null}
                  {row.slug !== "untitled" ? (
                    <p className="mt-1 font-mono text-[10px] text-gray-400">{row.slug}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Link
                    href={`/dashboard/presets/${row.id}`}
                    className="text-sm font-medium text-sky-700 hover:underline"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === row.id}
                    onClick={() => void deletePreset(row.id, row.title)}
                    className="text-sm font-medium text-red-700 hover:underline disabled:opacity-50"
                  >
                    {deletingId === row.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
