"use client";

import {
  BODY_INTENSITIES,
  emptySegment,
  emptyWorkBlock,
  type SegmentDraft,
  type WorkBlockDraft,
  type WorkoutBodyDraft,
} from "@/lib/training/workout-body-editor";

function SegmentFields({
  segment,
  onChange,
}: {
  segment: SegmentDraft;
  onChange: (next: SegmentDraft) => void;
}) {
  const set = (patch: Partial<SegmentDraft>) => onChange({ ...segment, ...patch });
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <label className="sm:col-span-2">
        <span className="text-xs text-gray-500">Segment title</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={segment.title}
          onChange={(e) => set({ title: e.target.value })}
          required
        />
      </label>
      <label>
        <span className="text-xs text-gray-500">Intensity</span>
        <select
          className="w-full border rounded px-2 py-1.5"
          value={segment.intensity}
          onChange={(e) => set({ intensity: e.target.value as SegmentDraft["intensity"] })}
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
          value={segment.durationType}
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
          {segment.durationType === "TIME" ? "Minutes" : "Distance"}
        </span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={segment.durationValue}
          onChange={(e) => set({ durationValue: e.target.value })}
        />
      </label>
      {segment.durationType === "DISTANCE" ? (
        <label>
          <span className="text-xs text-gray-500">Unit</span>
          <select
            className="w-full border rounded px-2 py-1.5"
            value={segment.distanceUnit}
            onChange={(e) =>
              set({ distanceUnit: e.target.value === "meters" ? "meters" : "miles" })
            }
          >
            <option value="miles">miles</option>
            <option value="meters">meters</option>
          </select>
        </label>
      ) : null}
      <label className="sm:col-span-2">
        <span className="text-xs text-gray-500">Goal race pace</span>
        <select
          className="w-full border rounded px-2 py-1.5"
          value={segment.goalRacePace ? "goal" : "offset"}
          onChange={(e) =>
            set({
              goalRacePace: e.target.value === "goal",
              paceOffset: e.target.value === "goal" ? "" : segment.paceOffset,
            })
          }
        >
          <option value="offset">Pace offset vs 5K</option>
          <option value="goal">Goal race pace</option>
        </select>
      </label>
      {!segment.goalRacePace ? (
        <label>
          <span className="text-xs text-gray-500">Pace offset sec/mi</span>
          <input
            className="w-full border rounded px-2 py-1.5"
            value={segment.paceOffset}
            onChange={(e) => set({ paceOffset: e.target.value })}
          />
        </label>
      ) : null}
      <label>
        <span className="text-xs text-gray-500">HR target bpm</span>
        <input
          className="w-full border rounded px-2 py-1.5"
          value={segment.hrTargetBpm}
          onChange={(e) => set({ hrTargetBpm: e.target.value })}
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
  const setBlocks = (workBlocks: WorkBlockDraft[]) => onChange({ workBlocks });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">Workout body</h3>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs"
            onClick={() =>
              setBlocks([
                ...body.workBlocks,
                emptyWorkBlock({ title: "Easy jog", repeatCount: "1" }),
              ])
            }
          >
            Add work block
          </button>
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs"
            onClick={() =>
              setBlocks([
                ...body.workBlocks,
                emptyWorkBlock({
                  title: "600s",
                  repeatCount: "6",
                  segments: [
                    emptySegment({
                      title: "600 strong",
                      durationValue: "600",
                      distanceUnit: "meters",
                      intensity: "ACTIVE",
                      paceOffset: "-10",
                    }),
                    emptySegment({
                      title: "Easy strides",
                      durationValue: "200",
                      distanceUnit: "meters",
                      intensity: "RECOVERY",
                      paceOffset: "90",
                    }),
                  ],
                }),
              ])
            }
          >
            Add repeating block
          </button>
        </div>
      </div>
      {body.workBlocks.map((block, blockIndex) => (
        <div
          key={blockIndex}
          className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <label className="flex-1">
              <span className="text-xs text-gray-500">Work block title</span>
              <input
                className="w-full border rounded px-2 py-1.5"
                value={block.title}
                onChange={(e) => {
                  const workBlocks = [...body.workBlocks];
                  workBlocks[blockIndex] = { ...block, title: e.target.value };
                  setBlocks(workBlocks);
                }}
              />
            </label>
            <button
              type="button"
              className="text-xs text-red-700 shrink-0 mt-4"
              onClick={() => setBlocks(body.workBlocks.filter((_, i) => i !== blockIndex))}
            >
              Remove block
            </button>
          </div>
          {block.segments.map((segment, segIndex) => (
            <div key={segIndex} className="rounded border bg-white p-2 space-y-2">
              <div className="flex justify-between">
                <span className="text-xs font-medium text-gray-600">Segment {segIndex + 1}</span>
                <button
                  type="button"
                  className="text-xs text-red-700"
                  onClick={() => {
                    const workBlocks = [...body.workBlocks];
                    workBlocks[blockIndex] = {
                      ...block,
                      segments: block.segments.filter((_, i) => i !== segIndex),
                    };
                    setBlocks(workBlocks);
                  }}
                >
                  Remove
                </button>
              </div>
              <SegmentFields
                segment={segment}
                onChange={(next) => {
                  const workBlocks = [...body.workBlocks];
                  const segments = block.segments.map((row, i) =>
                    i === segIndex ? next : row
                  );
                  workBlocks[blockIndex] = { ...block, segments };
                  setBlocks(workBlocks);
                }}
              />
            </div>
          ))}
          <button
            type="button"
            className="text-xs text-gray-700"
            onClick={() => {
              const workBlocks = [...body.workBlocks];
              workBlocks[blockIndex] = {
                ...block,
                segments: [
                  ...block.segments,
                  emptySegment({ title: "Easy strides", intensity: "RECOVERY" }),
                ],
              };
              setBlocks(workBlocks);
            }}
          >
            Add segment
          </button>
          <label>
            <span className="text-xs text-gray-500">Repeat count</span>
            <input
              className="w-full max-w-[8rem] border rounded px-2 py-1.5"
              value={block.repeatCount}
              onChange={(e) => {
                const workBlocks = [...body.workBlocks];
                workBlocks[blockIndex] = { ...block, repeatCount: e.target.value };
                setBlocks(workBlocks);
              }}
            />
          </label>
        </div>
      ))}
    </div>
  );
}