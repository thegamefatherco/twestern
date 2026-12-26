import { expect, test } from "bun:test";

import { findBestOutfit } from "./best-outfit.ts";
import type { Catalog, CatalogItem, Slot } from "./catalog.ts";
import { findOutfit, searchOutfit } from "./find-outfit.ts";
import type { OutfitRequest, SuggestedSet } from "./find-outfit.ts";
import { createPoolMaker, outfitStats } from "./outfit.ts";
import { sampleBuild, sampleItem, sampleSet } from "./sample.ts";
import { addStat, emptyStats } from "./stats.ts";

const aimItem = (
  id: number,
  slot: Slot,
  aim: number,
  fields: Partial<CatalogItem> = {}
): CatalogItem => sampleItem({ id, points: [["aim", aim]], slot, ...fields });

const requestFor = (
  catalog: Catalog,
  owned: readonly number[]
): OutfitRequest => ({
  build: sampleBuild(),
  catalog,
  gear: { owned: owned.map((id) => ({ id, upgrade: 0 })), worn: [] },
  goal: { type: "stats", weights: { aim: 1 } },
  source: "mine",
});

const CATALOG: Catalog = {
  items: [
    aimItem(1, "head", 5),
    aimItem(2, "neck", 5),
    aimItem(3, "body", 5),
    // A pair the user has none of.
    aimItem(10, "head", 1, { isTradable: true }),
    aimItem(11, "neck", 1, { isTradable: true }),
    // Three pieces, of which the user has the last.
    aimItem(20, "head", 2, { isTradable: true }),
    aimItem(21, "neck", 2),
    aimItem(22, "body", 2),
    // Too weak, too high a level, and complete.
    aimItem(30, "head", 1),
    aimItem(31, "neck", 1),
    aimItem(40, "head", 90, { level: 999 }),
    aimItem(41, "neck", 90, { level: 999 }),
    aimItem(50, "belt", 1),
    aimItem(51, "pants", 1),
  ],
  sets: [
    sampleSet({ items: [10, 11], key: "pair", stages: [[2, [["aim", 20]]]] }),
    sampleSet({
      items: [20, 21, 22],
      key: "three",
      stages: [
        [2, [["aim", 4]]],
        [3, [["aim", 40]]],
      ],
    }),
    sampleSet({ items: [30, 31], key: "weak", stages: [[2, [["aim", 3]]]] }),
    sampleSet({ items: [40, 41], key: "high", stages: [[2, [["aim", 9]]]] }),
    sampleSet({ items: [50, 51], key: "owned", stages: [[2, [["aim", 9]]]] }),
  ],
};

const OWNED = [1, 2, 3, 22, 50, 51];

const suggestionsFor = (request: OutfitRequest): SuggestedSet[] =>
  searchOutfit(request).suggest();

test("suggests the sets that help, the most helpful first", () => {
  const suggestions = suggestionsFor(requestFor(CATALOG, OWNED));
  expect(suggestions.map(({ key }) => key)).toEqual(["three", "pair"]);
  const [three, pair] = suggestions;
  // 2 + 2 + 2 + 44 in place of 5 + 5 + 5, and 1 + 1 + 20 in place of 5 + 5.
  expect(three?.stats).toEqual([{ change: 35, key: "aim" }]);
  expect(pair?.stats).toEqual([{ change: 12, key: "aim" }]);
});

test("only lists the items the user doesn't have", () => {
  const [three, pair] = suggestionsFor(requestFor(CATALOG, OWNED));
  expect(three?.missing.map(({ id }) => id)).toEqual([20, 21]);
  expect(pair?.missing.map(({ id }) => id)).toEqual([10, 11]);
});

test("a set can be bought only when every missing item can", () => {
  const [three, pair] = suggestionsFor(requestFor(CATALOG, OWNED));
  expect(three?.isTradable).toBe(false);
  expect(pair?.isTradable).toBe(true);
});

test("suggests nothing when every item was there to pick", () => {
  expect(
    suggestionsFor({ ...requestFor(CATALOG, OWNED), source: "all" })
  ).toEqual([]);
});

test("suggests sets for a fort battle, with what changes in it", () => {
  const [best] = suggestionsFor({
    ...requestFor(CATALOG, OWNED),
    goal: { role: "damage", side: "attack", type: "fort" },
  });
  expect(best?.key).toBe("three");
  expect(
    best?.fort.find(({ key }) => key === "attack")?.change
  ).toBeGreaterThan(0);
});

/** Always the same numbers for a seed, so that a failure can be repeated. */
const createRandom = (seed: number): ((below: number) => number) => {
  let state = seed;
  return (below) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
};

const RANDOM_SLOTS = ["head", "neck", "body", "belt", "pants"] as const;

const randomCase = (seed: number): { catalog: Catalog; owned: number[] } => {
  const random = createRandom(seed);
  const items = Array.from({ length: 24 }, (_, id) =>
    aimItem(id, RANDOM_SLOTS[random(5)] ?? "head", random(10))
  );
  const sets = Array.from({ length: 5 }, (_, key) =>
    sampleSet({
      items: items.slice(key * 4, key * 4 + 2 + random(3)).map(({ id }) => id),
      key: String(key),
      stages: [
        [2, [["aim", 1 + random(9)]]],
        [3, [["aim", 1 + random(15)]]],
      ],
    })
  );
  return {
    catalog: { items, sets },
    owned: items.map(({ id }) => id).filter(() => random(2) === 0),
  };
};

const aimOf = (request: OutfitRequest): number =>
  findOutfit(request).stats.find(({ key }) => key === "aim")?.value ?? 0;

test("the gain is what the user gets once they have the items", () => {
  let count = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const { catalog, owned } = randomCase(seed);
    const request = requestFor(catalog, owned);
    const before = aimOf(request);
    for (const { missing, stats } of suggestionsFor(request)) {
      const after = aimOf(
        requestFor(catalog, [...owned, ...missing.map(({ id }) => id)])
      );
      expect({ gain: stats[0]?.change, seed }).toEqual({
        gain: after - before,
        seed,
      });
      count++;
    }
  }
  expect(count).toBeGreaterThan(50);
});

test("a pool with more items is the same as a new one with all of them", () => {
  const weights = emptyStats();
  addStat(weights, "aim", 1);
  for (let seed = 1; seed <= 100; seed++) {
    const { catalog, owned } = randomCase(seed);
    const pools = createPoolMaker(catalog, sampleBuild());
    const ownedItems = owned.map((id) => ({ id, upgrade: 0 }));
    const added = catalog.items.filter(({ id }) => !owned.includes(id));
    const extended = pools.extend(pools.create(ownedItems), added);
    const whole = pools.create([
      ...ownedItems,
      ...added.map(({ id }) => ({ id, upgrade: 0 })),
    ]);
    expect(outfitStats(extended, findBestOutfit(extended, weights))).toEqual(
      outfitStats(whole, findBestOutfit(whole, weights))
    );
  }
});
