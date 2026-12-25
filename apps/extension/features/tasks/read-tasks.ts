import type { Task } from "@western/types/parent/window.d";

import type { GameTask } from "./messages.ts";

const MS_PER_SECOND = 1000;

export interface GameClock {
  /** Real time, in milliseconds. */
  now: number;
  /** `Game.getServerTime()`: seconds, without the error of the computer's own clock. */
  serverTime: number;
}

const toSeconds = (start: number, end: number): number =>
  Math.round((end - start) / MS_PER_SECOND);

const readJob = ({ data, type }: Task): GameTask["job"] => {
  if (type !== "job" || data.job === undefined) {
    return undefined;
  }
  return {
    // The game works it out from fractional times; motivation costs are listed by whole seconds.
    duration: Math.round(Number(data.duration)),
    id: Number(data.job.id),
    name: data.job.name,
    skillPoints: Number(data.job_points ?? 0),
  };
};

/**
 * Copies the game's queue, or gives null while a task waits for the server: it has no end time
 * yet, and the game signals another update once it does.
 */
export const readTasks = (
  queue: readonly Task[],
  { now, serverTime }: GameClock,
  htmlToText: (html: string) => string
): GameTask[] | null => {
  const tasks: GameTask[] = [];
  const clockError = now - serverTime * MS_PER_SECOND;
  for (const task of queue) {
    const { date_done: dateDone, date_start: dateStart } = task.data;
    const { date_done: wayDone, date_start: wayStart } = task.wayData;
    if (!task.queueId || !dateDone) {
      return null;
    }
    tasks.push({
      endsAt: dateDone + clockError,
      iconUrl: task.getIcon(),
      job: readJob(task),
      queueId: Number(task.queueId),
      startsAt: (dateStart ?? dateDone) + clockError,
      title: htmlToText(task.getTitle()),
      travelTime: wayDone && wayStart ? toSeconds(wayStart, wayDone) : 0,
      type: task.type,
    });
  }
  return tasks;
};
