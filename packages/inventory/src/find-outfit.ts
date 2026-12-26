import { findBestOutfit, scoreOf } from "./best-outfit.ts";
import { canWear } from "./can-wear.ts";
import type {
  Build,
  Catalog,
  CatalogItem,
  Gear,
  OwnedItem,
  Slot,
} from "./catalog.ts";
import {
  FORT_VALUES,
  climb,
  findFortOutfit,
  fortValues,
  weightsAt,
} from "./fort-battle.ts";
import type { FortRole, FortSide, FortValue } from "./fort-battle.ts";
import { createPoolMaker, outfitStats, wornSets } from "./outfit.ts";
import type { Outfit, Pool } from "./outfit.ts";
import { STATS, addStat, emptyStats, statOf } from "./stats.ts";
import type { Stat, StatVector } from "./stats.ts";
import { suggestSets } from "./suggest-sets.ts";
import type { OutfitToImprove, Suggestion } from "./suggest-sets.ts";

/** `mine` is the bag and what is worn; `all` is every item in the game too. */
export const ITEM_SOURCES = ["mine", "all"] as const;

export type ItemSource = (typeof ITEM_SOURCES)[number];

export type OutfitGoal =
  | { role: FortRole; side: FortSide; type: "fort" }
  | { type: "stats"; weights: Partial<Record<Stat, number>> };

export interface OutfitRequest {
  build: Build;
  catalog: Catalog;
  gear: Gear;
  goal: OutfitGoal;
  source: ItemSource;
}

export interface FoundItem {
  iconUrl: string;
  id: number;
  isOwned: boolean;
  isWorn: boolean;
  name: string;
  /** Of the sets below that it belongs to. */
  setNames: string[];
  slot: Slot;
  upgrade: number;
}

export interface FoundSet {
  /** How many of its items the outfit has. */
  count: number;
  key: string;
  name: string;
  /** How many slots it can fill in all. */
  size: number;
  /** What the set itself adds. Zeros are left out. */
  stats: { stat: Stat; value: number }[];
}

/** A value with the outfit, and with what is worn now. */
interface Compared<Key> {
  key: Key;
  now: number;
  value: number;
}

export interface FoundOutfit {
  /** Only for fort battles. */
  fort: Compared<FortValue>[];
  items: FoundItem[];
  /** The sets whose bonus the outfit gets. */
  sets: FoundSet[];
  /** What the equipment adds. Stats that neither outfit raises are left out. */
  stats: Compared<Stat>[];
}

/** How much a value changes. */
interface Changed<Key> {
  change: number;
  key: Key;
}

/** A set that would help, but that the user doesn't have all of. */
export interface SuggestedSet {
  /** Only for fort battles. */
  fort: Changed<FortValue>[];
  /** Whether other players can sell all the missing items. */
  isTradable: boolean;
  key: string;
  /** The items to get. */
  missing: { iconUrl: string; id: number; name: string }[];
  name: string;
  /** How the whole outfit's stats change, with other items swapped to match. */
  stats: Changed<Stat>[];
}

/**
 * Items of the game's staff, which players can't get. Their values are far beyond any other, so
 * they would win every search. The game doesn't mark them.
 */
const STAFF_ITEMS: ReadonlySet<number> = new Set([
  699, 1337, 41_999, 50_106, 50_260,
]);

const isSameItem = (a: OwnedItem, b: OwnedItem): boolean =>
  a.id === b.id && a.upgrade === b.upgrade;

const itemsToPickFrom = ({
  build,
  catalog,
  gear,
  source,
}: OutfitRequest): OwnedItem[] => {
  const known = new Map(catalog.items.map((item) => [item.id, item]));
  const isWearable = (item: CatalogItem | undefined): boolean =>
    item !== undefined && canWear(item, build);
  // What is worn stays in, even if the character couldn't put it on again.
  const mine = gear.owned.filter(
    (owned) =>
      isWearable(known.get(owned.id)) ||
      gear.worn.some((worn) => isSameItem(worn, owned))
  );
  if (source === "mine") {
    return mine;
  }
  // The user's own copies stay in: they can be upgraded.
  const others = catalog.items
    .filter((item) => !STAFF_ITEMS.has(item.id) && isWearable(item))
    .map(({ id }) => ({ id, upgrade: 0 }))
    .filter((item) => !mine.some((owned) => isSameItem(owned, item)));
  return [...mine, ...others];
};

const wornOutfit = (pool: Pool, { worn }: Gear): Outfit =>
  pool.items.filter(({ item, upgrade }) =>
    worn.some((owned) => isSameItem(owned, { id: item.id, upgrade }))
  );

const search = (
  pool: Pool,
  { build, goal }: OutfitRequest,
  worn: Outfit
): OutfitToImprove => {
  switch (goal.type) {
    case "fort": {
      const { outfit, rate } = findFortOutfit(pool, build, goal, worn);
      return {
        improve: (extended, start) => climb(extended, start, rate),
        outfit,
        pool,
        rate,
        weights: weightsAt(outfitStats(pool, outfit), rate),
      };
    }
    case "stats": {
      const weights = emptyStats();
      for (const stat of STATS) {
        addStat(weights, stat, goal.weights[stat] ?? 0);
      }
      return {
        outfit: findBestOutfit(pool, weights),
        pool,
        rate: (stats) => scoreOf(stats, weights),
        weights,
      };
    }
    default: {
      const unhandled: never = goal;
      throw new Error(`Unhandled goal: ${JSON.stringify(unhandled)}`);
    }
  }
};

