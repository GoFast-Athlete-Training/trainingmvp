"use client";

import {
  BODY_INTENSITIES,
  emptyLeg,
  type BodyItemDraft,
  type BodyLegDraft,
  type WorkoutBodyDraft,
} from "@/lib/training/workout-body-editor";

function LegFields({
  leg,
  onChange,
}: {
  leg: BodyLegDraft;
  onChange: (next: BodyLegDraft) => void;
}) {
  const set = (patch: Partial<BodyLegDraft>) => onChange({ ...leg, ...patch });
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <label className="sm:col-span-2">
        <span className="text-xs text-gray-500">Segment title</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.title}
          onChange={(e) => set({ title: e.target.value })}
          required
        />
      </label>
      <label>
        <span className="text-xs text-gray-500">Intensity</span>
        <select
          className="w-full border rounded px-2 py-1.5"
          value={leg.intensity}
          onChange={(e) => set({ intensity: e.target.value as BodyLegDraft["intensity"] })}
        >
          {BODY_INTENSITIES.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="text-xs text-gray-500">Duration type</span>
        <select
          className="w-full border rounded px-2 py-1.5"
          value={leg.durationType}
          onChange={(e) =>
            set({ durationType: e.target.value === "TIME" ? "TIME" : "DISTANCE" })
          }
        >
          <option value="DISTANCE">Distance</option>
          <option value="TIME">Time (minutes)</option>
        </select>
      </label>
      <label>
        <span className="text-xs text-gray-500">
          {leg.durationType === "TIME" ? "Minutes" : "Distance"}
        </span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.durationValue}
          onChange={(e) => set({ durationValue: e.target.value })}
        />
      </label>
      {leg.durationType === "DISTANCE" ? (
        <label>
          <span className="text-xs text-gray-500">Unit</span>
          <select
            className="w-full border rounded px-2 py-1.5"
            value={leg.distanceUnit}
            onChange={(e) =>
              set({ distanceUnit: e.target.value === "meters" ? "meters" : "miles" })
            }
          >
            <option value="miles">miles</option>
            <option value="meters">meters</option>
          </select>
        </label>
      ) : null}
      <label>
        <span className="text-xs text-gray-500">Pace offset sec/mi</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.paceOffsetSecPerMile}
          onChange={(e) => set({ paceOffsetSecPerMile: e.target.value })}
        />
      </label>
      <label>
        <span className="text-xs text-gray-500">Pace key</span>
        <select
          className="w-full border rounded px-2 py-1.5"
          value={leg.paceKey}
          onChange={(e) => set({ paceKey: e.target.value })}
        >
          <option value="">5K / current</option>
          <option value="marathonPace">marathonPace</option>
        </select>
      </label>
      <label>
        <span className="text-xs text-gray-500">HR zone</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.intendedHeartRateZone}
          onChange={(e) => set({ intendedHeartRateZone: e.target.value })}
        />
      </label>
      <label>
        <span className="text-xs text-gray-500">HR bpm low</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.intendedHRBpmLow}
          onChange={(e) => set({ intendedHRBpmLow: e.target.value })}
        />
      </label>
      <label>
        <span className="text-xs text-gray-500">HR bpm high</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={leg.intendedHRBpmHigh}
          onChange={(e) => set({ intendedHRBpmHigh: e.target.value })}
        />
      </label>
    </div>
  );
}

export function CatalogueBodyEditor({
  body,
  onChange,
}: {
  body: WorkoutBodyDraft;
  onChange: (next: WorkoutBodyDraft) => void;
}) {
  const setItems = (items: BodyItemDraft[]) => onChange({ ...body, items });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">Workout body</h3>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs"
            onClick={() =>
              setItems([...body.items, { kind: "leg", ...emptyLeg({ title: "Easy jog" }) }])
            }
          >
            Add step
          </button>
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs"
            onClick={() =>
              setItems([
                ...body.items,
                {
                  kind: "repeat",
                  repeatCount: "6",
                  recoveryDurationSeconds: "",
                  legs: [
                    emptyLeg({
                      title: "600 strong",
                      durationValue: "600",
                      distanceUnit: "meters",
                      intensity: "INTERVAL",
                    }),
                    emptyLeg({
                      title: "Easy strides",
                      durationValue: "200",
                      distanceUnit: "meters",
                      intensity: "RECOVERY",
                    }),
                  ],
                },
              ])
            }
          >
            Add repeat
          </button>
        </div>
      </div>
      {body.items.map((item, index) => (
        <div key={index} className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-600">
              {item.kind === "repeat" ? `Repeat ${index + 1}` : `Step ${index + 1}`}
            </span>
            <button
              type="button"
              className="text-xs text-red-700"
              onClick={() => setItems(body.items.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
          {item.kind === "repeat" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-xs text-gray-500">Repeat count</span>
                  <input
                    className="w-full border rounded px-2 py-1.5"
                    value={item.repeatCount}
                    onChange={(e) => {
                      const items = [...body.items];
                      items[index] = { ...item, repeatCount: e.target.value };
                      setItems(items);
                    }}
                  />
                </label>
                <label>
                  <span className="text-xs text-gray-500">Cycle recovery seconds</span>
                  <input
                    className="w-full border rounded px-2 py-1.5"
                    value={item.recoveryDurationSeconds}
                    onChange={(e) => {
                      const items = [...body.items];
                      items[index] = { ...item, recoveryDurationSeconds: e.target.value };
                      setItems(items);
                    }}
                  />
                </label>
              </div>
              {item.legs.map((leg, legIndex) => (
                <div key={legIndex} className="rounded border bg-white p-2">
                  <LegFields
                    leg={leg}
                    onChange={(next) => {
                      const items = [...body.items];
                      const legs = item.legs.map((row, i) => (i === legIndex ? next : row));
                      items[index] = { ...item, legs };
                      setItems(items);
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                className="text-xs text-gray-700"
                onClick={() => {
                  const items = [...body.items];
                  items[index] = {
                    ...item,
                    legs: [...item.legs, emptyLeg({ title: "Easy strides", intensity: "RECOVERY" })],
                  };
                  setItems(items);
                }}
              >
                Add repeat step
              </button>
            </div>
          ) : (
            <LegFields
              leg={item}
              onChange={(next) => {
                const items = [...body.items];
                items[index] = { kind: "leg", ...next };
                setItems(items);
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
