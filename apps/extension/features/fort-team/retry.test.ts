import { expect, test } from "bun:test";

import { retryDelay } from "./retry.ts";

test("waits longer after each failure, up to half a minute", () => {
  expect([1, 2, 3, 50].map((count) => retryDelay(count, null, 1))).toEqual([
    1000, 2000, 4000, 30_000,
  ]);
});

test("spreads the tries of a team", () => {
  expect(retryDelay(3, null, 0)).toBe(2000);
});

test("doesn't hurry back when the relay said no", () => {
  expect(retryDelay(1, "full", 1)).toBe(30_000);
});
