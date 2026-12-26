import { itemStats, setStats } from "./bonus.ts";
import { SLOTS } from "./catalog.ts";
import type {
  Build,
  Catalog,
  CatalogItem,
  CatalogSet,
  OwnedItem,
  Slot,
} from "./catalog.ts";
import { addStats, emptyStats } from "./stats.ts";
import type { StatVector } from "./stats.ts";

/** An item to pick from, with what it adds for this character. */
export interface PoolItem {
  item: CatalogItem;
  /** Its place in `SLOTS`. */
  slot: number;
  stats: StatVector;
  upgrade: number;
}

export interface PoolSet {
  /** The items to pick from, by slot. A slot can have several, such as two weapons. */
  members: { items: PoolItem[]; slot: number }[];
  set: CatalogSet;
  /** What each number of its items adds in all, from 0. */
  stages: StatVector[];
}

/** Everything a search picks from, worked out once for a character. */
export interface Pool {
  items: PoolItem[];
  sets: PoolSet[];
  /** The sets of each item, by its id. */
  setsOf: ReadonlyMap<number, readonly PoolSet[]>;
}

/** Makes pools of the same catalog and character, without working out the same thing twice. */
export interface PoolMaker {
  create: (owned: readonly OwnedItem[]) => Pool;
  /** A pool with more items, not upgraded. Everything they don't change is shared with the old one. */
  extend: (pool: Pool, added: readonly CatalogItem[]) => Pool;
}

/** At most one item for each slot. */
export type Outfit = readonly PoolItem[];

const slotIndex = (slot: Slot): number => SLOTS.indexOf(slot);

const poolSetOf = (
  set: CatalogSet,
  itemsById: ReadonlyMap<number, PoolItem[]>,
  level: number
): PoolSet => {
  const members: PoolSet["members"] = [];
  for (const [slot] of SLOTS.entries()) {
    const items = set.items
      .flatMap((id) => itemsById.get(id) ?? [])
      .filter((item) => item.slot === slot);
    if (items.length > 0) {
      members.push({ items, slot });
    }
  }
  return {
    members,
    set,
    stages: Array.from({ length: members.length + 1 }, (_, count) =>
      setStats(set, count, level)
    ),
  };
};

const poolOf = (items: PoolItem[], sets: PoolSet[]): Pool => {
  const setsOf = new Map<number, PoolSet[]>();
  for (const set of sets) {
    for (const id of new Set(set.set.items)) {
      const others = setsOf.get(id);
      if (others === undefined) {
        setsOf.set(id, [set]);
      } else {
        others.push(set);
      }
    }
  }
  return { items, sets, setsOf };
};

export const createPoolMaker = (
  catalog: Catalog,
  { level }: Build
): PoolMaker => {
  const known = new Map(catalog.items.map((item) => [item.id, item]));
  const poolItemOf = (item: CatalogItem, upgrade: number): PoolItem => ({
    item,
    slot: slotIndex(item.slot),
    stats: itemStats(item, level, upgrade),
    upgrade,
  });
  const poolSetsOf = (
    items: readonly PoolItem[],
    sets: readonly CatalogSet[]
  ): PoolSet[] => {
    const itemsById = Map.groupBy(items, ({ item }) => item.id);
    return sets
      .map((set) => poolSetOf(set, itemsById, level))
      .filter(({ members }) => members.length > 0);
  };
  return {
    create: (owned) => {
      const items = owned.flatMap(({ id, upgrade }) => {
        const item = known.get(id);
        return item === undefined ? [] : [poolItemOf(item, upgrade)];
      });
      return poolOf(items, poolSetsOf(items, catalog.sets));
    },
    extend: (pool, added) => {
      const items = [
        ...pool.items,
        ...added.map((item) => poolItemOf(item, 0)),
      ];
      const addedIds = new Set(added.map(({ id }) => id));
      const isChanged = (set: CatalogSet): boolean =>
        set.items.some((id) => addedIds.has(id));
      return poolOf(items, [
        ...pool.sets.filter(({ set }) => !isChanged(set)),
        ...poolSetsOf(items, catalog.sets.filter(isChanged)),
      ]);
    },
  };
};

/** Prepares items for a search. Those the catalog doesn't know are left out. */
export const createPool = (
  catalog: Catalog,
  owned: readonly OwnedItem[],
  build: Build
): Pool => createPoolMaker(catalog, build).create(owned);

/** The sets an outfit has items of, and how many. */
export const wornSets = (
  pool: Pool,
  outfit: Outfit
): ReadonlyMap<PoolSet, number> => {
  const counts = new Map<PoolSet, number>();
  for (const { item } of outfit) {
    for (const set of pool.setsOf.get(item.id) ?? []) {
      counts.set(set, (counts.get(set) ?? 0) + 1);
    }
  }
  return counts;
};

/** What a whole outfit adds, with its sets. */
export const outfitStats = (pool: Pool, outfit: Outfit): StatVector => {
  const stats = emptyStats();
  for (const item of outfit) {
    addStats(stats, item.stats);
  }
  for (const [set, count] of wornSets(pool, outfit)) {
    const stage = set.stages[count];
    if (stage !== undefined) {
      addStats(stats, stage);
    }
  }
  return stats;
};
