import { useEffect, useMemo, useState } from "react";

import { battleAt, movesAt } from "./replay.ts";
import type { BattleReplay, BattleRound, Move } from "./replay.ts";

/** How long each round is shown while playing. */
const ROUND_MS = 1000;

/** Which recorded round is shown. */
export interface ReplayPosition {
  battle: BattleRound;
  /** The round's place in the recording. */
  index: number;
  isLatest: boolean;
  isPlaying: boolean;
  lastIndex: number;
  moves: readonly Move[];
  /** Shows a round and stops there. The latest one goes on to each new round. */
  show: (index: number) => void;
  /** Plays from the round shown, or from the start when that is the last one. */
  togglePlaying: () => void;
}

export const useReplay = (
  replay: BattleReplay,
  /** `null` for the latest round. */
  startIndex: number | null = null
): ReplayPosition => {
  /** `null` follows the latest round, while the battle goes on. */
  const [picked, setPicked] = useState(startIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const lastIndex = replay.rounds.length - 1;
  const index = Math.min(picked ?? lastIndex, lastIndex);

  const goTo = (next: number): void => {
    setPicked(next >= lastIndex ? null : Math.max(0, next));
  };

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const timer = setTimeout(() => {
      const next = index + 1;
      setPicked(next >= lastIndex ? null : next);
      setIsPlaying(next < lastIndex);
    }, ROUND_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [index, isPlaying, lastIndex]);

  const battle = useMemo(() => battleAt(replay, index), [index, replay]);
  const moves = useMemo(() => movesAt(replay, index), [index, replay]);

  return {
    battle,
    index,
    isLatest: index === lastIndex,
    isPlaying,
    lastIndex,
    moves,
    show: (next) => {
      setIsPlaying(false);
      goTo(next);
    },
    togglePlaying: () => {
      if (!isPlaying && index === lastIndex) {
        goTo(0);
      }
      setIsPlaying(!isPlaying);
    },
  };
};
