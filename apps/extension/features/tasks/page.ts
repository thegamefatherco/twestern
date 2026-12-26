import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import type { PageCollector } from "../types.ts";
import { readTasks } from "./read-tasks.ts";

/** Cancelling several tasks updates the queue in bursts; only the result is sent. */
const TASKS_DELAY_MS = 100;
const LINE_BREAKS = /<br\s*\/?>/giu;
const EDGE_SEPARATORS = /^[\s·]+|[\s·]+$/gu;

/** The game's titles are HTML with other players' names in them, so only their text is kept. */
const htmlToText = (html: string): string => {
  const { body } = new DOMParser().parseFromString(
    html.replaceAll(LINE_BREAKS, " · "),
    "text/html"
  );
  return (body.textContent ?? "").replaceAll(EDGE_SEPARATORS, "");
};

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
