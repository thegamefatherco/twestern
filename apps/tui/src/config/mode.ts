import type { Options } from "./options.ts";

/** `plain` has no TUI, for servers and containers. */
export type Mode = "dashboard" | "plain" | "setup";

export const chooseMode = (
  { reach, shouldShowTui }: Options,
  isTerminal: boolean
): Mode => {
  if (!isTerminal || !shouldShowTui) {
    return "plain";
  }
  // Whoever says how to reach the relay knows the options, and gets the usual port without a question.
  return reach === null ? "setup" : "dashboard";
};
