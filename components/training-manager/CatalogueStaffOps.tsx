"use client";

import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/components/AppProviders";
import { Download, Upload, Sparkles } from "lucide-react";

type SubmissionRow = {
  id: string;
  name: string;
  workoutType: string;
  authorId: string | null;
  ownerAthlete?: { firstName?: string | null; lastName?: string | null } | null;
};

export function CatalogueStaffOps({ onPromoted }: { onPromoted: () => void }) {
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoteBusyId, setPromoteBusyId] = useState<string | null>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/training/catalogue/athlete-submissions");
      const data = (await res.json()) as { items?: SubmissionRow[]; error?: string };
      if (!res.ok) {
        setSubmissions([]);
        setMessage(data.error ?? "Could not load user-generated submissions");
        return;
      }
      setSubmissions(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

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
            : `Updated ${data.updated ?? 0} rows`
        );
        onPromoted();
      } finally {
        setCsvBusy(false);
      }
    };
    input.click();
  }

  async function promote(id: string) {
    setPromoteBusyId(id);
    setMessage(null);
    try {
      const res = await authFetch(`/api/training/catalogue/${id}/promote-from-athlete`, {
        method: "POST",
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setMessage(data.error ?? "Promote failed");
        return;
      }
      setMessage("Promoted to published catalogue");
      await loadSubmissions();
      onPromoted();
    } finally {
      setPromoteBusyId(null);
    }
  }

  return (
    <section className="bg-white border border-gray-200 rounded-lg p-4 mb-6 space-y-4">
      <h2 className="text-base font-semibold">Catalogue SOT</h2>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void exportCsv()}
          className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-lg text-sm"
        >
          <Download className="w-4 h-4" /> Export published CSV
        </button>
        <button
          type="button"
          disabled={csvBusy}
          onClick={() => void importCsv("create")}
          className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50"
        >
          <Upload className="w-4 h-4" /> CSV create
        </button>
        <button
          type="button"
          disabled={csvBusy}
          onClick={() => void importCsv("patch")}
          className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50"
        >
          <Upload className="w-4 h-4" /> CSV patch
        </button>
      </div>
      {message && <p className="text-sm text-gray-700">{message}</p>}

      <div>
        <h3 className="text-sm font-medium flex items-center gap-1 mb-2">
          <Sparkles className="w-4 h-4" /> User-generated submissions
        </h3>
        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : submissions.length === 0 ? (
          <p className="text-sm text-gray-500">No user-generated rows.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {submissions.map((row) => {
              const athlete = row.ownerAthlete;
              const label = athlete
                ? [athlete.firstName, athlete.lastName].filter(Boolean).join(" ")
                : row.authorId;
              return (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-2 border rounded px-2 py-1.5"
                >
                  <span>
                    {row.name}{" "}
                    <span className="text-gray-500">
                      ({row.workoutType}) · {label}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={promoteBusyId === row.id}
                    onClick={() => void promote(row.id)}
                    className="text-orange-600 font-medium disabled:opacity-50"
                  >
                    {promoteBusyId === row.id ? "Promoting…" : "Promote"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}