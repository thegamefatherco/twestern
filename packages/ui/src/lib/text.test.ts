import { expect, test } from "bun:test";

import { capitalize, formatNumber } from "./text.ts";

test("groups the digits of a number", () => {
  expect(formatNumber(0)).toBe("0");
  expect(formatNumber(1_234_567)).toBe("1,234,567");
});

test("capitalizes the first letter only", () => {
  expect(capitalize("soldier")).toBe("Soldier");
  expect(capitalize("")).toBe("");
});
