import { expect, test } from "bun:test";

import type { Character, InventoryItem } from "@western/types/parent/window.d";

import { buildSchema } from "./catalog-schema.ts";
import { SKILLS } from "./catalog.ts";
import { readBuild, readGear } from "./read-gear.ts";

const inventoryItem = (
  id: number,
  obj: Partial<InventoryItem["obj"]>
): InventoryItem => ({ getId: () => id, obj }) as InventoryItem;

const CHARACTER = {
  charClass: "soldier",
  charSex: "male",
  duelLevel: 40,
  itemLevelRequirementDecrease: { all: "2", head: 0 },
  level: 50,
  lifePointPerHealthSkill: 10,
  lifePointPerHealthSkillBonus: 5,
  playerId: 7,
} as unknown as Character;

test("splits ids into item and upgrade, and leaves out what can't be worn", () => {
  expect(
    readGear(
      {
        items_by_id: {
          1000: inventoryItem(1000, { type: "head" }),
          2002: inventoryItem(2002, { type: "yield" }),
          3000: inventoryItem(3000, { type: "yield", usebonus: ["Energy"] }),
          4000: inventoryItem(4000, { type: "recipe" }),
        },
      },
      { wear: { head: inventoryItem(1_234_001, { type: "head" }) } }
    )
  ).toEqual({
    owned: [
      { id: 1234, upgrade: 1 },
      { id: 1, upgrade: 0 },
      { id: 2, upgrade: 2 },
    ],
    worn: [{ id: 1234, upgrade: 1 }],
  });
});

test("reads the character without bonuses", () => {
  const skills = Object.fromEntries(
    SKILLS.map((name, index) => [name, { getPoints: () => index }])
  );
  const build = readBuild(CHARACTER, { skills } as never);
  expect(build).toMatchObject({
    healthPerLevel: 10,
    healthPerPoint: 15,
    level: 50,
    levelReductions: { all: 2, head: 0 },
    skills: { build: 0, punch: 1 },
  });
  expect(buildSchema.safeParse(build).success).toBe(true);
});

test("waits until the game has set up the character", () => {
  expect(readBuild(CHARACTER, { skills: {} })).toBeNull();
});
