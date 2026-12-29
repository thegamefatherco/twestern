import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import { htmlToText } from "../../core/html-text.ts";
import type { PageCollector } from "../types.ts";
import { readTasks } from "./read-tasks.ts";

/** Cancelling several tasks updates the queue in bursts; only the result is sent. */
const TASKS_DELAY_MS = 100;

/** Sends the task queue whenever it changes, once the game's objects exist. */
export const collectTasks: PageCollector = (post) => {
  onGameLoaded(({ EventHandler, Game, TaskQueue }) => {
    if (
      EventHandler === undefined ||
      Game === undefined ||
      TaskQueue === undefined
    ) {
      return;
    }
    const send = (): void => {
      // Before the game fills the queue it looks empty, which would be a false alarm.
      if (TaskQueue.limit === undefined) {
        return;
      }
      const clock = { now: Date.now(), serverTime: Game.getServerTime() };
      const tasks = readTasks(TaskQueue.queue, clock, htmlToText);
      if (tasks !== null) {
        post({ tasks, type: "tasks" });
      }
    };
    EventHandler.listen(
      "taskqueue-updated",
      createDelayedSend(send, TASKS_DELAY_MS)
    );
    send();
  });
};
