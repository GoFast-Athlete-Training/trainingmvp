"use client";

import { useState } from "react";
import { authFetch } from "@/components/AppProviders";
import { Download, Upload } from "lucide-react";

export function CatalogueStaffOps({ onCatalogueChanged }: { onCatalogueChanged: () => void }) {
  const [csvBusy, setCsvBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function exportCsv() {
    setMessage(null);
    const res = await authFetch("/api/training/catalogue/csv/export");
    const text = await res.text();
    if (!res.ok) {
      setMessage("Export failed");
      return;
    }
    const blob = new Blob([text], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workout-catalogue-published.csv";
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
        const res = await authFetch(`/api/training/catalogue/csv/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv }),
        });
        const data = (await res.json()) as { error?: string; created?: number; updated?: number };
        if (!res.ok) {
          setMessage(data.error ?? `${mode} failed`);
          return;
        }
        setMessage(
          mode === "create"
            ? `Created ${data.created ?? 0} rows`
            : `Updated ${data.updated ?? 0} rows`,
        );
        onCatalogueChanged();
      } finally {
        setCsvBusy(false);
      }
    };
    input.click();
  }

  return (
    <section className="mb-6 space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-base font-semibold">Published catalogue CSV</h2>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void exportCsv()}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
        >
          <Download className="h-4 w-4" /> Export published CSV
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