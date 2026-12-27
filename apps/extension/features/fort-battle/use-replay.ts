import { useEffect, useMemo, useState } from "react";

import { battleAt, movesAt } from "./replay.ts";
import type { BattleReplay, BattleRound, Move } from "./replay.ts";
import { NO_SCORES, fightersOf, scoresOf } from "./roles.ts";
import type { ScoredPlayer } from "./roles.ts";
import { nearestIndex } from "./timeline.ts";

/** How long each round is shown while playing. */
const ROUND_MS = 1000;

/** Which recorded round is shown. */
export interface ReplayPosition {
  battle: BattleRound;
  /** The round's place in the recording. */
  index: number;
  isFirst: boolean;
  isLatest: boolean;
  isPlaying: boolean;
  moves: readonly Move[];
  /** Those of the round. Their scores are about all recorded rounds, and the same in each. */
  players: readonly ScoredPlayer[];
  /** Shows the closest recorded round and stops there. The latest one goes on to each new round. */
  showRound: (round: number) => void;
  /** Goes to the recorded round before or after. */
  step: (by: -1 | 1) => void;
  /** Plays from the round shown, or from the start when that is the last one. */
  togglePlaying: () => void;
}

export const useReplay = (
  replay: BattleReplay,
  /** `null` for the latest round. */
  startRound: number | null = null
): ReplayPosition => {
  /**
   * The round's number, because its place changes when rounds are added in between. `null` follows
   * the latest round, while the battle goes on.
   */
  const [picked, setPicked] = useState(startRound);
  const [isPlaying, setIsPlaying] = useState(false);
  const { rounds } = replay;
  const lastIndex = rounds.length - 1;
  const index = picked === null ? lastIndex : nearestIndex(replay, picked);
  /** `null` once there is nothing after it. */
  const following = index + 1 < lastIndex ? rounds[index + 1]?.round : null;

  const goTo = (next: number): void => {
    setPicked(next >= lastIndex ? null : (rounds[next]?.round ?? null));
  };

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const timer = setTimeout(() => {
      setPicked(following ?? null);
      setIsPlaying(typeof following === "number");
    }, ROUND_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [following, isPlaying]);

  const battle = useMemo(() => battleAt(replay, index), [index, replay]);
  const moves = useMemo(() => movesAt(replay, index), [index, replay]);

  const scores = useMemo(() => scoresOf(fightersOf(replay)), [replay]);
  const players = useMemo(
    () =>
      battle.players.map((player) => ({
        ...player,
        ...(scores.get(player.id) ?? NO_SCORES),
      })),
    [battle, scores]
  );

  return {
    battle,
    index,
    isFirst: index === 0,
    isLatest: index === lastIndex,
    isPlaying,
    moves,
    players,
    showRound: (round) => {
      setIsPlaying(false);
      goTo(nearestIndex(replay, round));
    },
    step: (by) => {
      setIsPlaying(false);
      goTo(Math.max(0, index + by));
    },
    togglePlaying: () => {
      if (!isPlaying && index === lastIndex) {
        goTo(0);
      }
      setIsPlaying(!isPlaying);
    },
  };
};
