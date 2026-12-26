import { expect, test } from "bun:test";

import {
  FORT_ROLES,
  FORT_SIDES,
  findFortOutfit,
  fortValues,
} from "./fort-battle.ts";
import { createPool, outfitStats } from "./outfit.ts";
import { sampleBuild, sampleItem, sampleSet } from "./sample.ts";
import { addStat, emptyStats } from "./stats.ts";

const BUILD = sampleBuild({
  skills: {
    aim: 25,
    dodge: 36,
    health: 61,
    hide: 32,
    leadership: 100,
    pitfall: 1,
  },
});

test("follows the published formulas", () => {
  const stats = emptyStats();
  addStat(stats, "fortWeapon", 180);
  addStat(stats, "fortDamage", 20);
  addStat(stats, "fortOffense", 6);
  addStat(stats, "fortDefense", 4);
  addStat(stats, "fortResistance", 7);
  const values = fortValues(BUILD, "attack", stats);
  // √100 + 32^0.6 + 15 × (1 − 100 ÷ 250) + 10, and 32^0.6 is 8.
  const shared = 10 + 8 + 9 + 10;
  expect(values.health).toBe(100 + 99 * 10 + 61 * 15);
  expect(values.attack).toBeCloseTo((shared + 5 + 6) * 1.15);
  expect(values.dodge).toBeCloseTo(shared + 6 + 4);
  expect(values.damage).toBeCloseTo(200 * (1 + 100 / 2005));
  expect(values.resistance).toBeCloseTo((300 * 32) / 2005 + 7);
});

test("attackers use Hiding, defenders Setting traps", () => {
  const attack = fortValues(BUILD, "attack", emptyStats());
  const defense = fortValues(BUILD, "defense", emptyStats());
  expect(attack.dodge - defense.dodge).toBeCloseTo(8 - 1);
});

const CATALOG = {
  items: [
    sampleItem({ id: 1, points: [["health", 80]], slot: "body" }),
    sampleItem({ id: 2, points: [["aim", 80]], slot: "body" }),
    sampleItem({ id: 3, points: [["dodge", 60]], slot: "head" }),
    sampleItem({ id: 4, points: [["leadership", 60]], slot: "head" }),
    sampleItem({ damage: { max: 200, min: 100 }, id: 5, slot: "left_arm" }),
    sampleItem({
      damage: { max: 40, min: 20 },
      id: 6,
      points: [["health", 90]],
      slot: "left_arm",
    }),
  ],
  sets: [
    sampleSet({ items: [1, 6], key: "a", stages: [[2, [["fortDefense", 9]]]] }),
  ],
};

const POOL = createPool(
  CATALOG,
  CATALOG.items.map(({ id }) => ({ id, upgrade: 0 })),
  BUILD
);

const idsFor = (role: (typeof FORT_ROLES)[number]): number[] =>
  findFortOutfit(POOL, BUILD, { role, side: "attack" }, [])
    .outfit.map(({ item }) => item.id)
    .toSorted((a, b) => a - b);

test("a damage dealer and a tank get different outfits", () => {
  expect(idsFor("damage")).toEqual([2, 4, 5]);
  expect(idsFor("tank")).toEqual([1, 3, 6]);
});

test("what is worn doesn't change which outfit wins", () => {
  for (const side of FORT_SIDES) {
    for (const role of FORT_ROLES) {
      const [fromNothing, fromWorn] = [[], POOL.items.slice(0, 1)].map((worn) =>
        outfitStats(
          POOL,
          findFortOutfit(POOL, BUILD, { role, side }, worn).outfit
        )
      );
      expect(fromWorn).toEqual(fromNothing);
    }
  }
});

test("works without any items", () => {
  const pool = createPool({ items: [], sets: [] }, [], BUILD);
  expect(
    findFortOutfit(pool, BUILD, { role: "balanced", side: "defense" }, [])
      .outfit
  ).toEqual([]);
});
