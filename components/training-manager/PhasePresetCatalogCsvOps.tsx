"use client";

import { useState } from "react";
import { authFetch } from "@/components/AppProviders";
import { Download, Upload } from "lucide-react";

export function PhasePresetCatalogCsvOps({ onChanged }: { onChanged: () => void }) {
  const [csvBusy, setCsvBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function exportCsv() {
    setMessage(null);
    const res = await authFetch("/api/training/phase-preset/csv/export");
    const text = await res.text();
    if (!res.ok) {
      setMessage("Export failed");
      return;
    }
    const blob = new Blob([text], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "phase-presets.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importCsv(mode: "create" | "patch") {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,text/csv";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setCsvBusy(true);
      setMessage(null);
      try {
        const csv = await file.text();
        const res = await authFetch(`/api/training/phase-preset/csv/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv }),
        });
        const data = (await res.json()) as {
          error?: string;
          created?: number;
          updated?: number;
          errors?: { error: string }[];
        };
        if (!res.ok) {
          setMessage(data.error || data.errors?.[0]?.error || `${mode} failed`);
          return;
        }
        setMessage(
          mode === "create"
            ? `Created ${data.created ?? 0} phase presets`
            : `Updated ${data.updated ?? 0} phase presets`,
        );
        onChanged();
      } finally {
        setCsvBusy(false);
      }
    };
    input.click();
  }

  return (
    <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-base font-semibold">Phase catalog CSV</h2>
      <p className="text-sm text-gray-600">Create uses name and description. The server assigns slug from name. Patch uses the existing slug. Workouts stay on each phase Catalogue CSV.</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void exportCsv()}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button
          type="button"
          disabled={csvBusy}
          onClick={() => void importCsv("create")}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
        >
          <Upload className="h-4 w-4" /> CSV create
        </button>
        <button
          type="button"
          disabled={csvBusy}
          onClick={() => void importCsv("patch")}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
        >
          <Upload className="h-4 w-4" /> CSV patch
        </button>
      </div>
      {message ? <p className="text-sm text-gray-700">{message}</p> : null}
    </section>
  );
}
