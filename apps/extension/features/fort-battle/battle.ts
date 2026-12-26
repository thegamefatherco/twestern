/**
 * What the background and the panel both know about a fort battle. No zod here: the panel only
 * shows what was already checked, so it shouldn't have to load it.
 */

export const BATTLE_SIDES = ["attack", "defense"] as const;

export type BattleSide = (typeof BATTLE_SIDES)[number];

export const BATTLE_OUTCOMES = [
  "ATTACKER_WIPED",
  "DEFENDER_WIPED",
  "FINALROUND",
  "FLAGLOST",
] as const;

export type BattleOutcome = (typeof BATTLE_OUTCOMES)[number];

const CLASS_NAMES: Readonly<Record<string, string>> = {
  "-1": "greenhorn",
  0: "adventurer",
  1: "duelist",
  2: "worker",
  3: "soldier",
};
const UNKNOWN_CLASS = "unknown";

/** The game's key for a class, from its number in battles. */
export const classNameOf = (classNumber: number): string =>
  CLASS_NAMES[String(classNumber)] ?? UNKNOWN_CLASS;

/** A place on the game's map. */
export interface MapPoint {
  x: number;
  y: number;
}

/** The grid a battle is fought on. */
export interface FortMap {
  /** The sector of each cell, row by row. */
  cells: string[];
  height: number;
  /** The game's short name of each sector, such as "N1". Some have none. */
  labels: Record<string, string>;
  width: number;
}

/** One player who joined a battle that hasn't started. */
export interface WaitingPlayer {
  /** The cell the player starts on, as in `FortMap.cells`; `null` until picked. */
  cell: number | null;
  characterClass: string;
  coords: MapPoint;
  damage: { max: number; min: number };
  health: number;
  id: number;
  level: number;
  maxHealth: number;
  name: string;
  /** From -2, traitor, to 5, general. */
  rank: number;
  town: string | null;
}

/** The most players each side takes. */
export type PlayerLimits = Record<BattleSide, number>;

/** One player in a battle that is over. */
export interface ResultPlayer {
  damageDealt: number;
  damageTaken: number;
  dodges: number;
  endHealth: number;
  hits: number;
  id: number;
  misses: number;
  name: string;
  roundsOnline: number;
  side: BattleSide;
  startHealth: number;
  town: string | null;
}

export interface BattleResults {
  /** `null` when the game doesn't say. */
  outcome: BattleOutcome | null;
  players: ResultPlayer[];
}

/** The players of each side, attackers first. */
export const playersBySide = <T extends { side: BattleSide }>(
  players: readonly T[]
): { players: T[]; side: BattleSide }[] =>
  BATTLE_SIDES.map((side) => ({
    players: players.filter((player) => player.side === side),
    side,
  }));

/** How far a player is from the fort, in the game's own three steps. */
export type FortDistance = "at" | "near" | "away";

/** Whoever is farther away than this on either axis isn't near the fort, as the game sees it. */
const NEAR_DISTANCE = 500;

/** The same steps as in the game's list of recruits. */
export const distanceTo = (
  fort: MapPoint,
  { coords }: Pick<WaitingPlayer, "coords">
): FortDistance => {
  const distance = Math.max(
    Math.abs(fort.x - coords.x),
    Math.abs(fort.y - coords.y)
  );
  if (distance === 0) {
    return "at";
  }
  return distance <= NEAR_DISTANCE ? "near" : "away";
};
