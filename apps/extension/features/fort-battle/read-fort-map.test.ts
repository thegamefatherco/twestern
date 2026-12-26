import { expect, test } from "bun:test";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import { fortBattleMapMessageSchema } from "./messages.ts";
import { readFortMap } from "./read-fort-map.ts";

const labelOf = (sourceId: number): string | false =>
  sourceId === 26 ? "N1" : false;

test("reads the grid of a running battle, where cells are text", () => {
  const map = readFortMap(
    {
      cells: "aabb",
      height: 2,
      sectors: { a: { sourceId: 26 }, b: { sourceId: 999 } },
      width: 2,
    },
    labelOf
  );
  expect(map).toEqual({
    cells: ["a", "a", "b", "b"],
    height: 2,
    labels: { a: "N1" },
    width: 2,
  });
});

test("reads the grid from before a battle, where cells and sectors are lists", () => {
  const json = {
    cells: [0, 1, 1, 2],
    height: 2,
    sectors: [{ sourceId: 999 }, { sourceId: 26 }] as unknown as Record<
      string,
      { sourceId: number }
    >,
    width: 2,
  };
  // The last cell has a sector that isn't in the list.
  expect(readFortMap(json, labelOf)).toEqual({
    cells: ["0", "1", "1", "2"],
    height: 2,
    labels: { 1: "N1" },
    width: 2,
  });
});

const isAccepted = (width: number, height: number, cells: string[]) =>
  fortBattleMapMessageSchema.safeParse({
    fortId: 12,
    map: { cells, height, labels: {}, width },
    source: PAGE_SOURCE,
    type: "fort-battle-map",
  }).success;

test("only accepts a grid that is as large as it says", () => {
  expect(isAccepted(2, 1, ["a", "b"])).toBe(true);
  expect(isAccepted(2, 2, ["a", "b"])).toBe(false);
  expect(isAccepted(0, 0, [])).toBe(false);
  expect(
    isAccepted(
      1000,
      1,
      Array.from({ length: 1000 }, () => "a")
    )
  ).toBe(false);
});
