import type { TasksState } from "./state.ts";

/** The task queue and job motivations last seen on each game server, by host. */
export const tasksItem = storage.defineItem<Record<string, TasksState>>(
  "local:tasks",
  { fallback: {} }
);
