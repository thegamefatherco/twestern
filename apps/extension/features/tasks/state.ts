import type { GameTask } from "./messages.ts";
import type { MotivationReading } from "./motivation.ts";

/** A finished task can leave the game's queue slightly before the end time worked out here. */
const FINISH_TOLERANCE_MS = 2000;

export interface JobMotivation {
  /** When the server sent the value, in milliseconds. */
  at: number;
  costs: Record<string, number>;
  /** Percent: the server's value, less the jobs finished since. */
  value: number;
}

export interface TasksState {
  motivations: Record<string, JobMotivation>;
  tasks: GameTask[];
}

/** What happened: the game sent its queue, the server sent motivations, or only time passed. */
export type TasksChange =
  | { tasks: readonly GameTask[]; type: "queue" }
  | { readings: readonly MotivationReading[]; type: "motivation" }
  | { type: "time" };

export interface TasksUpdate {
  /** Tasks that ended since the last update; cancelled ones don't count. */
  finished: GameTask[];
  /** The last task just ended or was cancelled. */
  isQueueEmptied: boolean;
  state: TasksState;
}

export const EMPTY_TASKS_STATE: TasksState = {
  motivations: {},
  tasks: [],
};

const isFinished = (
  task: GameTask,
  change: TasksChange,
  now: number
): boolean => {
  if (task.endsAt <= now) {
    return true;
  }
  // Tasks that vanish well before their end were cancelled.
  return (
    change.type === "queue" &&
    task.endsAt <= now + FINISH_TOLERANCE_MS &&
    !change.tasks.some(({ queueId }) => queueId === task.queueId)
  );
};

const spendMotivation = (
  motivations: TasksState["motivations"],
  finished: readonly GameTask[]
): TasksState["motivations"] => {
  const next = { ...motivations };
  for (const { endsAt, job } of finished) {
    const known = job === undefined ? undefined : next[job.id];
    // A reading taken after the job ended already includes its cost.
    if (job !== undefined && known !== undefined && known.at < endsAt) {
      const cost = known.costs[job.duration] ?? 0;
      next[job.id] = { ...known, value: Math.max(0, known.value - cost) };
    }
  }
  return next;
};

const withReadings = (
  motivations: TasksState["motivations"],
  readings: readonly MotivationReading[],
  now: number
): TasksState["motivations"] => ({
  ...motivations,
  ...Object.fromEntries(
    readings.map(({ costs, jobId, value }) => [
      String(jobId),
      {
        at: now,
        // The jobs list may leave out costs that a job's window gave.
        costs: { ...motivations[jobId]?.costs, ...costs },
        value,
      },
    ])
  ),
});

/** Works out a server's next state, and what just ended. */
export const updateTasks = (
  state: TasksState,
  change: TasksChange,
  now: number
): TasksUpdate => {
  const finished = state.tasks.filter((task) => isFinished(task, change, now));
  // A game tab in the background can still list a task that is already over.
  const tasks = (change.type === "queue" ? change.tasks : state.tasks).filter(
    (task) => task.endsAt > now
  );
  const spent = spendMotivation(state.motivations, finished);
  const motivations =
    change.type === "motivation"
      ? withReadings(spent, change.readings, now)
      : spent;
  return {
    finished,
    isQueueEmptied: state.tasks.length > 0 && tasks.length === 0,
    state: { motivations, tasks },
  };
};
