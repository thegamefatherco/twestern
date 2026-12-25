import { createQueuedUpdater } from "../../core/queued-update.ts";
import { createServerIds } from "../../core/server-id.ts";
import { checkTaskAlerts } from "../alerts/background.ts";
import { alertRulesItem } from "../alerts/storage.ts";
import type { BackgroundFeature } from "../types.ts";
import type { GameTask } from "./messages.ts";
import { readMotivations } from "./motivation.ts";
import { EMPTY_TASKS_STATE, updateTasks } from "./state.ts";
import type { TasksChange, TasksUpdate } from "./state.ts";
import { tasksItem } from "./storage.ts";

/** Leaves an open game tab the time to report a finished task itself. */
const ALARM_DELAY_MS = 2000;

const updateAllTasks = createQueuedUpdater(tasksItem, "the tasks");

const alarmIds = createServerIds("tasks");

/** Wakes the background when the next task ends, even without a game tab. */
const scheduleNextEnd = async (
  server: string,
  tasks: readonly GameTask[]
): Promise<void> => {
  const id = alarmIds.create(server);
  try {
    if (tasks.length === 0) {
      await browser.alarms.clear(id);
      return;
    }
    const nextEnd = Math.min(...tasks.map((task) => task.endsAt));
    await browser.alarms.create(id, { when: nextEnd + ALARM_DELAY_MS });
  } catch (error) {
    console.error("[western] Could not schedule the next task's end", error);
  }
};

const applyChange = async (
  server: string,
  change: TasksChange
): Promise<void> => {
  const updates: TasksUpdate[] = [];
  await updateAllTasks((servers) => {
    const update = updateTasks(
      servers[server] ?? EMPTY_TASKS_STATE,
      change,
      Date.now()
    );
    updates.push(update);
    return { ...servers, [server]: update.state };
  });
  // None when the stored tasks couldn't be read: the alarm that is already set stays.
  for (const update of updates) {
    await scheduleNextEnd(server, update.state.tasks);
    await checkTaskAlerts(server, update);
  }
};

/** Keeps the task queue of a game server. Runs in the background. */
export const saveTasks = async (
  server: string,
  tasks: GameTask[]
): Promise<void> => {
  await applyChange(server, { tasks, type: "queue" });
};

/**
 * Checks every server again: when the background starts, because browsers may drop alarms, and
 * when the alerts change. It goes through the same queue as the game's own updates, so it never
 * sets an alarm from outdated tasks.
 */
const checkAllServers = async (): Promise<void> => {
  try {
    const servers = Object.keys(await tasksItem.getValue());
    await Promise.all(
      servers.map((server) => applyChange(server, { type: "time" }))
    );
  } catch (error) {
    console.error("[western] Could not check the tasks", error);
  }
};

/** Follows the queue and job motivations, and has the alerts checked when they change. */
export const taskTracking: BackgroundFeature = {
  id: "tasks",
  onGameCall: async (call, server) => {
    const readings = readMotivations(call);
    if (readings.length > 0) {
      await applyChange(server, { readings, type: "motivation" });
    }
  },
  setup: () => {
    browser.alarms.onAlarm.addListener(({ name }) => {
      const server = alarmIds.serverOf(name);
      if (server === null) {
        return;
      }
      void applyChange(server, { type: "time" });
    });
    alertRulesItem.watch(() => {
      void checkAllServers();
    });
    void checkAllServers();
  },
};
