import type { LivePlayer } from "./messages.ts";
import type { BattleRound } from "./replay.ts";
import { LIVE_PLAYER } from "./sample.ts";
import type { Shot } from "./shot-stats.ts";

/** A made-up battle for the tests, as someone sees it who has watched from the start. */

const ROUND_MS = 60_000;
const PLAYERS = 6;
const START_HEALTH = 1000;
export const LAST_ROUND = 8;

/** When a round of the battle ended. */
export const timeOfRound = (round: number): number => round * ROUND_MS;

/** Everyone shoots someone on the other side in every round; every third shot misses. */
const shotsOf = (round: number): Shot[] =>
  Array.from({ length: PLAYERS }, (_, index) => ({
    damage: (index + round) % 3 === 0 ? null : 10 + index + round,
    shooterId: index + 1,
    targetId: ((index + 1) % PLAYERS) + 1,
  }));

const withShots = (
  player: LivePlayer,
  shots: readonly Shot[],
  round: number
): LivePlayer => {
  const next = { ...player, cell: player.cell + (round % 2) };
  for (const { damage, shooterId, targetId } of shots) {
    if (targetId === player.id) {
      next.health -= damage ?? 0;
    }
    if (shooterId !== player.id) {
      continue;
    }
    if (damage === null) {
      next.misses += 1;
    } else {
      next.biggestHit = Math.max(next.biggestHit ?? 0, damage);
      next.damageDealt += damage;
      next.hits += 1;
      next.lastHit = damage;
    }
  }
  return next;
};

/** The rounds from 0 on. Odd ids attack; the leadership is known for everyone. */
export const sampleRounds = (): BattleRound[] => {
  let players = Array.from({ length: PLAYERS }, (_, index): LivePlayer => ({
    ...LIVE_PLAYER,
    cell: index * PLAYERS,
    health: START_HEALTH,
    id: index + 1,
    leadership: index + 1,
    name: `Player ${index + 1}`,
    side: index % 2 === 0 ? "attack" : "defense",
  }));
  return Array.from({ length: LAST_ROUND + 1 }, (_, round) => {
    const shots = round === 0 ? [] : shotsOf(round);
    if (round > 0) {
      players = players.map((player) => withShots(player, shots, round));
    }
    return {
      countedFromRound: 1,
      flagRounds: 0,
      fortId: 12,
      maxFlagRounds: 5,
      ownSide: "attack",
      players,
      round,
      shots,
    };
  });
};
