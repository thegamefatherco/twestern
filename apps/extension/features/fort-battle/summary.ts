import { distanceTo } from "./battle.ts";
import type { MapPoint, WaitingPlayer } from "./battle.ts";
import type { LivePlayer } from "./messages.ts";
import type { BattleRound } from "./replay.ts";

/** Below this share of their health, a player is worth a warning. */
const LOW_HEALTH_SHARE = 0.5;

interface Fighter {
  characterClass: string;
  health: number;
  level: number;
  maxHealth: number;
}

export interface ClassShare {
  characterClass: string;
  count: number;
  health: number;
}

export interface SideSummary {
  /** Rounded; 0 without players. */
  averageLevel: number;
  /** The most common first. */
  classes: ClassShare[];
  count: number;
  health: number;
  maxHealth: number;
}

export const sumOf = <T>(
  items: readonly T[],
  value: (item: T) => number
): number => {
  let sum = 0;
  for (const item of items) {
    sum += value(item);
  }
  return sum;
};

const shareByClass = (players: readonly Fighter[]): ClassShare[] =>
  [...Map.groupBy(players, (player) => player.characterClass)]
    .map(([characterClass, members]) => ({
      characterClass,
      count: members.length,
      health: sumOf(members, (player) => player.health),
    }))
    .toSorted(
      (a, b) =>
        b.count - a.count || a.characterClass.localeCompare(b.characterClass)
    );

/** Adds up a group of players. */
export const summarize = (players: readonly Fighter[]): SideSummary => ({
  averageLevel:
    players.length === 0
      ? 0
      : Math.round(sumOf(players, (player) => player.level) / players.length),
  classes: shareByClass(players),
  count: players.length,
  health: sumOf(players, (player) => player.health),
  maxHealth: sumOf(players, (player) => player.maxHealth),
});

/** Whether a player is still in the battle. */
export const isStanding = ({ health }: Pick<Fighter, "health">): boolean =>
  health > 0;

/** What is wrong with one player, shown next to their name. */
export type PlayerWarning = "away" | "low-health";

const isLowHealth = ({
  health,
  maxHealth,
}: Pick<Fighter, "health" | "maxHealth">): boolean =>
  health < maxHealth * LOW_HEALTH_SHARE;

/** Why a player isn't ready for a battle that hasn't started. */
export const waitingPlayerWarnings = (
  player: WaitingPlayer,
  fort: MapPoint
): PlayerWarning[] => [
  ...(distanceTo(fort, player) === "at" ? [] : ["away" as const]),
  ...(isLowHealth(player) ? ["low-health" as const] : []),
];

/** Whether a player is about to pass out. Those who did are out of the battle. */
export const livePlayerWarnings = (player: LivePlayer): PlayerWarning[] =>
  player.health > 0 && isLowHealth(player) ? ["low-health"] : [];

/** A reason to act, with the names of the players it is about. */
export interface BattleWarning {
  id: PlayerWarning | "no-position" | "offline";
  names: string[];
}

const toWarning = (
  id: BattleWarning["id"],
  players: readonly { name: string }[]
): BattleWarning[] =>
  players.length === 0 ? [] : [{ id, names: players.map(({ name }) => name) }];

/** Who isn't ready for a battle that hasn't started. */
export const waitingWarnings = (
  players: readonly WaitingPlayer[],
  fort: MapPoint
): BattleWarning[] => [
  ...toWarning(
    "away",
    players.filter((player) =>
      waitingPlayerWarnings(player, fort).includes("away")
    )
  ),
  ...toWarning(
    "low-health",
    players.filter((player) =>
      waitingPlayerWarnings(player, fort).includes("low-health")
    )
  ),
  ...toWarning(
    "no-position",
    players.filter(({ cell }) => cell === null)
  ),
];

/** Who is still standing on the player's own side, but offline. Spectators have no side. */
export const liveWarnings = ({
  ownSide,
  players,
}: Pick<BattleRound, "ownSide" | "players">): BattleWarning[] =>
  toWarning(
    "offline",
    players.filter(
      ({ health, isOnline, side }) =>
        side === ownSide && health > 0 && !isOnline
    )
  );
