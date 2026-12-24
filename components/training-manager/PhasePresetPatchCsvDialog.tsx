"use client";

import { authFetch } from "@/components/AppProviders";
import type { PhasePresetPatchPreview } from "@/lib/training/phase-preset-patch-csv";
import { AlertTriangle, Check, Download, Loader2, Upload, X } from "lucide-react";
import { useCallback, useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  phaseId: string;
  onApplied?: () => void;
};

export default function PhasePresetPatchCsvDialog({ open, onClose, phaseId, onApplied }: Props) {
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<PhasePresetPatchPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [applyDone, setApplyDone] = useState(false);

  const resetState = useCallback(() => {
    setCsvText("");
    setPreview(null);
    setError(null);
    setApplyDone(false);
  }, []);

  if (!open) return null;

  const close = () => {
    resetState();
    onClose();
  };

  const downloadCurrent = async () => {
    setBusy("download");
    setError(null);
    try {
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/patch-csv/export`);
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error || `Download failed (${res.status})`);
        return;
      }
      const text = await res.text();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const named = disposition.match(/filename="([^"]+)"/)?.[1];
      const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = named || `phase-${phaseId}-patch.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setCsvText(await file.text());
    setPreview(null);
    setApplyDone(false);
    setError(null);
  };

  const runPreview = async () => {
    setBusy("preview");
    setError(null);
    try {
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/patch-csv/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = (await res.json()) as { preview?: PhasePresetPatchPreview; error?: string };
      if (!res.ok) {
        setError(data.error || `Preview failed (${res.status})`);
        return;
      }
      setPreview(data.preview ?? null);
      if (data.preview?.errors?.length) {
        setError(data.preview.errors.join("; "));
      }
    } finally {
      setBusy(null);
    }
  };

  const apply = async () => {
    setBusy("apply");
    setError(null);
    try {
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/patch-csv/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = (await res.json()) as { error?: string; preview?: PhasePresetPatchPreview };
      if (!res.ok) {
        setError(data.error || `Apply failed (${res.status})`);
        if (data.preview) setPreview(data.preview);
        return;
      }
      setApplyDone(true);
      onApplied?.();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/50" onClick={close} />
      <div className="relative z-[201] flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col rounded-xl border border-gray-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Patch phase from CSV</h2>
            <p className="mt-1 text-sm text-gray-600">
              <code className="text-xs">field,value</code> rows for name, description, and rotation names (
              longRun, easy, tempo, intervals). Bulk phase shape across many plans lives on{" "}
              <span className="font-medium">Plan presets → Import</span> or plan{" "}
              <span className="font-medium">Patch from CSV</span>.
            </p>
          </div>
          <button type="button" onClick={close} className="rounded-md p-1 text-gray-500 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-gray-100 px-5 py-3">
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void downloadCurrent()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            {busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Download CSV
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50">
            <Upload className="h-4 w-4" />
            Upload CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <textarea
          className="mx-5 mt-4 min-h-[140px] flex-1 resize-y rounded-lg border border-gray-200 p-3 font-mono text-xs"
          value={csvText}
          onChange={(e) => {
            setCsvText(e.target.value);
            setPreview(null);
            setApplyDone(false);
          }}
          placeholder="field,value&#10;name,BuildtoPeak&#10;longRun,Marathon long run rotation"
        />

        {error ? (
          <p className="mx-5 mt-3 flex items-start gap-2 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}

        {preview && preview.changes.length > 0 ? (
          <ul className="mx-5 mt-3 max-h-32 overflow-y-auto space-y-1 text-xs text-gray-700">
            {preview.changes.map((c) => (
              <li key={c.field}>
                <span className="font-medium">{c.field}</span>: {c.before || "—"} → {c.after || "—"}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4">
          {applyDone ? (
            <span className="mr-auto inline-flex items-center gap-1 text-sm font-medium text-emerald-800">
              <Check className="h-4 w-4" />
              Applied
            </span>
          ) : null}
          <button
            type="button"
            onClick={close}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800"
          >
            Close
          </button>
          <button
            type="button"
            disabled={busy != null || !csvText.trim()}
            onClick={() => void runPreview()}
            className="rounded-md border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-900 disabled:opacity-50"
          >
            {busy === "preview" ? "Previewing…" : "Preview"}
          </button>
          <button
            type="button"
            disabled={busy != null || !csvText.trim() || (preview?.errors?.length ?? 0) > 0}
            onClick={() => void apply()}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy === "apply" ? "Applying…" : "Apply"}
          </button>
        </div>
      </div>
    </div>
  );
}