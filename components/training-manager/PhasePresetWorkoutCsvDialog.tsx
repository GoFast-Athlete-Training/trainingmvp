"use client";

import { authFetch } from "@/components/AppProviders";
import { AlertTriangle, Check, ClipboardCopy, Download, Loader2, Upload, X } from "lucide-react";
import { useCallback, useState } from "react";

export type PhaseWorkoutCsvPreviewRow = {
  runType: string;
  order: number;
  slug: string;
  title?: string;
  catalogueWorkoutId: string | null;
  name: string | null;
  error: string | null;
};

type PhaseWorkoutCsvPreview = {
  rows: PhaseWorkoutCsvPreviewRow[];
  errors: string[];
  ready: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  phaseId: string;
  onApplied?: () => void;
};

export default function PhasePresetWorkoutCsvDialog({ open, onClose, phaseId, onApplied }: Props) {
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<PhaseWorkoutCsvPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [applyDone, setApplyDone] = useState(false);
  const [packetText, setPacketText] = useState<string | null>(null);

  const resetState = useCallback(() => {
    setCsvText("");
    setPreview(null);
    setError(null);
    setApplyDone(false);
    setPacketText(null);
  }, []);

  if (!open) return null;

  const close = () => {
    resetState();
    onClose();
  };

  const download = async (format: "csv" | "template" | "packet") => {
    setBusy(`dl-${format}`);
    setError(null);
    try {
      const q = format === "csv" ? "" : `?format=${format}`;
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/workout-csv${q}`);
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error || `Download failed (${res.status})`);
        return;
      }
      const text = await res.text();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const named = disposition.match(/filename="([^"]+)"/)?.[1];
      const blob = new Blob([text], {
        type: format === "packet" ? "text/plain;charset=utf-8" : "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download =
        named ||
        (format === "packet"
          ? "phase-packet.txt"
          : format === "template"
            ? "phase-workout-template.csv"
            : "phase-workouts.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      if (format === "packet") setPacketText(text);
    } finally {
      setBusy(null);
    }
  };

  const copyPacket = async () => {
    setBusy("packet");
    setError(null);
    try {
      let text = packetText;
      if (!text) {
        const res = await authFetch(`/api/training/phase-preset/${phaseId}/workout-csv?format=packet`);
        if (!res.ok) {
          setError("Could not load LLM packet");
          return;
        }
        text = await res.text();
        setPacketText(text);
      }
      await navigator.clipboard.writeText(text);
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
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/workout-csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText, action: "preview" }),
      });
      const data = (await res.json()) as { preview?: PhaseWorkoutCsvPreview; error?: string };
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
      const res = await authFetch(`/api/training/phase-preset/${phaseId}/workout-csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText, action: "apply" }),
      });
      const data = (await res.json()) as {
        error?: string;
        errors?: string[];
        preview?: PhaseWorkoutCsvPreview;
      };
      if (!res.ok) {
        setError(data.error || data.errors?.join("; ") || `Apply failed (${res.status})`);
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
            <h2 className="text-lg font-semibold text-gray-900">Catalogue workouts CSV</h2>
            <p className="mt-1 text-sm text-gray-600">
              Export the LLM packet (published catalogue SOT), return{" "}
              <code className="text-xs">runType,title,order</code>, then preview and apply. The server resolves the catalogue row from title.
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
            onClick={() => void download("packet")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            {busy === "dl-packet" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            LLM packet
          </button>
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void copyPacket()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            <ClipboardCopy className="h-4 w-4" />
            Copy packet
          </button>
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void download("template")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            Template
          </button>
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void download("csv")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            Current CSV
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
          placeholder={"runType,title,order\nEasy,Easy Run,1"}
        />

        {error ? (
          <p className="mx-5 mt-3 flex items-start gap-2 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}

        {preview && preview.rows.length > 0 ? (
          <ul className="mx-5 mt-3 max-h-36 overflow-y-auto space-y-1 text-xs text-gray-700">
            {preview.rows.map((r, i) => (
              <li key={`${r.runType}-${r.order}-${i}`} className={r.error ? "text-red-700" : ""}>
                <span className="font-medium">{r.runType}</span> #{r.order}{" "}
                <span className="text-gray-500">{r.title || r.name || r.slug}</span>
                {r.error ? ` (${r.error})` : null}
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
            disabled={busy != null || !csvText.trim() || (preview != null && !preview.ready)}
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