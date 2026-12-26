import { findBestOutfit } from "./best-outfit.ts";
import type { Build } from "./catalog.ts";
import { outfitStats } from "./outfit.ts";
import type { Outfit, Pool } from "./outfit.ts";
import { STATS, emptyStats, statOf } from "./stats.ts";
import type { Stat, StatVector } from "./stats.ts";

/**
 * Fort battles, by the formulas InnoGames publishes:
 * https://support.innogames.com/kb/TheWest/en_DK/2585
 */

export const FORT_SIDES = ["attack", "defense"] as const;

export type FortSide = (typeof FORT_SIDES)[number];

export const FORT_VALUES = [
  "attack",
  "dodge",
  "damage",
  "resistance",
  "health",
] as const;

export type FortValue = (typeof FORT_VALUES)[number];

export type FortValues = Record<FortValue, number>;

export const FORT_ROLES = ["damage", "tank", "balanced"] as const;

export type FortRole = (typeof FORT_ROLES)[number];

/** How much each value counts. These are our own choice: the game has no such roles. */
const ROLE_MIXES: Readonly<Record<FortRole, FortValues>> = {
  balanced: {
    attack: 0.25,
    damage: 0.2,
    dodge: 0.25,
    health: 0.2,
    resistance: 0.1,
  },
  damage: {
    attack: 0.45,
    damage: 0.35,
    dodge: 0.1,
    health: 0.1,
    resistance: 0,
  },
  tank: {
    attack: 0.05,
    damage: 0,
    dodge: 0.35,
    health: 0.35,
    resistance: 0.25,
  },
};

const SKILL_POWER = 0.5;
const SIDE_SKILL_POWER = 0.6;
const BASE_VALUE = 10;
const ATTACK_FACTOR = 1.15;
const BEGINNER_BONUS = 15;
const BEGINNER_LEVELS = 250;
const BASE_HEALTH = 100;
const RESISTANCE_FACTOR = 300;

/** The skill that only one side uses. */
const SIDE_SKILLS = {
  attack: "hide",
  defense: "pitfall",
} as const satisfies Record<FortSide, Stat>;

/** The stats the formulas use for a side. */
export const fortStatsOf = (side: FortSide): readonly Stat[] => [
  "leadership",
  "aim",
  "dodge",
  SIDE_SKILLS[side],
  "health",
  "fortOffense",
  "fortDefense",
  "fortDamage",
  "fortResistance",
  "fortWeapon",
];

const FORT_STATS: ReadonlySet<Stat> = new Set(FORT_SIDES.flatMap(fortStatsOf));

/**
 * A character's values with an outfit, on plain ground: without buffs, towers, terrain and
 * distance, which are the same for every outfit.
 */
export const fortValues = (
  build: Build,
  side: FortSide,
  stats: StatVector
): FortValues => {
  const skill = (key: keyof Build["skills"]): number =>
    build.skills[key] + statOf(stats, key);
  const leadership = skill("leadership");
  const sideSkill = skill(SIDE_SKILLS[side]);
  const health =
    BASE_HEALTH +
    (build.level - 1) * build.healthPerLevel +
    skill("health") * build.healthPerPoint;
  const shared =
    leadership ** SKILL_POWER +
    sideSkill ** SIDE_SKILL_POWER +
    BEGINNER_BONUS * (1 - build.level / BEGINNER_LEVELS) +
    BASE_VALUE;
  const damage = statOf(stats, "fortWeapon") + statOf(stats, "fortDamage");
  return {
    attack:
      (shared + skill("aim") ** SKILL_POWER + statOf(stats, "fortOffense")) *
      ATTACK_FACTOR,
    damage: damage * (1 + leadership / health),
    dodge:
      shared + skill("dodge") ** SKILL_POWER + statOf(stats, "fortDefense"),
    health,
    resistance:
      (RESISTANCE_FACTOR * sideSkill) / health +
      statOf(stats, "fortResistance"),
  };
};

/** How good some stats are for a goal. */
export type Rate = (stats: StatVector) => number;

