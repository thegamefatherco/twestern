import { expect, test } from "bun:test";

import { catalogSchema } from "./catalog-schema.ts";
import { readCatalog } from "./read-catalog.ts";

type GameItem =
  Parameters<typeof readCatalog>[0] extends Iterable<infer Item> ? Item : never;

const NO_FORT = { defense: 0, offense: 0, resistance: 0 };

const gameItem = (fields: Partial<GameItem>): GameItem => ({
  action: "",
  auctionable: false,
  bonus: {
    attributes: [],
    fortbattle: NO_FORT,
    fortbattlesector: { damage: 0, defense: 0, offense: 0 },
    item: [],
    skills: [],
  },
  characterClass: null,
  characterSex: null,
  damage: null,
  duelLevel: null,
  image: "https://westro.innogamescdn.com/images/items/head/hat.png?5",
  item_base_id: 1,
  level: 1,
  name: "Hat",
  speed: null,
  type: "head",
  usebonus: null,
  ...fields,
});

test("copies bonuses for each level, flat ones and points", () => {
  const { items } = readCatalog(
    [
      gameItem({
        bonus: {
          attributes: { strength: 2 },
          fortbattle: { ...NO_FORT, offense: 3 },
          fortbattlesector: { damage: 15, defense: 0, offense: 0 },
          item: [
            {
              bonus: { name: "trade", type: "skill", value: 0.1 },
              key: "level",
              roundingMethod: "ceil",
              type: "character",
            } as never,
            { isSector: true, name: "damage", type: "fortbattle", value: 5 },
            { type: "luck", value: 0.1 },
            { job: "all", type: "job", value: 50 },
            // Only for one job, and without a value.
            { job: 8, type: "job", value: 10 },
            { type: "revival" },
          ],
          skills: { aim: 7 },
        },
      }),
    ],
    []
  );
  expect(items[0]?.bonuses).toEqual([
    ["trade", 0.1, "ceil"],
    ["fortDamageSector", 5],
    ["luck", 0.1],
    ["work", 50],
  ]);
  expect(items[0]?.points).toEqual([
    ["strength", 2],
    ["aim", 7],
    ["fortOffense", 3],
    ["fortDamageSector", 15],
  ]);
});

test("leaves out what can't be worn, and what adds nothing", () => {
  const { items } = readCatalog(
    [
      gameItem({ item_base_id: 1, speed: 0.5, type: "animal" }),
      gameItem({ item_base_id: 2 }),
      gameItem({ item_base_id: 3, speed: 0.5, type: "recipe" }),
      gameItem({
        item_base_id: 4,
        speed: 0.5,
        type: "yield",
        usebonus: ["Energy"],
      }),
      gameItem({ item_base_id: 5 }),
    ],
    [
      {
        bonus: { 2: [{ name: "aim", type: "skill", value: 1 }] },
        items: [1, 5],
        key: "a",
        name: "Set",
      },
    ]
  );
  expect(items.map(({ id }) => id)).toEqual([1, 5]);
});

test("the background accepts it", () => {
  const catalog = readCatalog(
    [
      gameItem({
        auctionable: true,
        characterClass: "worker",
        characterSex: "male",
        damage: { damage_max: 9, damage_min: 5 },
        duelLevel: 10,
        type: "left_arm",
      }),
    ],
    [
      {
        bonus: { 1: [{ name: "aim", type: "skill", value: 1 }] },
        items: [1],
        key: "a",
        name: "Set",
      },
      // The game has an empty list for a set without bonuses.
      { bonus: [] as never, items: [1], key: "b", name: "Nothing" },
    ]
  );
  expect(catalog.items[0]?.isTradable).toBe(true);
  expect(catalog.sets.map(({ key }) => key)).toEqual(["a"]);
  expect(catalogSchema.parse(catalog)).toEqual(catalog);
});
