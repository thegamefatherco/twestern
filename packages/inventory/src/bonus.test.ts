import { expect, test } from "bun:test";

import { bonusValue, itemStats, setStats, upgradeBonus } from "./bonus.ts";
import { sampleItem, sampleSet } from "./sample.ts";
import { statOf } from "./stats.ts";

test("an upgrade level adds a tenth, and at least one point", () => {
  expect(upgradeBonus(10, 2)).toBe(2);
  expect(upgradeBonus(3, 1)).toBe(1);
  expect(upgradeBonus(0.05, 1)).toBe(0.005);
  expect(upgradeBonus(10, 0)).toBe(0);
  expect(upgradeBonus(0, 3)).toBe(0);
});

test("a bonus for each level is rounded as the game says", () => {
  expect(bonusValue(["aim", 0.026, "ceil"], 100, 0)).toBe(3);
  expect(bonusValue(["aim", 0.026, "round"], 90, 0)).toBe(2);
  // 0.135 would be 0.14, but the game rounds twice, and 100 × 0.14 is just above 14.
  expect(bonusValue(["luck", 0.00135, "floatceil"], 100, 0)).toBe(0.15);
  expect(bonusValue(["aim", 5], 100, 0)).toBe(5);
});

test("speed is upgraded by the exact tenth", () => {
  expect(bonusValue(["speed", 0.5], 100, 1)).toBe(0.55);
});

test("an attribute raises its five skills, and percentages count as whole numbers", () => {
  const stats = itemStats(
    sampleItem({
      bonuses: [["luck", 0.05]],
      id: 1,
      points: [
        ["charisma", 2],
        ["trade", 10],
      ],
      slot: "head",
    }),
    100,
    0
  );
  expect(statOf(stats, "trade")).toBe(12);
  expect(statOf(stats, "leadership")).toBe(2);
  expect(statOf(stats, "aim")).toBe(0);
  expect(statOf(stats, "luck")).toBeCloseTo(5);
});

test("a sector bonus counts like the general one", () => {
  const stats = itemStats(
    sampleItem({
      bonuses: [
        ["fortOffense", 5],
        ["fortOffenseSector", 2],
      ],
      id: 1,
      slot: "neck",
    }),
    100,
    0
  );
  expect(statOf(stats, "fortOffense")).toBe(7);
});

test("a weapon's average damage grows with levels and upgrades", () => {
  const weapon = sampleItem({
    bonuses: [["damage", 2, "round"]],
    damage: { max: 60, min: 40 },
    id: 1,
    slot: "left_arm",
  });
  expect(statOf(itemStats(weapon, 100, 0), "fortWeapon")).toBe(250);
  expect(statOf(itemStats(weapon, 100, 1), "fortWeapon")).toBe(275);
  expect(statOf(itemStats(weapon, 100, 0), "duelWeapon")).toBe(0);
});

test("an animal's travel time is a speed bonus", () => {
  const animal = sampleItem({ id: 1, slot: "animal", travelTime: 0.25 });
  expect(statOf(itemStats(animal, 100, 0), "speed")).toBeCloseTo(300);
});

test("a set's stages are added up before they are rounded", () => {
  const set = sampleSet({
    items: [1, 2, 3],
    key: "a",
    stages: [
      [2, [["aim", 0.012, "ceil"]]],
      [
        3,
        [
          ["aim", 0.012, "ceil"],
          ["aim", 1],
        ],
      ],
    ],
  });
  expect(statOf(setStats(set, 1, 100), "aim")).toBe(0);
  expect(statOf(setStats(set, 2, 100), "aim")).toBe(2);
  // 0.024 × 100 rounds up to 3, not twice 1.2 to 4.
  expect(statOf(setStats(set, 3, 100), "aim")).toBe(4);
});
