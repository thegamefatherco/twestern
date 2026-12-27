/** One player through a whole battle: where they went, and everything that happened to them. */
import { battleAt, movesAt } from "./replay.ts";
import type { BattleReplay } from "./replay.ts";
import { actionsAbout, actionsOf } from "./round-actions.ts";
import type { RoundAction } from "./round-actions.ts";

/** What a player did in a round, and the shots at them. */
export interface TrackedRound {
  actions: RoundAction[];
  round: number;
}

/** What the map and the list show about the tracked player. */
export interface PlayerTrack {
  /** Their whole battle, the oldest round first. */
  log: readonly TrackedRound[];
  /** The round that is shown. */
  round: number;
  showRound: (round: number) => void;
  /** Where they went until the round that is shown. */
  trail: readonly (readonly number[])[];
}

/**
 * The cells a player went through up to a recorded round, by its place in `rounds`. A new run
 * starts after missing rounds: nobody knows which way they went in between.
 */
export const trailOf = (
  { fighters, rounds }: Pick<BattleReplay, "fighters" | "rounds">,
  playerId: number,
  index: number
): number[][] => {
  const place = fighters.findIndex(({ id }) => id === playerId);
  const runs: number[][] = [];
  let before: number | undefined;
  for (const { round, states } of rounds.slice(0, index + 1)) {
    const [cell, health = 0] = states[place] ?? [];
    if (cell === undefined) {
      continue;
    }
    const run = runs.at(-1);
    if (run === undefined || before === undefined || before + 1 !== round) {
      runs.push([cell]);
    } else if (run.at(-1) !== cell) {
      run.push(cell);
    }
    before = round;
    // Where they fell is the last cell.
    if (health <= 0) {
      break;
    }
  }
  return runs;
};

/** The rounds in which something is known to have happened to a player, the oldest first. */
export const trackLog = (
  replay: BattleReplay,
  playerId: number
): TrackedRound[] =>
  replay.rounds.flatMap(({ round }, index) => {
    const actions = actionsAbout(
      actionsOf(battleAt(replay, index), movesAt(replay, index)),
      playerId
    );
    return actions.length === 0 ? [] : [{ actions, round }];
  });
