import { hasShots } from "./combine-replays.ts";
import type { BattleReplay } from "./replay.ts";

/**
 * What a recording has of a round: everything, only how it left the players, or nothing.
 */
export type RoundCoverage = "complete" | "missing" | "no-shots";

/** Rounds in a row with the same coverage. */
export interface TimelineSpan {
  coverage: RoundCoverage;
  first: number;
  last: number;
}

/** Every round from the start to the last one that was recorded. */
export const timelineOf = ({
  firstRound = 0,
  rounds,
}: Pick<BattleReplay, "firstRound" | "rounds">): TimelineSpan[] => {
  const spans: TimelineSpan[] = [];
  const add = (coverage: RoundCoverage, first: number, last: number): void => {
    const previous = spans.at(-1);
    if (previous?.coverage === coverage) {
      previous.last = last;
    } else {
      spans.push({ coverage, first, last });
    }
  };
  let next = firstRound;
  for (const round of rounds) {
    if (round.round > next) {
      add("missing", next, round.round - 1);
    }
    add(hasShots(round) ? "complete" : "no-shots", round.round, round.round);
    next = round.round + 1;
  }
  return spans;
};

/** How many rounds have a coverage. */
export const countRounds = (
  spans: readonly TimelineSpan[],
  coverage: RoundCoverage
): number => {
  let count = 0;
  for (const span of spans) {
    if (span.coverage === coverage) {
      count += span.last - span.first + 1;
    }
  }
  return count;
};

/** "round 4" or "rounds 1–3, 7"; empty for none. */
const roundsText = (
  spans: readonly TimelineSpan[],
  coverage: RoundCoverage
): string => {
  const ranges = spans
    .filter((span) => span.coverage === coverage)
    .map(({ first, last }) =>
      first === last ? `${first}` : `${first}–${last}`
    );
  if (ranges.length === 0) {
    return "";
  }
  const isOne = countRounds(spans, coverage) === 1;
  return `${isOne ? "round" : "rounds"} ${ranges.join(", ")}`;
};

/** What a recording lacks, in words; empty when it has everything. */
export const gapsText = (
  replay: Pick<BattleReplay, "firstRound" | "isFinished" | "rounds">,
  /** Whether more rounds are coming in. */
  isLive: boolean
): string => {
  const spans = timelineOf(replay);
  const missing = roundsText(spans, "missing");
  const withoutShots = roundsText(spans, "no-shots");
  return [
    ...(missing === "" ? [] : [`Missing: ${missing}.`]),
    ...(withoutShots === "" ? [] : [`No shots in ${withoutShots}.`]),
    ...(isLive || replay.isFinished === true
      ? []
      : ["The end may be missing."]),
  ].join(" ");
};

/** The place in `rounds` closest to a round that may be missing; the earlier of two. */
export const nearestIndex = (
  { rounds }: Pick<BattleReplay, "rounds">,
  round: number
): number => {
  let nearest = 0;
  for (const [index, entry] of rounds.entries()) {
    const distance = Math.abs(entry.round - round);
    if (distance < Math.abs((rounds[nearest]?.round ?? 0) - round)) {
      nearest = index;
    }
  }
  return nearest;
};
