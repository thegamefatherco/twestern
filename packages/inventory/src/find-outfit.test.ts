import { expect, test } from "bun:test";

import { findOutfit } from "./find-outfit.ts";
import type { OutfitRequest } from "./find-outfit.ts";
import { sampleBuild, sampleItem, sampleSet } from "./sample.ts";

/** The game's staff only: see `STAFF_ITEMS`. */
const STAFF_ITEM = 1337;

const REQUEST: OutfitRequest = {
  build: sampleBuild(),
  catalog: {
    items: [
      sampleItem({ id: 1, points: [["aim", 10]], slot: "head" }),
      sampleItem({ id: 2, points: [["aim", 12]], slot: "head" }),
      sampleItem({ id: 3, points: [["aim", 5]], slot: "neck" }),
      sampleItem({ id: 4, level: 101, points: [["aim", 99]], slot: "neck" }),
      sampleItem({ id: STAFF_ITEM, points: [["aim", 999]], slot: "right_arm" }),
    ],
    sets: [
      sampleSet({ items: [2, 3], key: "a", stages: [[2, [["trade", 4]]]] }),
    ],
  },
  gear: {
    owned: [
      { id: 1, upgrade: 0 },
      { id: 3, upgrade: 0 },
      { id: 4, upgrade: 0 },
    ],
    worn: [{ id: 3, upgrade: 0 }],
  },
  goal: { type: "stats", weights: { aim: 1 } },
  source: "mine",
};

const idsOf = (request: OutfitRequest): number[] =>
  findOutfit(request)
    .items.map(({ id }) => id)
    .toSorted((a, b) => a - b);

test("only takes the user's own items that they can wear", () => {
  expect(idsOf(REQUEST)).toEqual([1, 3]);
});

test("takes any item in the game when asked, except those of the game's staff", () => {
  expect(idsOf({ ...REQUEST, source: "all" })).toEqual([2, 3]);
});

test("prefers the user's upgraded copy to a new one", () => {
  const { items } = findOutfit({
    ...REQUEST,
    gear: { owned: [{ id: 1, upgrade: 3 }], worn: [] },
    source: "all",
  });
  expect(items.find(({ slot }) => slot === "head")).toMatchObject({
    id: 1,
    isOwned: true,
    upgrade: 3,
  });
});

test("describes the sets and compares with what is worn", () => {
  const found = findOutfit({ ...REQUEST, source: "all" });
  expect(found.sets).toEqual([
    {
      count: 2,
      key: "a",
      name: "Set a",
      size: 2,
      stats: [{ stat: "trade", value: 4 }],
    },
  ]);
  expect(found.stats).toEqual([
    { key: "aim", now: 5, value: 17 },
    { key: "trade", now: 0, value: 4 },
  ]);
  expect(found.items.find(({ id }) => id === 3)).toMatchObject({
    isOwned: true,
    isWorn: true,
    setNames: ["Set a"],
  });
  expect(found.fort).toEqual([]);
});

test("has the fort battle values for a role", () => {
  const { fort } = findOutfit({
    ...REQUEST,
    goal: { role: "damage", side: "attack", type: "fort" },
  });
  expect(fort.map(({ key }) => key)).toEqual([
    "attack",
    "dodge",
    "damage",
    "resistance",
    "health",
  ]);
  const [attack] = fort;
  expect(attack?.value).toBeGreaterThan(attack?.now ?? 0);
});

test("keeps what is worn, even without the level for it", () => {
  expect(
    idsOf({
      ...REQUEST,
      gear: { ...REQUEST.gear, worn: [{ id: 4, upgrade: 0 }] },
    })
  ).toEqual([1, 4]);
});
