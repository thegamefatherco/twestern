import { expect, test } from "bun:test";

import type { GameTask } from "./messages.ts";
import { EMPTY_TASKS_STATE, updateTasks } from "./state.ts";
import type { TasksState } from "./state.ts";

const NOW = 1_000_000;
const LATER = NOW + 60_000;
const JOB_ID = 7;

const jobTask = (queueId: number, endsAt: number): GameTask => ({
  endsAt,
  iconUrl: "https://example.com/job.png",
  job: { duration: 3600, id: JOB_ID, name: "Fishing", skillPoints: 1 },
  queueId,
  startsAt: 0,
  title: "Fishing",
  travelTime: 0,
  type: "job",
});

const stateWith = (tasks: GameTask[], value: number): TasksState => ({
  motivations: { [JOB_ID]: { at: 0, costs: { 3600: 12 }, value } },
  tasks,
});

const motivationOf = (state: TasksState): number | undefined =>
  state.motivations[JOB_ID]?.value;

test("a finished job uses up motivation", () => {
  const before = stateWith([jobTask(1, NOW), jobTask(2, LATER)], 100);
  const update = updateTasks(before, { type: "time" }, NOW);
  const { finished, isQueueEmptied, state } = update;
  expect(motivationOf(state)).toBe(88);
  expect(state.tasks.map(({ queueId }) => queueId)).toEqual([2]);
  expect(finished.map(({ queueId }) => queueId)).toEqual([1]);
  expect(isQueueEmptied).toBe(false);
});

test("a job reported as gone just before its end is finished", () => {
  const before = stateWith([jobTask(1, NOW + 500)], 100);
  const change = { tasks: [], type: "queue" } as const;
  expect(motivationOf(updateTasks(before, change, NOW).state)).toBe(88);
});

test("a cancelled job costs nothing, but empties the queue", () => {
  const { finished, isQueueEmptied, state } = updateTasks(
    stateWith([jobTask(1, LATER)], 100),
    { tasks: [], type: "queue" },
    NOW
  );
  expect(motivationOf(state)).toBe(100);
  expect(finished).toEqual([]);
  expect(isQueueEmptied).toBe(true);
});

test("a reading newer than the job's end isn't reduced again", () => {
  const before = stateWith([jobTask(1, NOW)], 100);
  const read = updateTasks(
    before,
    {
      readings: [{ costs: { 3600: 12 }, jobId: JOB_ID, value: 88 }],
      type: "motivation",
    },
    NOW + 10
  ).state;
  const after = updateTasks(
    read,
    { tasks: [jobTask(1, NOW)], type: "queue" },
    NOW + 20
  );
  expect(motivationOf(after.state)).toBe(88);
  expect(after.state.tasks).toEqual([]);
});

test("a reading without costs keeps the known ones", () => {
  const { state } = updateTasks(
    stateWith([], 100),
    {
      readings: [{ costs: {}, jobId: JOB_ID, value: 50 }],
      type: "motivation",
    },
    NOW
  );
  expect(state.motivations[JOB_ID]).toEqual({
    at: NOW,
    costs: { 3600: 12 },
    value: 50,
  });
});

test("a queue that was already empty, or is new, didn't just empty", () => {
  for (const change of [
    { tasks: [], type: "queue" },
    { type: "time" },
  ] as const) {
    expect(updateTasks(EMPTY_TASKS_STATE, change, NOW).isQueueEmptied).toBe(
      false
    );
  }
});
