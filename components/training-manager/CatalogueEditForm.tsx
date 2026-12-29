"use client";

import { useState } from "react";
import { authFetch } from "@/components/AppProviders";
import { normalizeTrainingIntentArray } from "@/lib/catalogue-training-intents";
import { CatalogueBodyEditor } from "@/components/training-manager/CatalogueBodyEditor";
import {
  defaultWorkoutBodyDraft,
  serializeWorkoutBodyDraft,
  workoutBodyDraftFromUnknown,
  type WorkoutBodyDraft,
} from "@/lib/training/workout-body-editor";

export type CatalogueFormItem = {
  id: string;
  title: string;
  name?: string;
  slug?: string | null;
  runSubType?: string | null;
  description?: string | null;
  workoutType: string;
  workoutBody?: unknown;
  notes: string | null;
  aerobicCoefficient?: number | null;
  intensityCoefficient?: number | null;
  intensitySustainCoefficient?: number | null;
  aggregateIntensityCoefficient?: number | null;
  estimatedMiles?: number | null;
  trainingIntent?: string[] | null;
};

function str(v: unknown): string {
  if (v == null) return "";
  return String(v);
}

function purposeFrom(row: Record<string, unknown> | CatalogueFormItem | null | undefined): string {
  if (!row) return "";
  if (typeof (row as Record<string, unknown>).purpose === "string") {
    return String((row as Record<string, unknown>).purpose).trim();
  }
  const intent = row.trainingIntent;
  if (Array.isArray(intent)) {
    return intent
      .map((x) => String(x).trim())
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function bodyDraftFromSources(
  initial: CatalogueFormItem | null,
  prefill: Record<string, unknown> | null | undefined
): WorkoutBodyDraft {
  return (
    workoutBodyDraftFromUnknown(prefill?.workoutBody) ??
    workoutBodyDraftFromUnknown(initial?.workoutBody) ??
    defaultWorkoutBodyDraft()
  );
}

export function CatalogueEditForm({
  initial,
  aiPrefill,
  prefillNotice,
  onCancel,
  onSaved,
}: {
  initial: CatalogueFormItem | null;
  aiPrefill?: Record<string, unknown> | null;
  prefillNotice?: string | null;
  onCancel: () => void;
  onSaved: (saved?: { id: string }) => Promise<void>;
}) {
  const p = aiPrefill ?? null;
  const [title, setTitle] = useState(str(p?.title ?? p?.name ?? initial?.title ?? initial?.name));
  const [runSubType, setRunSubType] = useState(str(p?.runSubType ?? initial?.runSubType));
  const [description, setDescription] = useState(str(p?.description ?? initial?.description));
  const [workoutType, setWorkoutType] = useState(
    str(p?.workoutType ?? initial?.workoutType) || "Tempo"
  );
  const [purpose, setPurpose] = useState(purposeFrom(p) || purposeFrom(initial));
  const [notes, setNotes] = useState(str(p?.notes ?? initial?.notes));
  const [aerobicCoefficient, setAerobicCoefficient] = useState(
    str(p?.aerobicCoefficient ?? initial?.aerobicCoefficient)
  );
  const [intensityCoefficient, setIntensityCoefficient] = useState(
    str(p?.intensityCoefficient ?? initial?.intensityCoefficient)
  );
  const [intensitySustainCoefficient, setIntensitySustainCoefficient] = useState(
    str(p?.intensitySustainCoefficient ?? initial?.intensitySustainCoefficient)
  );
  const [aggregateIntensityCoefficient, setAggregateIntensityCoefficient] = useState(
    str(p?.aggregateIntensityCoefficient ?? initial?.aggregateIntensityCoefficient)
  );
  const [estimatedMiles, setEstimatedMiles] = useState(
    str(p?.estimatedMiles ?? initial?.estimatedMiles)
  );
  const [body, setBody] = useState<WorkoutBodyDraft>(() => bodyDraftFromSources(initial, p));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const serialized = serializeWorkoutBodyDraft(body);
    if (!serialized.ok) {
      setErr(serialized.error);
      setBusy(false);
      return;
    }
    const coef = (v: string) => {
      const t = v.trim();
      if (!t) return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : null;
    };
    const payload = {
      title: title.trim(),
      name: title.trim(),
      workoutType,
      workoutBody: serialized.body,
      runSubType: runSubType.trim() || null,
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      trainingIntent: normalizeTrainingIntentArray(
        purpose
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      ),
      aerobicCoefficient: coef(aerobicCoefficient),
      intensityCoefficient: coef(intensityCoefficient),
      intensitySustainCoefficient: coef(intensitySustainCoefficient),
      aggregateIntensityCoefficient: coef(aggregateIntensityCoefficient),
      estimatedMiles: coef(estimatedMiles),
    };

    try {
      const res = await authFetch(
        initial ? `/api/training/catalogue/${initial.id}` : "/api/training/catalogue",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const text = await res.text();
      let data: { success?: boolean; error?: string; details?: string; item?: { id?: string } } = {};
      if (text) {
        try {
          data = JSON.parse(text) as {
            success?: boolean;
            error?: string;
            details?: string;
            item?: { id?: string };
          };
        } catch {
          setErr(`Save failed (${res.status})`);
          return;
        }
      }
      if (!res.ok || !data.success) {
        setErr(data.error || data.details || `Save failed (${res.status})`);
        return;
      }
      await onSaved(typeof data.item?.id === "string" ? { id: data.item.id } : undefined);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white border border-orange-200 rounded-lg p-6 mb-8">
      <h2 className="text-lg font-semibold mb-1">
        {initial
          ? "Edit workout"
          : aiPrefill && !prefillNotice
            ? "AI-generated entry — review and save"
            : "New catalogue workout"}
      </h2>
      {aiPrefill && !initial && (
        <p className="text-sm text-purple-700 mb-4">
          {prefillNotice ?? "Fields pre-filled by AI. Review all values before saving."}
        </p>
      )}

      <form onSubmit={submit} className="space-y-6 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="sm:col-span-2">
            <span className="block text-xs font-medium text-gray-500 mb-1">Title</span>
            <input
              className="w-full border rounded px-2 py-1.5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className="block text-xs font-medium text-gray-500 mb-1">Run sub-type (free text)</span>
            <input
              className="w-full border rounded px-2 py-1.5"
              value={runSubType}
              onChange={(e) => setRunSubType(e.target.value)}
            />
          </label>
          <label>
            <span className="block text-xs font-medium text-gray-500 mb-1">Workout type</span>
            <select
              className="w-full border rounded px-2 py-1.5"
              value={workoutType}
              onChange={(e) => setWorkoutType(e.target.value)}
            >
              <option value="Easy">Easy</option>
              <option value="LongRun">Long run</option>
              <option value="Intervals">Intervals</option>
              <option value="Tempo">Tempo</option>
              <option value="Race">Race</option>
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="block text-xs font-medium text-gray-500 mb-1">Description (optional)</span>
            <input
              className="w-full border rounded px-2 py-1.5"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="sm:col-span-2">
            <span className="block text-xs font-medium text-gray-500 mb-1">Purpose (optional)</span>
            <textarea
              className="w-full border rounded px-2 py-1.5 text-sm min-h-[4.5rem]"
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
            <span className="mt-1 block text-[10px] text-gray-500">
              Stored as training intent for coaching context. One sentence per line if you need several.
            </span>
          </label>
        </div>

        <CatalogueBodyEditor body={body} onChange={setBody} />

        <details className="text-sm" open>
          <summary className="cursor-pointer text-gray-600">Coefficients and notes</summary>
          <div className="mt-2 grid sm:grid-cols-2 gap-2">
            <label>
              <span className="text-xs">Aerobic coefficient</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={aerobicCoefficient}
                onChange={(e) => setAerobicCoefficient(e.target.value)}
              />
            </label>
            <label>
              <span className="text-xs">Intensity coefficient</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={intensityCoefficient}
                onChange={(e) => setIntensityCoefficient(e.target.value)}
              />
            </label>
            <label>
              <span className="text-xs">Estimated miles (work baseline)</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={estimatedMiles}
                onChange={(e) => setEstimatedMiles(e.target.value)}
              />
            </label>
            <label>
              <span className="text-xs">Intensity sustain coefficient</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={intensitySustainCoefficient}
                onChange={(e) => setIntensitySustainCoefficient(e.target.value)}
              />
            </label>
            <label>
              <span className="text-xs">Aggregate intensity coefficient</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={aggregateIntensityCoefficient}
                onChange={(e) => setAggregateIntensityCoefficient(e.target.value)}
              />
            </label>
            <label className="sm:col-span-2">
              <span className="text-xs">Notes</span>
              <textarea
                className="w-full border rounded px-2 py-1.5"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>
        </details>

        {err && <p className="text-red-600 text-sm">{err}</p>}
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={onCancel} className="px-4 py-2 border rounded-lg">
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
