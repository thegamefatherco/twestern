import { expect, test } from "bun:test";

import { capitalize, formatCompact, formatNumber } from "./text.ts";

test("groups the digits of a number", () => {
  expect(formatNumber(0)).toBe("0");
  expect(formatNumber(1_234_567)).toBe("1,234,567");
});

test("shortens big numbers to three digits", () => {
  expect(formatCompact(0)).toBe("0");
  expect(formatCompact(999)).toBe("999");
  expect(formatCompact(1000)).toBe("1k");
  expect(formatCompact(1240)).toBe("1.24k");
  expect(formatCompact(12_440)).toBe("12.4k");
  expect(formatCompact(124_400)).toBe("124k");
  expect(formatCompact(999_950)).toBe("1M");
  expect(formatCompact(1_200_000)).toBe("1.2M");
});

test("capitalizes the first letter only", () => {
  expect(capitalize("soldier")).toBe("Soldier");
  expect(capitalize("")).toBe("");
});
