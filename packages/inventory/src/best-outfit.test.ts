import { expect, test } from "bun:test";

import { findBestOutfit } from "./best-outfit.ts";
import { SLOTS } from "./catalog.ts";
import type { Catalog, CatalogItem, CatalogSet } from "./catalog.ts";
import { createPool, outfitStats } from "./outfit.ts";
import type { Outfit, Pool } from "./outfit.ts";
import { sampleBuild, sampleItem, sampleSet } from "./sample.ts";
import { addStat, emptyStats, statOf } from "./stats.ts";

const AIM = emptyStats();
addStat(AIM, "aim", 1);

const poolOf = (catalog: Catalog): Pool =>
  createPool(
    catalog,
    catalog.items.map(({ id }) => ({ id, upgrade: 0 })),
    sampleBuild()
  );

const aimOf = (pool: Pool, outfit: Outfit): number =>
  statOf(outfitStats(pool, outfit), "aim");

const idsOf = (outfit: Outfit): number[] =>
  outfit.map(({ item }) => item.id).toSorted((a, b) => a - b);

const aimItem = (id: number, slot: number, aim: number): CatalogItem =>
  sampleItem({ id, points: [["aim", aim]], slot: SLOTS[slot] ?? "head" });

/** Tries every outfit there is. */
const bestAimByForce = (pool: Pool): number => {
  let best = 0;
  const fill = (slot: number, outfit: Outfit): void => {
    if (slot === SLOTS.length) {
      best = Math.max(best, aimOf(pool, outfit));
      return;
    }
    fill(slot + 1, outfit);
    for (const item of pool.items) {
      if (item.slot === slot) {
        fill(slot + 1, [...outfit, item]);
      }
    }
  };
  fill(0, []);
  return best;
};

/** Always the same numbers for a seed, so that a failure can be repeated. */
const createRandom = (seed: number): ((below: number) => number) => {
  let state = seed;
  return (below) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
};

const randomCatalog = (seed: number): Catalog => {
  const random = createRandom(seed);
  const items = Array.from({ length: 14 }, (_, id) =>
    aimItem(id, random(6), random(10))
  );
  const ids = items.map(({ id }) => id);
  const sets: CatalogSet[] = [];
  // Each item is in one set at most, as nearly all of the game's are.
  for (let key = 0; ids.length > 3 && key < 4; key++) {
    const members = Array.from({ length: 2 + random(4) }).flatMap(() =>
      ids.splice(random(ids.length), 1)
    );
    sets.push(
      sampleSet({
        items: members,
        key: String(key),
        stages: members
          .map((_, index) => index + 1)
          .filter(() => random(2) === 0)
          .map((count) => [count, [["aim", random(14)]]]),
      })
    );
  }
  return { items, sets };
};

test("finds the best outfit there is", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const pool = poolOf(randomCatalog(seed));
    expect({ aim: aimOf(pool, findBestOutfit(pool, AIM)), seed }).toEqual({
      aim: bestAimByForce(pool),
      seed,
    });
  }
});

test("takes weaker items for a set's bonus", () => {
  const pool = poolOf({
    items: [
      aimItem(1, 0, 5),
      aimItem(2, 1, 5),
      aimItem(3, 0, 1),
      aimItem(4, 1, 1),
    ],
    sets: [sampleSet({ items: [3, 4], key: "a", stages: [[2, [["aim", 9]]]] })],
  });
  expect(idsOf(findBestOutfit(pool, AIM))).toEqual([3, 4]);
});

test("doesn't count a set's bonus twice", () => {
  const pool = poolOf({
    items: [
      ...[0, 1, 2, 3].map((slot) => aimItem(slot, slot, 1)),
      ...[0, 1, 2, 3].map((slot) => aimItem(10 + slot, slot, 4)),
    ],
    sets: [
      sampleSet({
        items: [0, 1, 2, 3],
        key: "a",
        stages: [[2, [["aim", 10]]]],
      }),
    ],
  });
  const outfit = findBestOutfit(pool, AIM);
  // Two pairs of the set would look like 24; one pair and the two best others is 20.
  expect(aimOf(pool, outfit)).toBe(20);
});

test("takes the better of a set's two weapons", () => {
  const pool = poolOf({
    items: [aimItem(1, 3, 2), aimItem(2, 3, 3), aimItem(3, 4, 1)],
    sets: [
      sampleSet({ items: [1, 2, 3], key: "a", stages: [[2, [["aim", 5]]]] }),
    ],
  });
  expect(idsOf(findBestOutfit(pool, AIM))).toEqual([2, 3]);
});

test("leaves a slot empty when nothing in it helps", () => {
  const pool = poolOf({
    items: [
      aimItem(1, 0, 2),
      sampleItem({ id: 2, points: [["trade", 9]], slot: "neck" }),
    ],
    sets: [],
  });
  expect(idsOf(findBestOutfit(pool, AIM))).toEqual([1]);
});
