import type { BattleSide, FortMap } from "./battle.ts";
import {
  MAX_BATTLE_MS,
  alignRounds,
  combineReplays,
  hasSameFighters,
} from "./combine-replays.ts";
import { toReplay } from "./replay.ts";
import type { BattleReplay, BattleRound } from "./replay.ts";
import { countRounds, timelineOf } from "./timeline.ts";

/** A battle on the user's disk. */
export interface SavedBattle {
  id: string;
  /** `null` until the game has sent it. */
  map: FortMap | null;
  replay: BattleReplay;
  /** The host of the battle's world. */
  server: string;
}

/** What a list shows of a saved battle, without loading all of it. */
export interface BattleSummary {
  fortId: number;
  id: string;
  isFinished: boolean;
  /** Real time, in milliseconds, like `startedAt`. */
  lastAt: number;
  lastRound: number;
  missingRounds: number;
  playerCounts: Record<BattleSide, number>;
  roundsWithoutShots: number;
  server: string;
  startedAt: number;
}

/** Saved battles always have times: only the first files players saved had none. */
export const summaryOf = ({
  id,
  replay,
  server,
}: SavedBattle): BattleSummary => {
  const [first] = replay.rounds;
  const last = replay.rounds.at(-1) ?? first;
  const spans = timelineOf(replay);
  const countSide = (side: BattleSide): number =>
    replay.fighters.filter((fighter) => fighter.side === side).length;
  return {
    fortId: replay.fortId,
    id,
    isFinished: replay.isFinished === true,
    lastAt: last.at ?? 0,
    lastRound: last.round,
    missingRounds: countRounds(spans, "missing"),
    playerCounts: {
      attack: countSide("attack"),
      defense: countSide("defense"),
    },
    roundsWithoutShots: countRounds(spans, "no-shots"),
    server,
    startedAt: first.at ?? last.at ?? 0,
  };
};

/** A round as it came in from the game. */
export interface IncomingRound {
  at: number;
  battle: BattleRound;
  map: FortMap | null;
  server: string;
}

/**
 * Whether a round can belong to a saved battle, going by the summary alone. The players have to
 * be compared too. A battle that is over only takes news about its last round.
 */
export const mayContinue = (
  summary: BattleSummary,
  { at, battle, server }: IncomingRound
): boolean =>
  summary.server === server &&
  summary.fortId === battle.fortId &&
  at - summary.lastAt <= MAX_BATTLE_MS &&
  (summary.isFinished
    ? battle.round === summary.lastRound
    : battle.round >= summary.lastRound);

/** The saved battle with a round added; `null` when the round is from another battle. */
export const continueBattle = (
  saved: SavedBattle,
  { at, battle, map }: IncomingRound
): SavedBattle | null => {
  const round = toReplay(battle, at);
  return hasSameFighters(saved.replay, round)
    ? {
        ...saved,
        map: map ?? saved.map,
        replay: combineReplays(saved.replay, round),
      }
    : null;
};

/**
 * Whether a saved battle can be a past one that ended at `endedAt`, going by the summary alone. The
 * players have to be compared too.
 */
export const mayBePast = (
  summary: BattleSummary,
  { replay, server }: SavedBattle,
  endedAt: number
): boolean =>
  summary.server === server &&
  summary.fortId === replay.fortId &&
  Math.abs(endedAt - summary.lastAt) <= MAX_BATTLE_MS;

/**
 * The saved battle with all that the game's log has and the recording lacks; `null` when they are
 * different battles. What only a recording knows, such as the leadership, stays.
 */
export const fillBattle = (
  saved: SavedBattle,
  past: SavedBattle
): SavedBattle | null => {
  const aligned = alignRounds(past.replay, saved.replay);
  return aligned === null
    ? null
    : {
        ...saved,
        map: saved.map ?? past.map,
        replay: combineReplays(aligned, saved.replay),
      };
};

/** A new battle to save, from the first round of it that came in. */
export const startBattle = (
  id: string,
  { at, battle, map, server }: IncomingRound
): SavedBattle => ({ id, map, replay: toReplay(battle, at), server });
