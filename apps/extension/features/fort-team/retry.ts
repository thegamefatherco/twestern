import type { RelayProblem } from "@western/relay/protocol";

const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;

/**
 * How long to wait before trying to connect again. Longer each time, and never quite the same for
 * everyone, so that a team doesn't come back all at once.
 */
export const retryDelay = (
  /** How many tries failed in a row, from 1. */
  failures: number,
  problem: RelayProblem | null,
  /** From 0 to 1. */
  random: number
): number => {
  const longest =
    // Trying again soon can't help.
    problem === null
      ? Math.min(MAX_DELAY_MS, FIRST_DELAY_MS * 2 ** (failures - 1))
      : MAX_DELAY_MS;
  return longest * (0.5 + random / 2);
};
