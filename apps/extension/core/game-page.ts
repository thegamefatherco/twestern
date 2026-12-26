import type { TheWestWindow } from "@western/types/parent/window.d";

/**
 * Runs once the game's objects exist. Any of them can still be missing: logged-out visits get a
 * page without the game.
 */
export const onGameLoaded = (
  watch: (game: Partial<TheWestWindow>) => void
): void => {
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      watch(window as unknown as Partial<TheWestWindow>);
    },
    { once: true }
  );
};

/** Groups a burst of the game's signals: `send` runs once, when they have stopped for a while. */
export const createDelayedSend = (
  send: () => void,
  delayMs: number
): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(send, delayMs);
  };
};
