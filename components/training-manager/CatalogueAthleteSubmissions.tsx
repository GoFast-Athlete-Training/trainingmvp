"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/components/AppProviders";

export type AthleteSubmissionRow = {
  id: string;
  title?: string;
  name?: string;
  workoutType: string;
  authorId: string | null;
  updatedAt?: string;
  warmupPaceOffsetSecPerMile?: number | null;
  workPaceOffsetSecPerMile?: number | null;
  workBasePaceOffsetSecPerMile?: number | null;
  ownerAthlete?: {
    firstName?: string | null;
    lastName?: string | null;
    gofastHandle?: string | null;
  } | null;
};

function athleteLabel(row: AthleteSubmissionRow): string {
  const athlete = row.ownerAthlete;
  if (athlete) {
    const name = [athlete.firstName, athlete.lastName].filter(Boolean).join(" ");
    if (name) return name;
    if (athlete.gofastHandle) return athlete.gofastHandle;
  }
  return row.authorId ?? "—";
}

export function CatalogueAthleteSubmissions({
  publishedItems,
  onPromoted,
}: {
  publishedItems: Array<{ title?: string; name?: string; workoutType: string }>;
  onPromoted: () => void;
}) {
  const [submissions, setSubmissions] = useState<AthleteSubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoteBusyId, setPromoteBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/training/catalogue/athlete-submissions");
      const data = (await res.json()) as { items?: AthleteSubmissionRow[]; error?: string };
      if (!res.ok) {
        setSubmissions([]);
        setMessage(data.error ?? "Could not load athlete submissions");
        return;
      }
      setSubmissions(data.items ?? []);
      setMessage(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function staffDuplicateExists(row: AthleteSubmissionRow): boolean {
    return publishedItems.some(
      (item) =>
        (item.title || item.name || "").trim().toLowerCase() ===
          (row.title || row.name || "").trim().toLowerCase() &&
        item.workoutType === row.workoutType,
    );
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
      setMessage("Promoted to published catalogue.");
      await load();
      onPromoted();
    } finally {
      setPromoteBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {message ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {message}
        </div>
      ) : null}

      <p className="text-sm text-gray-600">
        Athlete-authored workouts on Prod with publishingStatus usergenerated. Promote copies a row
        into the published catalogue; the athlete copy is kept.{" "}
        <Link href="/dashboard/catalogue" className="font-medium text-sky-700 hover:underline">
          Open workout catalogue
        </Link>
      </p>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : submissions.length === 0 ? (
        <p className="text-gray-500">No athlete submissions yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="p-2">Name</th>
                <th className="p-2">Type</th>
                <th className="p-2">Athlete</th>
                <th className="p-2">Pace offsets</th>
                <th className="p-2">Updated</th>
                <th className="w-28 p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((row) => {
                const dup = staffDuplicateExists(row);
                return (
                  <tr key={row.id} className="border-t border-gray-100">
                    <td className="p-2 font-medium">{row.title || row.name}</td>
                    <td className="p-2">{row.workoutType}</td>
                    <td className="p-2 text-gray-700">{athleteLabel(row)}</td>
                    <td className="p-2 text-xs text-gray-600">
                      {[
                        row.warmupPaceOffsetSecPerMile != null
                          ? `WU ${row.warmupPaceOffsetSecPerMile}`
                          : null,
                        row.workPaceOffsetSecPerMile != null
                          ? `work ${row.workPaceOffsetSecPerMile}`
                          : row.workBasePaceOffsetSecPerMile != null
                            ? `rep ${row.workBasePaceOffsetSecPerMile}`
                            : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className="p-2 text-gray-600">
                      {row.updatedAt ? new Date(row.updatedAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="p-2">
                      <button
                        type="button"
                        disabled={promoteBusyId === row.id || dup}
                        title={
                          dup ? "Published catalogue already has this name and type" : undefined
                        }
                        onClick={() => void promote(row.id)}
                        className="rounded-lg bg-orange-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                      >
                        {promoteBusyId === row.id ? "Promoting…" : dup ? "Exists" : "Promote"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}