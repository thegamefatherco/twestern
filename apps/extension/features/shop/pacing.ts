import { formatNumber } from "@western/ui/lib/text";

import { MAX_AMOUNT } from "./order.ts";

/**
 * How long an order waits between its items. No zod here: the game's page loads it to check what
 * the panel sends.
 */

/** Each pause is picked at random from it, in milliseconds. */
export interface PauseRange {
  max: number;
  min: number;
}

export interface Pacing {
  /** After each batch, instead of the pause between two items. */
  batchPause: PauseRange;
  /** How many items are in a batch. */
  batchSize: number;
  itemPause: PauseRange;
}

export const DEFAULT_PACING: Pacing = {
  batchPause: { max: 30_000, min: 15_000 },
  batchSize: 10,
  itemPause: { max: 2700, min: 1200 },
};

const MS_PER_SECOND = 1000;
/** Shorter pauses would buy a lot in a short time, which the game doesn't want. */
export const MIN_PAUSE_MS = 1000;
export const MAX_PAUSE_MS = 600_000;
/** Buying is only for players who are there, so an order can't go on for hours by itself. */
const MAX_DURATION_MS = 3_600_000;

/** The fields of the form, as they were typed. Pauses are in seconds. */
export type PacingField =
  | "batchFrom"
  | "batchSize"
  | "batchTo"
  | "itemFrom"
  | "itemTo";

export type PacingFields = Readonly<Record<PacingField, string>>;

/** Why a pacing can't be used, and which fields to mark. */
export interface PacingProblem {
  fields: readonly PacingField[];
  text: string;
}

const toSeconds = (ms: number): string => String(ms / MS_PER_SECOND);

const isPause = (ms: number): boolean =>
  Number.isInteger(ms) && ms >= MIN_PAUSE_MS && ms <= MAX_PAUSE_MS;

/** The first thing that is wrong with a pacing, or null. */
export const findProblem = ({
  batchPause,
  batchSize,
  itemPause,
}: Pacing): PacingProblem | null => {
  const pauses: [PacingField, number][] = [
    ["itemFrom", itemPause.min],
    ["itemTo", itemPause.max],
    ["batchFrom", batchPause.min],
    ["batchTo", batchPause.max],
  ];
  const wrongPauses = pauses.filter(([, ms]) => !isPause(ms));
  if (wrongPauses.length > 0) {
    return {
      fields: wrongPauses.map(([field]) => field),
      text: `Pauses go from ${toSeconds(MIN_PAUSE_MS)} to ${toSeconds(MAX_PAUSE_MS)} seconds.`,
    };
  }
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > MAX_AMOUNT) {
    return {
      fields: ["batchSize"],
      text: `A batch has 1 to ${MAX_AMOUNT} items.`,
    };
  }
  if (itemPause.min > itemPause.max) {
    return {
      fields: ["itemFrom", "itemTo"],
      text: "The longest pause between items can't be shorter than the shortest.",
    };
  }
  if (batchPause.min > batchPause.max) {
    return {
      fields: ["batchFrom", "batchTo"],
      text: "The longest pause between batches can't be shorter than the shortest.",
    };
  }
  return batchPause.min < itemPause.max
    ? {
        fields: ["itemTo", "batchFrom"],
        text: "The pause between batches can't be shorter than the one between items.",
      }
    : null;
};

const isRange = (value: unknown): value is PauseRange =>
  typeof value === "object" &&
  value !== null &&
  "max" in value &&
  "min" in value &&
  typeof value.max === "number" &&
  typeof value.min === "number";

/** Checks a pacing that came from outside. */
export const isPacing = (value: unknown): value is Pacing => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { batchPause, batchSize, itemPause } = value as Record<string, unknown>;
  return (
    isRange(batchPause) &&
    isRange(itemPause) &&
    typeof batchSize === "number" &&
    findProblem({ batchPause, batchSize, itemPause }) === null
  );
};

export const toFields = ({
  batchPause,
  batchSize,
  itemPause,
}: Pacing): PacingFields => ({
  batchFrom: toSeconds(batchPause.min),
  batchSize: String(batchSize),
  batchTo: toSeconds(batchPause.max),
  itemFrom: toSeconds(itemPause.min),
  itemTo: toSeconds(itemPause.max),
});

const toNumber = (text: string): number =>
  text.trim() === "" ? Number.NaN : Number(text);

const toMs = (text: string): number =>
  Math.round(toNumber(text) * MS_PER_SECOND);

/** What was typed, right or wrong: check it with `findProblem`. */
export const fromFields = (fields: PacingFields): Pacing => ({
  batchPause: { max: toMs(fields.batchTo), min: toMs(fields.batchFrom) },
  batchSize: toNumber(fields.batchSize),
  itemPause: { max: toMs(fields.itemTo), min: toMs(fields.itemFrom) },
});

const rangeText = ({ max, min }: PauseRange): string =>
  min === max ? `${toSeconds(min)} s` : `${toSeconds(min)}–${toSeconds(max)} s`;

/** "1.2–2.7 s between items, 15–30 s after every 10" */
export const describePacing = ({
  batchPause,
  batchSize,
  itemPause,
}: Pacing): string =>
  batchSize === 1
    ? `${rangeText(batchPause)} after every item`
    : `${rangeText(itemPause)} between items, ${rangeText(batchPause)} after every ${formatNumber(batchSize)}`;

/** How long to wait after so many items. `random` is from 0 up to 1. */
export const delayAfter = (
  bought: number,
  { batchPause, batchSize, itemPause }: Pacing,
  random: number
): number => {
  const { max, min } = bought % batchSize === 0 ? batchPause : itemPause;
  return Math.floor(random * (max - min) + min);
};

const middleOf = ({ max, min }: PauseRange): number => (min + max) / 2;

/** About how long an order takes, in milliseconds, without the time the game needs to answer. */
export const estimateDuration = (
  amount: number,
  { batchPause, batchSize, itemPause }: Pacing
): number => {
  const pauses = Math.max(0, amount - 1);
  const batchPauses = Math.floor(pauses / batchSize);
  return (
    batchPauses * middleOf(batchPause) +
    (pauses - batchPauses) * middleOf(itemPause)
  );
};

/** Whether an order would take more than about an hour. */
export const isTooLong = (amount: number, pacing: Pacing): boolean =>
  estimateDuration(amount, pacing) > MAX_DURATION_MS;

/** With more, the lines would run into each other on a narrow panel. */
const MAX_BATCH_MARKS = 50;

/** After how many items each batch ends, without the end of the order. Empty with too many. */
export const batchEnds = (amount: number, batchSize: number): number[] => {
  const count = Math.max(0, Math.ceil(amount / batchSize) - 1);
  return count > MAX_BATCH_MARKS
    ? []
    : Array.from({ length: count }, (_, index) => (index + 1) * batchSize);
};
