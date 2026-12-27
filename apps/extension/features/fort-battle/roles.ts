/** Who stands out in a battle, and how: by the damage they dealt, or by what they took. */
import type { LivePlayer } from "./messages.ts";
import type { BattleReplay } from "./replay.ts";

/** What a player stands out as, in the order the filter lists them. */
export const PLAYER_ROLES = ["tank", "damage", "both"] as const;

export type PlayerRole = (typeof PLAYER_ROLES)[number];

/** How a player did next to everyone else in the battle, on both sides. */
export interface PlayerScores {
  /** From 0 to 100: 75 is better than three quarters of the players. */
  damageScore: number;
  /** `null` for whoever doesn't stand out. */
  role: PlayerRole | null;
  /** From 0 to 100, like the damage. */
  tankScore: number;
}

/** A player after a round, with how they did in the whole battle. */
export type ScoredPlayer = LivePlayer & PlayerScores;

/** What the scores are made from. */
export interface ScoredFighter {
  damageDealt: number;
  damageTaken: number;
  id: number;
  maxHealth: number;
}

/** The top third earns a label. */
const MIN_RANK = 2 / 3;
const PERCENT = 100;

/** For players the scores don't know. */
export const NO_SCORES: PlayerScores = {
  damageScore: 0,
  role: null,
  tankScore: 0,
};

/** The share of the others with a lower value, from 0 to 1. Equal values share the middle rank. */
export const rankOf = (values: readonly number[], value: number): number => {
  if (values.length < 2) {
    return 0;
  }
  const lower = values.filter((other) => other < value).length;
  const equal = values.filter((other) => other === value).length;
  return (lower + (equal - 1) / 2) / (values.length - 1);
};

const roleOf = (
  isTank: boolean,
  isDamageDealer: boolean
): PlayerRole | null => {
  if (isTank && isDamageDealer) {
    return "both";
  }
  if (isTank) {
    return "tank";
  }
  return isDamageDealer ? "damage" : null;
};

/**
 * Ranks everyone in a battle. A tank has much health and also lost much of it: health alone only
 * says how someone is built. The game hides the other side's resistance, so that can't count.
 */
export const scoresOf = (
  fighters: readonly ScoredFighter[]
): Map<number, PlayerScores> => {
  const dealt = fighters.map(({ damageDealt }) => damageDealt);
  const taken = fighters.map(({ damageTaken }) => damageTaken);
  const health = fighters.map(({ maxHealth }) => maxHealth);
  return new Map(
    fighters.map(({ damageDealt, damageTaken, id, maxHealth }) => {
      const damageRank = rankOf(dealt, damageDealt);
      const tankRank =
        (rankOf(health, maxHealth) + rankOf(taken, damageTaken)) / 2;
      return [
        id,
        {
          damageScore: Math.round(damageRank * PERCENT),
          role: roleOf(
            damageTaken > 0 && tankRank >= MIN_RANK,
            damageDealt > 0 && damageRank >= MIN_RANK
          ),
          tankScore: Math.round(tankRank * PERCENT),
        },
      ];
    })
  );
};

/**
 * Everyone as of the last recorded round. The damage they took is the health they lost, not the
 * sum of the shots at them: those are missing for rounds that weren't recorded.
 */
export const fightersOf = ({
  fighters,
  firstRound = 0,
  rounds,
}: Pick<
  BattleReplay,
  "fighters" | "firstRound" | "rounds"
>): ScoredFighter[] => {
  const [opening] = rounds;
  const hasStart = opening.round <= firstRound;
  return fighters.map(({ id, maxHealth }, place) => {
    const last = rounds.findLast(({ states }) => states[place])?.states[place];
    const [, health = maxHealth, damageDealt = 0] = last ?? [];
    // Without the start, nobody knows who came with less than all of their health.
    const startHealth =
      (hasStart ? opening.states[place]?.[1] : undefined) ?? maxHealth;
    return {
      damageDealt,
      damageTaken: Math.max(0, startHealth - health),
      id,
      maxHealth,
    };
  });
};