/** Big enough to see past roundings, small next to what one item gives. */
const WEIGHT_STEP = 10;
const MAX_STEPS = 12;
const MIN_GAIN = 1e-9;

/** What one more point of each stat is worth, near some stats. */
export const weightsAt = (stats: StatVector, rate: Rate): StatVector => {
  const base = rate(stats);
  const weights = emptyStats();
  for (const [index, stat] of STATS.entries()) {
    if (FORT_STATS.has(stat)) {
      const more = [...stats];
      more[index] = (more[index] ?? 0) + WEIGHT_STEP;
      weights[index] = (rate(more) - base) / WEIGHT_STEP;
    }
  }
  return weights;
};

export interface Rated {
  outfit: Outfit;
  rating: number;
}

const rateOutfit = (pool: Pool, outfit: Outfit, rate: Rate): Rated => ({
  outfit,
  rating: rate(outfitStats(pool, outfit)),
});

/** Swaps one item at a time for as long as that helps. */
const improveBySwaps = (pool: Pool, start: Rated, rate: Rate): Rated => {
  let best = start;
  for (let step = 0; step < MAX_STEPS; step++) {
    const before = best;
    for (const item of pool.items) {
      const rated = rateOutfit(
        pool,
        [...before.outfit.filter(({ slot }) => slot !== item.slot), item],
        rate
      );
      if (rated.rating > best.rating + MIN_GAIN) {
        best = rated;
      }
    }
    if (best === before) {
      break;
    }
  }
  return best;
};

/**
 * Climbs from an outfit. The formulas aren't sums, so the exact search can't use them: it gets
 * what each stat is worth near the outfit so far instead, until its answer stops getting better.
 */
export const climb = (pool: Pool, start: Outfit, rate: Rate): Rated => {
  let best = rateOutfit(pool, start, rate);
  let near = outfitStats(pool, start);
  for (let step = 0; step < MAX_STEPS; step++) {
    const outfit = findBestOutfit(pool, weightsAt(near, rate));
    const rated = rateOutfit(pool, outfit, rate);
    if (rated.rating <= best.rating + MIN_GAIN) {
      break;
    }
    best = rated;
    near = outfitStats(pool, outfit);
  }
  return best;
};

const bestRated = (candidates: readonly [Rated, ...Rated[]]): Rated => {
  let [best] = candidates;
  for (const candidate of candidates) {
    if (candidate.rating > best.rating) {
      best = candidate;
    }
  }
  return best;
};

/**
 * A very good outfit for a role, but not surely the best one there is. Never worse than `worn`.
 * Each value counts by how far it gets from no equipment at all to the most the same items can
 * reach, so that thousands of health points and a few points of attack can be weighed. The
 * rating that comes with it does this, and can compare the outfit with others.
 */
export const findFortOutfit = (
  pool: Pool,
  build: Build,
  goal: { role: FortRole; side: FortSide },
  worn: Outfit
): { outfit: Outfit; rate: Rate } => {
  const bare = fortValues(build, goal.side, emptyStats());
  const extremes = FORT_VALUES.map((value) => {
    const rateValue: Rate = (stats) =>
      fortValues(build, goal.side, stats)[value];
    const { outfit, rating } = bestRated([
      climb(pool, worn, rateValue),
      climb(pool, [], rateValue),
    ]);
    return { outfit, range: rating - bare[value], value };
  });
  const mix = ROLE_MIXES[goal.role];
  const rate: Rate = (stats) => {
    const values = fortValues(build, goal.side, stats);
    let rating = 0;
    for (const { range, value } of extremes) {
      if (range > 0) {
        rating += (mix[value] * (values[value] - bare[value])) / range;
      }
    }
    return rating;
  };
  const climbed = bestRated([
    climb(pool, worn, rate),
    climb(pool, [], rate),
    ...extremes.map(({ outfit }) => climb(pool, outfit, rate)),
  ]);
  const { outfit } = climb(
    pool,
    improveBySwaps(pool, climbed, rate).outfit,
    rate
  );
  return { outfit, rate };
};