const foundSetsOf = (pool: Pool, outfit: Outfit): FoundSet[] =>
  [...wornSets(pool, outfit)].flatMap(([{ set, members, stages }, count]) => {
    const stage = stages[count] ?? emptyStats();
    const stats = STATS.map((stat) => ({
      stat,
      value: statOf(stage, stat),
    })).filter(({ value }) => value !== 0);
    return stats.length === 0
      ? []
      : [{ count, key: set.key, name: set.name, size: members.length, stats }];
  });

const describeOutfit = (
  { build, gear, goal }: OutfitRequest,
  pool: Pool,
  outfit: Outfit,
  worn: Outfit
): FoundOutfit => {
  const stats = outfitStats(pool, outfit);
  const wornStats = outfitStats(pool, worn);
  const sets = foundSetsOf(pool, outfit).toSorted((a, b) => b.count - a.count);
  const setNames = new Map(sets.map(({ key, name }) => [key, name]));

  const fortOf = (side: FortSide): Compared<FortValue>[] => {
    const values = fortValues(build, side, stats);
    const now = fortValues(build, side, wornStats);
    return FORT_VALUES.map((key) => ({
      key,
      now: now[key],
      value: values[key],
    }));
  };

  return {
    fort: goal.type === "fort" ? fortOf(goal.side) : [],
    items: outfit.map(({ item, upgrade }) => ({
      iconUrl: item.iconUrl,
      id: item.id,
      isOwned: gear.owned.some((owned) =>
        isSameItem(owned, { id: item.id, upgrade })
      ),
      isWorn: gear.worn.some((owned) =>
        isSameItem(owned, { id: item.id, upgrade })
      ),
      name: item.name,
      setNames: (pool.setsOf.get(item.id) ?? []).flatMap(
        ({ set }) => setNames.get(set.key) ?? []
      ),
      slot: item.slot,
      upgrade,
    })),
    sets,
    stats: STATS.map((key) => ({
      key,
      now: statOf(wornStats, key),
      value: statOf(stats, key),
    })).filter(({ now, value }) => now !== 0 || value !== 0),
  };
};

const changesOf = <Key extends Stat>(
  keys: readonly Key[],
  before: StatVector,
  after: StatVector
): Changed<Key>[] =>
  keys
    .map((key) => ({ change: statOf(after, key) - statOf(before, key), key }))
    .filter(({ change }) => change !== 0);

const describeSuggestion = (
  { build, goal }: OutfitRequest,
  before: StatVector,
  { missing, outfit, pool, set }: Suggestion
): SuggestedSet => {
  const after = outfitStats(pool, outfit);
  const fortChanges = (side: FortSide): Changed<FortValue>[] => {
    const now = fortValues(build, side, before);
    const then = fortValues(build, side, after);
    return FORT_VALUES.map((key) => ({ change: then[key] - now[key], key }));
  };
  return {
    fort: goal.type === "fort" ? fortChanges(goal.side) : [],
    isTradable: missing.every(({ isTradable }) => isTradable === true),
    key: set.key,
    missing: missing.map(({ iconUrl, id, name }) => ({ iconUrl, id, name })),
    name: set.name,
    stats: changesOf(STATS, before, after),
  };
};

/** An outfit, and a way to look further for sets that would improve it. */
export interface OutfitSearch {
  found: FoundOutfit;
  /** Takes much longer than the outfit. Empty when every item in the game was there to pick. */
  suggest: () => SuggestedSet[];
}

/** Finds an outfit and describes it, next to what is worn now. */
export const searchOutfit = (request: OutfitRequest): OutfitSearch => {
  const { build, catalog, gear, source } = request;
  const pools = createPoolMaker(catalog, build);
  const pool = pools.create(itemsToPickFrom(request));
  const worn = wornOutfit(pool, gear);
  const result = search(pool, request, worn);

  const suggest = (): SuggestedSet[] => {
    if (source === "all") {
      return [];
    }
    const owned = new Set(gear.owned.map(({ id }) => id));
    const missing = new Map(
      catalog.items
        .filter(
          (item) =>
            !owned.has(item.id) &&
            !STAFF_ITEMS.has(item.id) &&
            canWear(item, build)
        )
        .map((item) => [item.id, item])
    );
    const before = outfitStats(pool, result.outfit);
    return suggestSets(result, catalog.sets, pools, (id) =>
      missing.get(id)
    ).map((suggestion) => describeSuggestion(request, before, suggestion));
  };

  return {
    found: describeOutfit(request, pool, result.outfit, worn),
    suggest,
  };
};

/** The outfit alone. */
export const findOutfit = (request: OutfitRequest): FoundOutfit =>
  searchOutfit(request).found;
