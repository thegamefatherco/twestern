import type { TheWestWindow } from "@western/types/parent/window.d";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import type { PageCollector, PostPageMessage } from "../types.ts";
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

const watchTasks = (post: PostPageMessage): void => {
  const { EventHandler, Game, TaskQueue } =
    window as unknown as Partial<TheWestWindow>;
  // Logged-out visits get a page without the game.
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
      post({ source: PAGE_SOURCE, tasks, type: "tasks" });
    }
  };
  let timer: number | undefined;
  EventHandler.listen("taskqueue-updated", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(send, TASKS_DELAY_MS);
  });
  send();
};

/** Sends the task queue whenever it changes, once the game's objects exist. */
export const collectTasks: PageCollector = (post) => {
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      watchTasks(post);
    },
    { once: true }
  );
};
