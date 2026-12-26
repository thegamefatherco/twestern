import { expect, test } from "bun:test";

import { gaugePercent, gaugeText } from "./gauge.ts";

test("says how much there is of the maximum", () => {
  expect(gaugeText({ max: 2860, value: 1130 })).toBe("1,130 / 2,860");
});

test("fills in proportion, and never past the end", () => {
  expect(gaugePercent({ max: 200, value: 50 })).toBe(25);
  expect(gaugePercent({ max: 100, value: 120 })).toBe(100);
});

test("is empty while the maximum is unknown", () => {
  expect(gaugePercent({ max: 0, value: 10 })).toBe(0);
});
