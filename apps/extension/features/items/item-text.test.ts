import { expect, test } from "bun:test";

import { STATS } from "@western/inventory/stats";

import { STAT_GROUPS, formatChange, formatStat } from "./item-text.ts";

test("every stat can be picked, once", () => {
  expect(STAT_GROUPS.flatMap(({ stats }) => stats).toSorted()).toEqual(
    [...STATS].toSorted()
  );
});

test("writes percentages and averages", () => {
  expect(formatStat("luck", 13.5000001)).toBe("13.5%");
  expect(formatStat("aim", 1240)).toBe("1,240");
});

test("writes changes with a sign, and leaves out those too small to see", () => {
  expect(formatChange(253.46)).toBe("+253.5");
  expect(formatChange(-1620)).toBe("−1,620");
  expect(formatChange(-5, "luck")).toBe("−5%");
  expect(formatChange(0.01)).toBeNull();
});
