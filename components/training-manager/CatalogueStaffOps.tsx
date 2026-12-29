"use client";

import { useState } from "react";
import { authFetch } from "@/components/AppProviders";
import { Download, Upload } from "lucide-react";

type CsvImportResult = {
  success?: boolean;
  error?: string;
  created?: number;
  updated?: number;
  errors?: { index: number; error: string }[];
};

function downloadBlob(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CatalogueStaffOps({ onCatalogueChanged }: { onCatalogueChanged: () => void }) {
  const [csvBusy, setCsvBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function downloadExport(path: string, filename: string) {
    setMessage(null);
    const res = await authFetch(path);
    const text = await res.text();
    if (!res.ok) {
      setMessage("Download failed");
      return;
    }
    downloadBlob(text, filename);
  }

  async function importCsv() {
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
        const res = await authFetch("/api/training/catalogue/csv/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv }),
        });
        const data = (await res.json()) as CsvImportResult;
        if (!res.ok && !data.created && !data.updated) {
          const first =
            data.errors?.[0]?.error ?? data.error ?? "Import failed";
          setMessage(first);
          return;
        }
        const parts = [
          data.created ? `Created ${data.created}` : null,
          data.updated ? `Updated ${data.updated}` : null,
        ].filter(Boolean);
        const errNote =
          data.errors?.length && (data.created || data.updated)
            ? ` · ${data.errors.length} row error(s)`
            : data.errors?.length
              ? data.errors.map((e) => `Row ${e.index + 1}: ${e.error}`).join("; ")
              : null;
        setMessage(
          parts.length ? `${parts.join(" · ")}${errNote ?? ""}` : (errNote ?? "Import finished"),
        );
        if (data.created || data.updated) onCatalogueChanged();
      } finally {
        setCsvBusy(false);
      }
    };
    input.click();
  }

  return (
    <section className="mb-6 space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-base font-semibold">Published catalogue CSV</h2>
      <p className="text-sm text-gray-600">
        One file: export, edit, or LLM packet — then import. Match by id, slug, or title+type.
        Blank cells leave stored values. Server assigns slug from title on create.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void downloadExport("/api/training/catalogue/csv/export", "workout-catalogue-published.csv")}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
        >
          <Download className="h-4 w-4" /> Export published CSV
        </button>
        <button
          type="button"
          onClick={() =>
            void downloadExport("/api/training/catalogue/csv/template", "workout-catalogue-template.csv")
          }
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
        >
          <Download className="h-4 w-4" /> Download template
        </button>
        <button
          type="button"
          onClick={() =>
            void downloadExport("/api/training/catalogue/csv/packet", "workout-catalogue-llm-packet.csv")
          }
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
        >
          <Download className="h-4 w-4" /> LLM packet
        </button>
        <button
          type="button"
          disabled={csvBusy}
          onClick={() => void importCsv()}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
        >
          <Upload className="h-4 w-4" /> Import CSV
        </button>
      </div>
      {message ? <p className="text-sm text-gray-700">{message}</p> : null}
    </section>
  );
}