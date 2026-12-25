import { expect, test } from "bun:test";

import { formatDuration } from "./format-duration.ts";

test("shows hours only when there are any", () => {
  expect(formatDuration(3723)).toBe("1:02:03");
  expect(formatDuration(65)).toBe("1:05");
});

test("rounds a started second up, and stops at zero", () => {
  expect(formatDuration(4.2)).toBe("0:05");
  expect(formatDuration(-1)).toBe("0:00");
});
