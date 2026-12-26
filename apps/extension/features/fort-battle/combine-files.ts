import type { FortMap } from "./battle.ts";
import { combineReplays, compareBattles, hasShots } from "./combine-replays.ts";
import type { BattleComparison } from "./combine-replays.ts";
import type { BattleReplay } from "./replay.ts";
import { gapsText } from "./timeline.ts";

/** A battle with where it was fought, from the disk or a file. */
export interface RecordedBattle {
  map: FortMap | null;
  replay: BattleReplay;
  /** The host of the battle's world. */
  server: string;
}

/** What a file has, with the file's name to talk about it. */
export interface NamedBattle {
  battle: RecordedBattle;
  name: string;
}

/** Adds the rounds of files to a battle, and says why any of the files were left out. */
export const combineFiles = <T extends RecordedBattle>(
  battle: T,
  files: readonly NamedBattle[]
): { battle: T; problems: string[] } => {
  let { map, replay } = battle;
  const compare = ({ battle: other }: NamedBattle): BattleComparison =>
    battle.server === other.server
      ? compareBattles(replay, other.replay)
      : "different";
  let waiting = files;
  let isDone = false;
  // One file can show that another one fits, so each addition gives the others another chance.
  while (!isDone) {
    const left: NamedBattle[] = [];
    for (const file of waiting) {
      if (compare(file) === "same") {
        map ??= file.battle.map;
        replay = combineReplays(file.battle.replay, replay);
      } else {
        left.push(file);
      }
    }
    isDone = left.length === waiting.length;
    waiting = left;
  }
  return {
    battle: { ...battle, map, replay },
    problems: waiting.map((file) =>
      compare(file) === "unknown"
        ? `${file.name}: can't tell whether this is the same battle. Add a file with rounds of both first.`
        : `${file.name}: this is another battle.`
    ),
  };
};

const countOf = (count: number, one: string): string =>
  `${count} ${count === 1 ? one : `${one}s`}`;

const countLeadership = ({ rounds }: BattleReplay): number => {
  let count = 0;
  for (const { states } of rounds) {
    for (const state of states) {
      count += state !== null && state[7] !== null ? 1 : 0;
    }
  }
  return count;
};

/** What was added to a battle and what it still lacks, in words. */
export const addedText = (
  before: BattleReplay,
  after: BattleReplay,
  /** Whether more rounds are coming in. */
  isLive: boolean
): string => {
  const roundCount = after.rounds.length - before.rounds.length;
  const known = new Map(before.rounds.map((round) => [round.round, round]));
  const shotCount = after.rounds.filter((round) => {
    const earlier = known.get(round.round);
    return earlier !== undefined && !hasShots(earlier) && hasShots(round);
  }).length;
  const added = [
    ...(roundCount > 0 ? [countOf(roundCount, "round")] : []),
    ...(shotCount > 0 ? [`the shots of ${countOf(shotCount, "round")}`] : []),
    ...(roundCount === 0 && countLeadership(after) > countLeadership(before)
      ? ["the leadership of more players"]
      : []),
  ];
  const gaps = gapsText(after, isLive);
  return [
    added.length === 0
      ? "There was nothing new in it."
      : `Added ${added.join(" and ")}.`,
    gaps === "" ? "No rounds are missing." : gaps,
  ].join(" ");
};
