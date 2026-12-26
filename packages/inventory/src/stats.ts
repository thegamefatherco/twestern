import {
  ATTRIBUTE_SKILLS,
  ATTRIBUTES,
  PERCENT_BONUSES,
  SKILLS,
} from "./catalog.ts";
import type { Attribute, BonusKey } from "./catalog.ts";

/**
 * What an outfit adds up to. Unlike the game's bonuses there are no attributes here, only the
 * skills they raise, and percentages count as 5 for 5%.
 */
export const STATS = [
  ...SKILLS,
  ...PERCENT_BONUSES,
  "work",
  "fortOffense",
  "fortDefense",
  "fortDamage",
  "fortResistance",
  /** The average damage of the weapon for fort battles. */
  "fortWeapon",
  /** The average damage of the weapon for duels. */
  "duelWeapon",
] as const;

export type Stat = (typeof STATS)[number];

/** A value for each stat, in the order of `STATS`. The search adds up millions of them. */
export type StatVector = number[];

const STAT_INDEX = new Map<string, number>(
  STATS.map((stat, index) => [stat, index])
);

export const indexOfStat = (stat: Stat): number => STAT_INDEX.get(stat) ?? 0;

export const emptyStats = (): StatVector => STATS.map(() => 0);

export const statOf = (stats: StatVector, stat: Stat): number =>
  stats[indexOfStat(stat)] ?? 0;

export const addStat = (stats: StatVector, stat: Stat, value: number): void => {
  const index = indexOfStat(stat);
  stats[index] = (stats[index] ?? 0) + value;
};

export const addStats = (stats: StatVector, added: StatVector): void => {
  for (const [index, value] of added.entries()) {
    stats[index] = (stats[index] ?? 0) + value;
  }
};

const PERCENT = 100;
const SECTOR = "Sector";

const isAttribute = (key: BonusKey): key is Attribute =>
  (ATTRIBUTES as readonly string[]).includes(key);

const isPercent = (key: BonusKey): key is (typeof PERCENT_BONUSES)[number] =>
  (PERCENT_BONUSES as readonly string[]).includes(key);

/** Adds one of the game's bonuses to the stats it raises. Weapon damage isn't one: see bonus.ts. */
export const addBonus = (
  stats: StatVector,
  key: Exclude<BonusKey, "damage">,
  value: number
): void => {
  if (isAttribute(key)) {
    for (const skill of ATTRIBUTE_SKILLS[key]) {
      addStat(stats, skill, value);
    }
    return;
  }
  if (isPercent(key)) {
    addStat(stats, key, value * PERCENT);
    return;
  }
  switch (key) {
    case "fortDamageSector":
    case "fortDefenseSector":
    case "fortOffenseSector":
    case "fortResistanceSector": {
      addStat(stats, key.slice(0, -SECTOR.length) as Stat, value);
      return;
    }
    default: {
      addStat(stats, key, value);
    }
  }
};
