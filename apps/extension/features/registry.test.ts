import { expect, test } from "bun:test";

import { TOOLS, toolById } from "./tools.ts";

const hasUniqueIds = (entries: readonly { id: string }[]): boolean =>
  new Set(entries.map((entry) => entry.id)).size === entries.length;

test("tool ids are unique", () => {
  expect(hasUniqueIds(TOOLS)).toBe(true);
});

test("an unknown or missing id falls back to the first tool", () => {
  const [first] = TOOLS;
  expect(toolById("no-such-tool")).toBe(first);
  expect(toolById(null)).toBe(first);
});

test("finds a tool by id", () => {
  for (const tool of TOOLS) {
    expect(toolById(tool.id)).toBe(tool);
  }
});
