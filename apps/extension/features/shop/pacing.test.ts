import { expect, test } from "bun:test";

import {
  batchEnds,
  DEFAULT_PACING,
  delayAfter,
  describePacing,
  estimateDuration,
  findProblem,
  fromFields,
  isTooLong,
  toFields,
} from "./pacing.ts";
import type { PacingFields } from "./pacing.ts";

const FIELDS = toFields(DEFAULT_PACING);

const wrongFields = (change: Partial<PacingFields>) =>
  findProblem(fromFields({ ...FIELDS, ...change }))?.fields ?? null;

test("fields are in seconds, with decimals, and lose nothing", () => {
  expect(FIELDS).toEqual({
    batchFrom: "15",
    batchSize: "10",
    batchTo: "30",
    itemFrom: "1.2",
    itemTo: "2.7",
  });
  expect(fromFields(FIELDS)).toEqual(DEFAULT_PACING);
  expect(findProblem(DEFAULT_PACING)).toBeNull();
});

test("pauses go from one second to ten minutes", () => {
  expect(wrongFields({ batchTo: "600", itemFrom: "1" })).toBeNull();
  for (const itemFrom of ["", "0", "0.9", "-1", "abc"]) {
    expect(wrongFields({ itemFrom })).toEqual(["itemFrom"]);
  }
  expect(wrongFields({ batchTo: "601", itemTo: "" })).toEqual([
    "itemTo",
    "batchTo",
  ]);
});

test("a batch has a whole number of items", () => {
  expect(wrongFields({ batchSize: "1" })).toBeNull();
  expect(wrongFields({ batchSize: "500" })).toBeNull();
  for (const batchSize of ["", "0", "1.5", "501"]) {
    expect(wrongFields({ batchSize })).toEqual(["batchSize"]);
  }
});

test("the longest pause isn't shorter than the shortest; both can be the same", () => {
  expect(wrongFields({ itemFrom: "3" })).toEqual(["itemFrom", "itemTo"]);
  expect(wrongFields({ batchTo: "14" })).toEqual(["batchFrom", "batchTo"]);
  expect(wrongFields({ itemFrom: "2.7" })).toBeNull();
});

test("the pause between batches is never shorter than between items", () => {
  expect(wrongFields({ itemTo: "15" })).toBeNull();
  expect(wrongFields({ itemTo: "15.1" })).toEqual(["itemTo", "batchFrom"]);
});

test("picks a pause within its range, and the longer one after each batch", () => {
  const pacing = { ...DEFAULT_PACING, batchSize: 3 };
  expect(delayAfter(1, pacing, 0)).toBe(1200);
  expect(delayAfter(2, pacing, 0.99999)).toBeLessThan(2700);
  expect(delayAfter(3, pacing, 0)).toBe(15_000);
  expect(delayAfter(6, pacing, 0.99999)).toBeLessThan(30_000);
});

test("estimates the pauses between the items", () => {
  expect(estimateDuration(1, DEFAULT_PACING)).toBe(0);
  expect(estimateDuration(10, DEFAULT_PACING)).toBe(9 * 1950);
  expect(estimateDuration(11, DEFAULT_PACING)).toBe(9 * 1950 + 22_500);
});

test("describes the pauses", () => {
  expect(describePacing(DEFAULT_PACING)).toBe(
    "1.2–2.7 s between items, 15–30 s after every 10"
  );
  const batchPause = { max: 20_000, min: 20_000 };
  expect(describePacing({ ...DEFAULT_PACING, batchPause, batchSize: 1 })).toBe(
    "20 s after every item"
  );
});

test("an order can take an hour, but the largest one fits the first pauses", () => {
  expect(isTooLong(500, DEFAULT_PACING)).toBe(false);
  const pause = { max: 600_000, min: 600_000 };
  const slow = { ...DEFAULT_PACING, batchPause: pause, itemPause: pause };
  expect(isTooLong(7, slow)).toBe(false);
  expect(isTooLong(8, slow)).toBe(true);
});

test("batches end within an order, never at its end", () => {
  expect(batchEnds(25, 10)).toEqual([10, 20]);
  expect(batchEnds(20, 10)).toEqual([10]);
  expect(batchEnds(10, 10)).toEqual([]);
  expect(batchEnds(500, 10)).toHaveLength(49);
  // A line for each of them would fill the whole bar.
  expect(batchEnds(500, 1)).toEqual([]);
});
