import { SLOTS } from "./catalog.ts";
import type { Outfit, Pool, PoolItem, PoolSet } from "./outfit.ts";
import type { StatVector } from "./stats.ts";

/**
 * Finds the outfit with the highest weighted sum of stats, exactly.
 *
 * A group is some slots filled from one set. What it gains is its items and its bonus, less the
 * best single items for the same slots. An outfit is then groups that don't share a slot, with
 * the best single items in the rest. There are only 1,024 combinations of ten slots, so the best
 * way to split them into groups is quick to work out: see `splitSlots`.
 */

/** A combination of slots, as bits. */
type Slots = number;

const ALL_SLOTS: Slots = 2 ** SLOTS.length - 1;

/** The best group of one set for some slots. */
interface Group {
  gain: number;
  set: PoolSet;
  slots: Slots;
}

/** The best gain for each combination of slots. */
interface Split {
  gains: Float64Array;
  /** The group to take first; without one, the lowest slot gets its best single item. */
  groups: (Group | undefined)[];
}

interface Choice {
  gain: number;
  groups: Group[];
}

/* oxlint-disable no-bitwise -- Combinations of slots are bits. */

const lowestSlot = (slots: Slots): Slots => slots & -slots;

/** The weighted sum of some stats. */
export const scoreOf = (stats: StatVector, weights: StatVector): number => {
  let score = 0;
  for (const [index, weight] of weights.entries()) {
    if (weight !== 0) {
      score += weight * (stats[index] ?? 0);
    }
  }
  return score;
};

interface Scored {
  item: PoolItem;
  score: number;
}

const bestOf = (
  items: readonly PoolItem[],
  scores: ReadonlyMap<PoolItem, number>
): Scored | undefined => {
  let best: Scored | undefined;
  for (const item of items) {
    const score = scores.get(item) ?? 0;
    if (best === undefined || score > best.score) {
      best = { item, score };
    }
  }
  return best;
};

/** The groups of one set that beat the best single items. */
const groupsOf = (
  set: PoolSet,
  scores: ReadonlyMap<PoolItem, number>,
  singles: readonly (Scored | undefined)[],
  weights: StatVector
): Group[] => {
  const bonuses = set.stages.map((stage) => scoreOf(stage, weights));
  // Most sets have nothing the search is after, and their items already count as single ones.
  if (bonuses.every((bonus) => bonus <= 0)) {
    return [];
  }
  const losses = set.members.map(({ items, slot }) => ({
    bit: 1 << slot,
    change: (bestOf(items, scores)?.score ?? 0) - (singles[slot]?.score ?? 0),
  }));
  const groups: Group[] = [];
  const combinations = 2 ** losses.length;
  for (let combination = 1; combination < combinations; combination++) {
    let count = 0;
    let gain = 0;
    let slots = 0;
    for (const [index, { bit, change }] of losses.entries()) {
      if (combination & (1 << index)) {
        count++;
        gain += change;
        slots |= bit;
      }
    }
    gain += bonuses[count] ?? 0;
    if (gain > 0) {
      groups.push({ gain, set, slots });
    }
  }
  return groups;
};

/** The best way to split every combination of slots into groups, the smaller ones first. */
const splitSlots = (
  groups: readonly Group[],
  excluded: ReadonlySet<PoolSet>
): Split => {
  const best: (Group | undefined)[] = Array.from({ length: ALL_SLOTS + 1 });
  for (const group of groups) {
    if (
      !excluded.has(group.set) &&
      group.gain > (best[group.slots]?.gain ?? 0)
    ) {
      best[group.slots] = group;
    }
  }
  const split: Split = {
    gains: new Float64Array(ALL_SLOTS + 1),
    groups: Array.from({ length: ALL_SLOTS + 1 }),
  };
  for (let slots = 1; slots <= ALL_SLOTS; slots++) {
    const lowest = lowestSlot(slots);
    const others = slots ^ lowest;
    split.gains[slots] = split.gains[others] ?? 0;
    // Each group that has the lowest slot, with any of the others: no split is tried twice.
    for (let rest = others; ; rest = (rest - 1) & others) {
      const group = best[rest | lowest];
      if (group !== undefined) {
        const gain = group.gain + (split.gains[others ^ rest] ?? 0);
        if (gain > (split.gains[slots] ?? 0)) {
          split.gains[slots] = gain;
          split.groups[slots] = group;
        }
      }
      if (rest === 0) {
        break;
      }
    }
  }
  return split;
};

const readSplit = (split: Split, slots: Slots): Group[] => {
  const groups: Group[] = [];
  let left = slots;
  while (left !== 0) {
    const group = split.groups[left];
    if (group === undefined) {
      left ^= lowestSlot(left);
    } else {
      groups.push(group);
      left ^= group.slots;
    }
  }
  return groups;
};

const repeatedSet = (groups: readonly Group[]): PoolSet | undefined =>
  groups.find((group, index) =>
    groups.slice(0, index).some(({ set }) => set === group.set)
  )?.set;

/**
 * The best groups for some slots. A split may take two groups of one set, which would count its
 * smaller bonuses twice. That set then gets one group at most: each is tried with the best split
 * of the other sets, until none of those left can win.
 */
const chooseGroups = (
  groups: readonly Group[],
  slots: Slots,
  excluded: ReadonlySet<PoolSet>
): Choice => {
  const split = splitSlots(groups, excluded);
  const chosen = readSplit(split, slots);
  const repeated = repeatedSet(chosen);
  if (repeated === undefined) {
    return { gain: split.gains[slots] ?? 0, groups: chosen };
  }
  const withoutRepeated = new Set([...excluded, repeated]);
  const others = splitSlots(groups, withoutRepeated);
  let best = chooseGroups(groups, slots, withoutRepeated);
  const options = groups
    .filter((group) => group.set === repeated && (group.slots & ~slots) === 0)
    .map((group) => ({
      group,
      /** Can't be beaten: the others may still repeat a set themselves. */
      limit: group.gain + (others.gains[slots ^ group.slots] ?? 0),
    }))
    .toSorted((a, b) => b.limit - a.limit);
  for (const { group, limit } of options) {
    if (limit <= best.gain) {
      break;
    }
    const rest = chooseGroups(groups, slots ^ group.slots, withoutRepeated);
    if (group.gain + rest.gain > best.gain) {
      best = {
        gain: group.gain + rest.gain,
        groups: [group, ...rest.groups],
      };
    }
  }
  return best;
};

/** The best outfit for a weight on each stat. Slots stay empty when nothing in them helps. */
export const findBestOutfit = (pool: Pool, weights: StatVector): Outfit => {
  const scores = new Map(
    pool.items.map((item) => [item, scoreOf(item.stats, weights)])
  );
  const singles: (Scored | undefined)[] = Array.from({
    length: SLOTS.length,
  });
  for (const [item, score] of scores) {
    if (score > (singles[item.slot]?.score ?? 0)) {
      singles[item.slot] = { item, score };
    }
  }
  const { groups } = chooseGroups(
    pool.sets.flatMap((set) => groupsOf(set, scores, singles, weights)),
    ALL_SLOTS,
    new Set()
  );
  const outfit = singles.map((single) => single?.item);
  for (const { set, slots } of groups) {
    for (const { items, slot } of set.members) {
      if (slots & (1 << slot)) {
        outfit[slot] = bestOf(items, scores)?.item;
      }
    }
  }
  return outfit.filter((item) => item !== undefined);
};
/* oxlint-enable no-bitwise */
