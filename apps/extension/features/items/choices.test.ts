import { expect, test } from "bun:test";

import {
  DEFAULT_CHOICES,
  addStat,
  goalOf,
  parseWeight,
  removeStat,
  setWeight,
} from "./choices.ts";

test("adds a stat once, with a weight of 1", () => {
  const once = addStat(DEFAULT_CHOICES, "aim");
  expect(once.stats).toEqual([{ stat: "aim", weight: 1 }]);
  expect(addStat(setWeight(once, "aim", 3), "aim").stats).toEqual([
    { stat: "aim", weight: 3 },
  ]);
});

test("there is nothing to search for until a stat is picked", () => {
  expect(goalOf(DEFAULT_CHOICES)).toBeNull();
  const picked = setWeight(addStat(DEFAULT_CHOICES, "aim"), "aim", 2);
  expect(goalOf(picked)).toEqual({ type: "stats", weights: { aim: 2 } });
  expect(goalOf(removeStat(picked, "aim"))).toBeNull();
});

test("a fort battle needs no stats", () => {
  expect(goalOf({ ...DEFAULT_CHOICES, goal: "fort", role: "tank" })).toEqual({
    role: "tank",
    side: "attack",
    type: "fort",
  });
});

test("only takes weights within the limits", () => {
  expect(parseWeight("2.5")).toBe(2.5);
  for (const text of ["", " ", "0", "-1", "101", "x"]) {
    expect(parseWeight(text)).toBeNull();
  }
});
