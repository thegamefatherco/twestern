import type {
  Bonus,
  BonusKey,
  CatalogItem,
  CatalogSet,
  Rounding,
} from "./catalog.ts";
import { addBonus, addStat, emptyStats } from "./stats.ts";
import type { StatVector } from "./stats.ts";

/** Each upgrade level adds a tenth. */
const UPGRADE_STEPS = 10;
const THOUSANDTHS = 1000;
const TEN_THOUSANDTHS = 10_000;
const HUNDREDTHS = 100;

/** What upgrades add to a value: the game's `ItemManager.calculateItemLevelBonus`. */
export const upgradeBonus = (value: number, upgrade: number): number => {
  if (upgrade === 0 || value === 0) {
    return 0;
  }
  return value < 1
    ? Math.round(Math.max(1, value * THOUSANDTHS * upgrade)) / TEN_THOUSANDTHS
    : Math.round(Math.max(1, (value * upgrade) / UPGRADE_STEPS));
};

const roundBy = (value: number, rounding: Rounding): number => {
  switch (rounding) {
    case "ceil": {
      return Math.ceil(value);
    }
    case "floatceil": {
      return Math.ceil(HUNDREDTHS * value) / HUNDREDTHS;
    }
    case "floor": {
      return Math.floor(value);
    }
    case "round": {
      return Math.round(value);
    }
    default: {
      const unhandled: never = rounding;
      throw new Error(`Unhandled rounding: ${JSON.stringify(unhandled)}`);
    }
  }
};

/** A bonus at a level, as in the game's `BonusExtractor`: rounded before and after the upgrade. */
export const bonusValue = (
  [key, value, rounding]: Bonus,
  level: number,
  upgrade: number
): number => {
  const base =
    rounding === undefined ? value : roundBy(value * level, rounding);
  const upgraded =
    base +
    (key === "speed"
      ? Math.round(((base * upgrade) / UPGRADE_STEPS) * HUNDREDTHS) / HUNDREDTHS
      : upgradeBonus(base, upgrade));
  return rounding === undefined ? upgraded : roundBy(upgraded, rounding);
};

/** The average damage of a weapon, with its bonus for each level. */
const averageDamage = (
  { bonuses, damage }: CatalogItem,
  level: number,
  upgrade: number
): number => {
  if (damage === undefined) {
    return 0;
  }
  let total =
    (damage.min +
      upgradeBonus(damage.min, upgrade) +
      damage.max +
      upgradeBonus(damage.max, upgrade)) /
    2;
  for (const [key, value] of bonuses) {
    if (key === "damage") {
      total += Math.round(value * level) + upgradeBonus(value * level, upgrade);
    }
  }
  return total;
};

/** An animal's speed as a bonus: 1 is twice as fast. */
const speedOf = (travelTime: number, upgrade: number): number => {
  const speed = Math.round((1 / travelTime - 1) * TEN_THOUSANDTHS);
  return (speed + upgradeBonus(speed, upgrade)) / TEN_THOUSANDTHS;
};

/** What one item adds, without its set. */
export const itemStats = (
  item: CatalogItem,
  level: number,
  upgrade: number
): StatVector => {
  const stats = emptyStats();
  for (const [key, value] of item.points) {
    if (key !== "damage") {
      addBonus(stats, key, value + upgradeBonus(value, upgrade));
    }
  }
  for (const bonus of item.bonuses) {
    const [key] = bonus;
    if (key !== "damage") {
      addBonus(stats, key, bonusValue(bonus, level, upgrade));
    }
  }
  if (item.travelTime !== undefined) {
    addBonus(stats, "speed", speedOf(item.travelTime, upgrade));
  }
  const damage = averageDamage(item, level, upgrade);
  // The game fights duels with the right hand and fort battles with the left one.
  if (item.slot === "left_arm") {
    addStat(stats, "fortWeapon", damage);
  } else if (item.slot === "right_arm") {
    addStat(stats, "duelWeapon", damage);
  }
  return stats;
};

/**
 * What a number of a set's items adds. The game adds up equal bonuses of all the stages first and
 * only then rounds them, so rounding each stage would give too much.
 */
export const setStats = (
  set: CatalogSet,
  count: number,
  level: number
): StatVector => {
  const merged = new Map<string, Bonus>();
  for (const [needed, bonuses] of set.stages) {
    if (needed > count) {
      continue;
    }
    for (const [key, value, rounding] of bonuses) {
      const id = `${key} ${rounding}`;
      const total = (merged.get(id)?.[1] ?? 0) + value;
      merged.set(
        id,
        rounding === undefined ? [key, total] : [key, total, rounding]
      );
    }
  }
  const stats = emptyStats();
  for (const bonus of merged.values()) {
    const key: BonusKey = bonus[0];
    if (key !== "damage") {
      addBonus(stats, key, bonusValue(bonus, level, 0));
    }
  }
  return stats;
};
