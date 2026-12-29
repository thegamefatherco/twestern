import { expect, test } from "bun:test";

import type { FortMap } from "./battle.ts";
import {
  cellBeside,
  cellOfPlayer,
  gridLines,
  innerBorders,
  moveArrows,
  nextMoveArrows,
  occupiedCells,
  sectorBorders,
  sectorLabels,
  sectorNameAt,
  sectorOwners,
  shotLine,
  stepFrom,
  trailPath,
} from "./map-layout.ts";
import { LIVE_PLAYER } from "./sample.ts";

/** A tower, "t", in the corner of a field, "f". */
const MAP: FortMap = {
  cells: [..."ttf", ..."fff"],
  height: 2,
  labels: { f: "N1", t: "TA" },
  width: 3,
};

test("draws lines between sectors, but not within one or around the grid", () => {
  expect(sectorBorders(MAP, 10)).toBe("M20 0v10M0 10h10M10 10h10");
});

test("puts a sector's name in the middle of its widest row", () => {
  expect(sectorLabels(MAP)).toEqual([
    { room: 2, text: "TA", x: 1, y: 0.5 },
    { room: 3, text: "N1", x: 1.5, y: 1.5 },
  ]);
});

test("prefers the middle row of a sector with equal rows, and skips nameless ones", () => {
  const map = {
    cells: [..."abababab"],
    height: 4,
    labels: { a: "S1" },
    width: 2,
  };
  expect(
    sectorLabels({ ...map, cells: map.cells.slice(0, 6), height: 3 })
  ).toEqual([{ room: 1, text: "S1", x: 0.5, y: 1.5 }]);
});

test("groups players by cell, with the user first", () => {
  const players = [
    { ...LIVE_PLAYER, cell: 4, id: 1 },
    { ...LIVE_PLAYER, cell: 0, id: 2 },
    { ...LIVE_PLAYER, cell: 4, id: 3 },
    { ...LIVE_PLAYER, cell: null, id: 4 },
    { ...LIVE_PLAYER, cell: 6, id: 5 },
  ];
  const occupied = occupiedCells(MAP, players, 3);
  expect(
    occupied.map(({ cell, players: inCell }) => [
      cell,
      inCell.map(({ id }) => id),
    ])
  ).toEqual([
    [0, [2]],
    [4, [3, 1]],
  ]);
  expect(cellOfPlayer(occupied, 1)?.cell).toBe(4);
  expect(cellOfPlayer(occupied, 5)).toBeUndefined();
  expect(cellOfPlayer(occupied, null)).toBeUndefined();
});

test("steps through the players both ways, and starts over at the end", () => {
  const occupied = occupiedCells(
    MAP,
    [0, 2, 5].map((cell) => ({ ...LIVE_PLAYER, cell, id: cell })),
    null
  );
  const [first, second, last] = occupied;
  expect(stepFrom(occupied, undefined, 1)).toBe(first);
  expect(stepFrom(occupied, undefined, -1)).toBe(last);
  expect(stepFrom(occupied, first, 1)).toBe(second);
  expect(stepFrom(occupied, last, 1)).toBe(first);
  expect(stepFrom(occupied, first, -1)).toBe(last);
  expect(stepFrom([], undefined, 1)).toBeUndefined();
});

test("draws the grid between the cells, but not around it", () => {
  expect(gridLines(MAP, 10)).toBe("M10 0v20M20 0v20M0 10h30");
});

const ARROW_SIZES = { cellSize: 10, markerSize: 6 };

test("draws moves as arrows from the middle of a cell to the edge of the marker", () => {
  const move = { from: 0, playerId: 1, to: 2 };
  const path = "M5 5L21 5M18.5 3.2L21 5L18.5 6.8";
  expect(moveArrows(MAP, [{ ...move, side: "attack" }], ARROW_SIZES)).toBe(
    path
  );
  expect(moveArrows(MAP, [{ ...move, side: "defense" }], ARROW_SIZES)).toBe(
    path
  );
  expect(
    moveArrows(MAP, [{ ...move, from: 3, side: "attack", to: 0 }], ARROW_SIZES)
  ).toBe("M5 15L5 9M3.2 11.5L5 9L6.8 11.5");
});

test("a diagonal arrow ends sooner at a square than at a circle", () => {
  const move = { from: 0, playerId: 1, to: 4 };
  const tipOf = (side: "attack" | "defense"): string | undefined =>
    moveArrows(MAP, [{ ...move, side }], ARROW_SIZES).split(/[LM]/u)[2];
  expect(tipOf("attack")).toBe("11.3 11.3");
  expect(tipOf("defense")).toBe("12.2 12.2");
});

