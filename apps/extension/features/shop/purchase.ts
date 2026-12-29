import type { ShopOrder } from "./order.ts";
import { delayAfter } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";

/** What the game said to buying one item. */
export type PurchaseAnswer =
  | { message: string; type: "bought" }
  /** The game said no, such as without enough money. Nothing was bought. */
  | { message: string; type: "refused" }
  /** The answer can't be read, so the item may have been bought. */
  | { type: "failed" }
  | { type: "no-answer" };

export const RUN_OUTCOMES = [
  "done",
  "failed",
  "no-answer",
  "refused",
  "stopped",
  /** The game's shop doesn't have the item, or wasn't opened. */
  "unavailable",
] as const;

export type RunOutcome = (typeof RUN_OUTCOMES)[number];

/** One order, and how far it is. */
export interface ShopRun extends ShopOrder {
  /** The one it started with: the user can change theirs meanwhile. */
  batchSize: number;
  bought: number;
  /** The game's last words, as plain text in its own language. */
  message: string | null;
  /** When the next item is bought, in real time; `null` while waiting for the game. */
  nextAt: number | null;
  /** `null` while it runs. */
  outcome: RunOutcome | null;
}

export const startRun = (
  order: ShopOrder,
  { batchSize }: Pick<Pacing, "batchSize">
): ShopRun => ({
  ...order,
  batchSize,
  bought: 0,
  message: null,
  nextAt: null,
  outcome: null,
});

export const endRun = (run: ShopRun, outcome: RunOutcome): ShopRun => ({
  ...run,
  nextAt: null,
  outcome,
});

/** Never tries again: without a clear answer, the item may have been bought. */
export const applyAnswer = (run: ShopRun, answer: PurchaseAnswer): ShopRun => {
  switch (answer.type) {
    case "bought": {
      const { message } = answer;
      const next = { ...run, bought: run.bought + 1, message, nextAt: null };
      return next.bought >= run.amount ? endRun(next, "done") : next;
    }
    case "refused": {
      return endRun({ ...run, message: answer.message }, "refused");
    }
    case "failed":
    case "no-answer": {
      return endRun({ ...run, message: null }, answer.type);
    }
    default: {
      const unhandled: never = answer;
      throw new Error(`Unhandled answer: ${JSON.stringify(unhandled)}`);
    }
  }
};

const HTTP_OK = 200;

/** Reads the game's answer to buying one item. */
export const readAnswer = (
  { response, status }: { response: string; status: number },
  htmlToText: (html: string) => string
): PurchaseAnswer => {
  if (status !== HTTP_OK) {
    return { type: "failed" };
  }
  try {
    const answer: unknown = JSON.parse(response);
    if (typeof answer !== "object" || answer === null) {
      return { type: "failed" };
    }
    const { error, logout, msg } = answer as Record<string, unknown>;
    if (logout || error === "fatal") {
      return { type: "failed" };
    }
    const words = typeof msg === "string" ? msg : error;
    const message = typeof words === "string" ? htmlToText(words) : "";
    if (error) {
      return { message, type: "refused" };
    }
    // Every real answer has words for the player; without them, something else came back.
    return typeof msg === "string"
      ? { message, type: "bought" }
      : { type: "failed" };
  } catch {
    return { type: "failed" };
  }
};

export interface RunTools {
  /** Buys one, and resolves to what the game said. Never rejects. */
  buy: () => Promise<PurchaseAnswer>;
  now: () => number;
  random: () => number;
  report: (run: ShopRun) => void;
  /** Stops the run: at once between two items, or else once the game has answered. */
  signal: AbortSignal;
  /** Resolves early when the signal is aborted. */
  wait: (delayMs: number, signal: AbortSignal) => Promise<void>;
}

/** Buys an order one item at a time, each after the answer to the one before. */
export const runOrder = async (
  order: ShopOrder,
  pacing: Pacing,
  { buy, now, random, report, signal, wait }: RunTools
): Promise<ShopRun> => {
  let run = startRun(order, pacing);
  report(run);
  while (run.outcome === null) {
    run = applyAnswer(run, await buy());
    if (run.outcome === null && !signal.aborted) {
      const delay = delayAfter(run.bought, pacing, random());
      run = { ...run, nextAt: now() + delay };
      report(run);
      await wait(delay, signal);
    }
    if (run.outcome === null) {
      run = signal.aborted ? endRun(run, "stopped") : { ...run, nextAt: null };
    }
  }
  report(run);
  return run;
};