test("draws no arrow for moves off the grid", () => {
  const move = { playerId: 1, side: "attack" as const };
  expect(
    moveArrows(
      MAP,
      [
        { ...move, from: 0, to: 6 },
        { ...move, from: 9, to: 0 },
      ],
      ARROW_SIZES
    )
  ).toBe("");
});

test("knows the sector of a cell", () => {
  expect(sectorNameAt(MAP, 0)).toBe("TA");
  expect(sectorNameAt(MAP, 5)).toBe("N1");
  expect(sectorNameAt(MAP, 6)).toBeUndefined();
  expect(sectorNameAt(MAP, null)).toBeUndefined();
});

test("a sector belongs to whoever stands in it, and is neutral once it is empty", () => {
  const player = { ...LIVE_PLAYER, cell: 0, side: "defense" as const };
  expect([...sectorOwners(MAP, [player])]).toEqual([["t", "defense"]]);
  expect(sectorOwners(MAP, [{ ...player, health: 0 }]).size).toBe(0);
  expect(sectorOwners(MAP, [{ ...player, cell: null }]).size).toBe(0);
  expect([
    ...sectorOwners(MAP, [player, { ...player, cell: 4, side: "attack" }]),
  ]).toEqual([
    ["t", "defense"],
    ["f", "attack"],
  ]);
});

const BORDER = { cellSize: 10, thickness: 2 };

test("draws a border inside a sector, also at the edge of the grid", () => {
  expect(innerBorders(MAP, new Set(["t"]), BORDER)).toBe(
    [
      // The left cell: above, below and left of it.
      "M0 0h10v2h-10z",
      "M0 8h10v2h-10z",
      "M0 0h2v10h-2z",
      // The right cell: above, right of and below it.
      "M10 0h10v2h-10z",
      "M18 0h2v10h-2z",
      "M10 8h10v2h-10z",
    ].join("")
  );
  expect(innerBorders(MAP, new Set(), BORDER)).toBe("");
});

test("fills the corner where a border turns around another sector", () => {
  // The last cell touches the tower only at its corner.
  expect(innerBorders(MAP, new Set(["f"]), BORDER)).toContain("M20 10h2v2h-2z");
});

test("a shot goes from edge to edge of the markers", () => {
  const shooter = { cell: 0, markerSize: 6, side: "attack" as const };
  const target = { cell: 2, markerSize: 6, side: "defense" as const };
  expect(shotLine(MAP, shooter, target, 10)).toEqual({
    end: { x: 22, y: 5 },
    middle: { x: 15, y: 5 },
    start: { x: 8, y: 5 },
  });
  const inCell = { x: 5, y: 5 };
  expect(shotLine(MAP, shooter, { ...target, cell: 0 }, 10)).toEqual({
    end: inCell,
    middle: inCell,
    start: inCell,
  });
});

test("large markers next to each other leave only a point between them", () => {
  const point = { x: 10, y: 5 };
  expect(
    shotLine(
      MAP,
      { cell: 0, markerSize: 12, side: "attack" },
      { cell: 1, markerSize: 12, side: "defense" },
      10
    )
  ).toEqual({ end: point, middle: point, start: point });
});

test("draws a trail for each run of cells, but not for a single one", () => {
  expect(trailPath(MAP, [[0, 1, 4], [5], [3, 4]], 10)).toBe(
    "M5 5L15 5L15 15M5 15L15 15"
  );
});

test("the arrow of a next move ends in the middle, with its head apart", () => {
  const move = { from: 0, playerId: 1, side: "attack", to: 1 } as const;
  const { head, line } = nextMoveArrows(MAP, [move, move], 20);
  expect(line).toBe("M10 10L28 10M10 10L28 10");
  expect(head.match(/M/gu)).toHaveLength(2);
});

test("goes from cell to cell, but not off the grid", () => {
  expect(cellBeside(MAP, 0, { x: 1, y: 0 })).toBe(1);
  expect(cellBeside(MAP, 0, { x: 0, y: 1 })).toBe(3);
  // The end of a row isn't next to the start of the one below.
  expect(cellBeside(MAP, 2, { x: 1, y: 0 })).toBe(2);
  expect(cellBeside(MAP, 0, { x: 0, y: -1 })).toBe(0);
});
